import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ClipboardList,
  Users,
  Calendar,
  FolderOpen,
  Shield,
  MapPin,
  User,
  ArrowUpRight,
  AlertTriangle,
  Image as ImageIcon,
} from 'lucide-react';
import { format } from 'date-fns';
import { id as localeId } from 'date-fns/locale';
import { Button } from './ui';
import { OnlineUsersWidget } from './OnlineUsersWidget';
import { api } from '../lib/api';
import type { PageType } from './AppSidebar';
import type { Kegiatan, PaginatedResponse } from '../types/kegiatan';
import type { JadwalPiketResponse, Hari } from '../types/jadwal_piket';

type PeriodFilter = 'day' | 'month' | 'year';

interface DashboardStats {
  kegiatan_count: number;
  karyawan_count: number;
  jadwal_piket_today_count: number;
  period: string;
  date: string;
}

interface DesktopDashboardProps {
  userName: string;
  isAdmin: boolean;
  stats: DashboardStats | null;
  statsLoading: boolean;
  periodFilter: PeriodFilter;
  onPeriodChange: (p: PeriodFilter) => void;
  onNavigate: (page: PageType) => void;
}

const periodLabel = (p: PeriodFilter) =>
  p === 'day' ? 'Harian' : p === 'month' ? 'Bulanan' : 'Tahunan';

function formatLongDate(d = new Date()) {
  return d.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function greeting(d = new Date()) {
  const hour = d.getHours();
  if (hour < 11) return 'Selamat pagi';
  if (hour < 15) return 'Selamat siang';
  if (hour < 19) return 'Selamat sore';
  return 'Selamat malam';
}

const HARI: Hari[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

/** Tanggal Senin..Minggu pada minggu berjalan. */
function currentWeekDates(): Date[] {
  const now = new Date();
  const day = now.getDay();
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((day + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + i);
    return date;
  });
}

const modules: {
  id: PageType;
  label: string;
  description: string;
  icon: typeof ClipboardList;
  tone: string;
  adminOnly?: boolean;
}[] = [
  {
    id: 'kegiatan',
    label: 'Jurnal SKP',
    description: 'Catat dan tinjau kegiatan harian',
    icon: ClipboardList,
    tone: 'bg-sky-50 text-sky-600 ring-sky-100',
  },
  {
    id: 'karyawan',
    label: 'Karyawan',
    description: 'Data pegawai UPTD',
    icon: Users,
    tone: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
  },
  {
    id: 'piket',
    label: 'Jadwal Piket',
    description: 'Jadwal kerja malam',
    icon: Calendar,
    tone: 'bg-amber-50 text-amber-600 ring-amber-100',
  },
  {
    id: 'media',
    label: 'Media',
    description: 'Dokumentasi dan arsip file',
    icon: FolderOpen,
    tone: 'bg-sky-50 text-sky-600 ring-sky-100',
  },
  {
    id: 'map',
    label: 'Peta Lokasi',
    description: 'Pantau petugas di lapangan',
    icon: MapPin,
    tone: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    adminOnly: true,
  },
  {
    id: 'users',
    label: 'Pengguna',
    description: 'Kelola akun dan izin',
    icon: Shield,
    tone: 'bg-amber-50 text-amber-600 ring-amber-100',
    adminOnly: true,
  },
  {
    id: 'profile',
    label: 'Profil Saya',
    description: 'Pengaturan akun',
    icon: User,
    tone: 'bg-slate-100 text-slate-600 ring-slate-200',
  },
];

export function DesktopDashboard({
  userName,
  isAdmin,
  stats,
  statsLoading,
  periodFilter,
  onPeriodChange,
  onNavigate,
}: DesktopDashboardProps) {
  const visibleModules = modules.filter((m) => !m.adminOnly || isAdmin);
  const firstName = userName.split(' ')[0];

  // Kegiatan terbaru untuk grafik 14 hari dan daftar terbaru.
  // Endpoint existing hanya menyediakan daftar terpaginasi, jadi grafik
  // dihitung dari 100 kegiatan terbaru dan diberi label apa adanya.
  const { data: recentData } = useQuery({
    queryKey: ['dashboard-recent-kegiatan'],
    queryFn: () =>
      api.get<PaginatedResponse<Kegiatan>>('/kegiatans', { page: 1, per_page: 100 }),
  });

  const { data: piketData } = useQuery({
    queryKey: ['jadwal-pikets', 'dashboard'],
    queryFn: () => api.get<JadwalPiketResponse>('/jadwal-pikets'),
  });

  const { data: onlineData } = useQuery({
    queryKey: ['online-users'],
    queryFn: () => api.get<{ data: unknown[] }>('/users/online'),
    enabled: isAdmin,
    refetchInterval: 30000,
  });

  const recentKegiatan = useMemo(() => recentData?.data ?? [], [recentData]);

  const chart = useMemo(() => {
    const days = Array.from({ length: 14 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (13 - i));
      return date;
    });
    const counts = days.map((date) => {
      const key = format(date, 'yyyy-MM-dd');
      return recentKegiatan.filter((k) => k.tanggal?.slice(0, 10) === key).length;
    });
    return { days, counts, max: Math.max(1, ...counts) };
  }, [recentKegiatan]);

  const weekDates = useMemo(() => currentWeekDates(), []);
  const weekSchedule = useMemo(
    () =>
      HARI.map((hari, i) => ({
        hari,
        date: weekDates[i],
        entries: (piketData?.data ?? []).filter(
          (entry) => entry.hari === hari && entry.shift === 'Malam'
        ),
      })),
    [piketData, weekDates]
  );
  const emptyDays = weekSchedule.filter((day) => day.entries.length === 0);
  const piketToday = stats?.jadwal_piket_today_count ?? 0;

  return (
    <div className="space-y-6 lg:space-y-8">
      {/* Sapaan */}
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h2 className="text-[26px] font-extrabold tracking-tight text-foreground">
            {greeting()}, {firstName}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground font-medium capitalize">
            {formatLongDate()} · UPTD Pertamanan &amp; Pemakaman, Disperkim Cianjur
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div
            className="inline-flex rounded-full border border-border bg-card p-1 shadow-sm"
            role="group"
            aria-label="Periode statistik"
          >
            {(['day', 'month', 'year'] as PeriodFilter[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => onPeriodChange(p)}
                aria-pressed={periodFilter === p}
                className={`min-h-11 px-4 text-xs font-bold rounded-full transition-all ${
                  periodFilter === p
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
              >
                {p === 'day' ? 'Hari' : p === 'month' ? 'Bulan' : 'Tahun'}
              </button>
            ))}
          </div>
          <Button
            variant="primary"
            className="font-bold h-12 px-5 shadow-md shadow-primary/20"
            onClick={() => onNavigate('kegiatan')}
          >
            + Tambah Kegiatan
          </Button>
        </div>
      </section>

      {/* KPI */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Kegiatan"
          sublabel={`Periode ${periodLabel(periodFilter).toLowerCase()}`}
          value={stats?.kegiatan_count}
          loading={statsLoading}
          icon={ClipboardList}
          tone="bg-sky-50 text-sky-600"
          onClick={() => onNavigate('kegiatan')}
        />
        <KpiCard
          label="Karyawan"
          sublabel="Total data pegawai"
          value={stats?.karyawan_count}
          loading={statsLoading}
          icon={Users}
          tone="bg-emerald-50 text-emerald-600"
          onClick={() => onNavigate('karyawan')}
        />
        <KpiCard
          label="Piket Hari Ini"
          sublabel={
            piketToday === 0 && !statsLoading
              ? 'Belum ada petugas, perlu diisi'
              : 'Jadwal aktif hari ini'
          }
          value={stats?.jadwal_piket_today_count}
          loading={statsLoading}
          icon={Calendar}
          tone="bg-amber-50 text-amber-600"
          warn={piketToday === 0 && !statsLoading}
          onClick={() => onNavigate('piket')}
        />
        {isAdmin ? (
          <KpiCard
            label="Online Sekarang"
            sublabel="Petugas terdeteksi aktif"
            value={onlineData?.data.length}
            loading={false}
            icon={MapPin}
            tone="bg-emerald-50 text-emerald-600"
            onClick={() => onNavigate('map')}
          />
        ) : (
          <KpiCard
            label="Media"
            sublabel="Dokumentasi dan arsip"
            valueLabel="Buka"
            loading={false}
            icon={FolderOpen}
            tone="bg-sky-50 text-sky-600"
            onClick={() => onNavigate('media')}
          />
        )}
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 space-y-6">
          {/* Grafik 14 hari */}
          <section className="rounded-[20px] border border-border bg-card p-5 shadow-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-base font-bold text-foreground">Kegiatan 14 hari terakhir</h3>
              <p className="text-xs text-muted-foreground">
                Dihitung dari 100 kegiatan terbaru
              </p>
            </div>
            <div
              className="mt-5 flex h-[140px] items-end gap-1.5"
              role="img"
              aria-label={`Grafik batang kegiatan 14 hari terakhir, tertinggi ${chart.max} kegiatan dalam sehari`}
            >
              {chart.counts.map((count, i) => (
                <div key={chart.days[i].toISOString()} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-[11px] font-bold tabular-nums text-muted-foreground">
                    {count > 0 ? count : ''}
                  </span>
                  <div className="flex h-[104px] w-full items-end rounded-t-lg bg-sky-100/70 dark:bg-primary/10">
                    <div
                      className="w-full rounded-t-lg bg-primary transition-all"
                      style={{ height: `${Math.max(count > 0 ? 8 : 0, (count / chart.max) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-muted-foreground">
              <span>{format(chart.days[0], 'd MMM', { locale: localeId })}</span>
              <span>{format(chart.days[13], 'd MMM yyyy', { locale: localeId })}</span>
            </div>
          </section>

          {/* Kegiatan terbaru */}
          <section className="rounded-[20px] border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-bold text-foreground">Kegiatan terbaru</h3>
              <button
                type="button"
                onClick={() => onNavigate('kegiatan')}
                className="min-h-11 px-2 text-xs font-bold text-primary-dark hover:underline dark:text-primary"
              >
                Lihat Jurnal SKP
              </button>
            </div>
            {recentKegiatan.length === 0 ? (
              <p className="py-6 text-sm text-muted-foreground">
                Belum ada kegiatan tercatat. Mulai dari tombol Tambah Kegiatan.
              </p>
            ) : (
              <ul className="divide-y divide-border/60">
                {recentKegiatan.slice(0, 3).map((kegiatan) => (
                  <li key={kegiatan.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate('kegiatan')}
                      className="flex w-full min-h-14 items-center gap-4 py-3 text-left"
                    >
                      <span className="flex h-16 w-[86px] shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-sky-50 text-sky-500 dark:bg-primary/10">
                        {kegiatan.dokumentasi[0] ? (
                          <img
                            src={kegiatan.dokumentasi[0].thumb || kegiatan.dokumentasi[0].url}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="w-6 h-6" />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-bold text-foreground leading-snug line-clamp-2">
                          {kegiatan.uraian_kegiatan}
                        </span>
                        <span className="mt-1 block text-xs text-muted-foreground">
                          {kegiatan.lokasi}
                          {kegiatan.user_name ? ` · ${kegiatan.user_name}` : ''} ·{' '}
                          {format(new Date(kegiatan.tanggal), 'd MMM yyyy', { locale: localeId })}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Modul */}
          <section className="space-y-4">
            <div>
              <h3 className="text-base font-bold text-foreground">Modul Aplikasi</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Akses fitur portal pegawai</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {visibleModules.map((mod) => {
                const Icon = mod.icon;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => onNavigate(mod.id)}
                    className="group flex min-h-14 items-start gap-4 rounded-[20px] border border-border bg-card p-4 text-left shadow-sm hover:border-primary/30 hover:shadow-md transition-all"
                  >
                    <span
                      className={`flex items-center justify-center w-11 h-11 rounded-xl ring-1 shrink-0 ${mod.tone}`}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="min-w-0 flex-1 pt-0.5">
                      <span className="flex items-center gap-2">
                        <span className="text-sm font-bold text-foreground">{mod.label}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                      </span>
                      <span className="block text-xs text-muted-foreground mt-0.5 leading-relaxed">
                        {mod.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <aside className="xl:col-span-4 space-y-4">
          {/* Butuh tindakan */}
          <section className="rounded-[20px] border border-border bg-card p-5 shadow-sm">
            <h3 className="text-base font-bold text-foreground">Butuh tindakan</h3>
            {emptyDays.length > 0 ? (
              <div className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/40">
                <div className="flex gap-3">
                  <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600" />
                  <div>
                    <p className="text-sm font-bold text-amber-800 dark:text-amber-200">
                      {emptyDays.length} hari piket minggu ini belum terisi
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-amber-700 dark:text-amber-300">
                      Hari kosong: {emptyDays.map((day) => day.hari).join(', ')}. Isi jadwal agar
                      piket malam selalu ada petugasnya.
                    </p>
                  </div>
                </div>
                <Button
                  variant="primary"
                  className="mt-4 w-full h-11 font-bold"
                  onClick={() => onNavigate('piket')}
                >
                  Atur Jadwal Piket
                </Button>
              </div>
            ) : (
              <p className="mt-3 rounded-2xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                Jadwal piket minggu ini terisi penuh.
              </p>
            )}
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Sudah lapor jurnal hari ini? Isi Jurnal SKP agar rekap bulanan tetap lengkap.
            </p>
          </section>

          {/* Piket minggu ini */}
          <section className="rounded-[20px] border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-bold text-foreground">Piket minggu ini</h3>
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                  emptyDays.length > 0
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200'
                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
                }`}
              >
                {7 - emptyDays.length} / 7 hari terisi
              </span>
            </div>
            <ul className="mt-3 space-y-1.5">
              {weekSchedule.map((day) => (
                <li
                  key={day.hari}
                  className="flex min-h-11 items-center justify-between gap-3 rounded-[10px] bg-muted/50 px-3 py-2"
                >
                  <span className="text-xs font-bold text-foreground">
                    {day.hari}
                    <span className="ml-2 font-medium text-muted-foreground">
                      {format(day.date, 'd MMM', { locale: localeId })}
                    </span>
                  </span>
                  {day.entries.length > 0 ? (
                    <span className="text-xs font-semibold text-foreground text-right">
                      {day.entries.map((entry) => entry.karyawan.nama).join(', ')}
                    </span>
                  ) : (
                    <span className="text-xs font-bold text-amber-700 dark:text-amber-300">Kosong</span>
                  )}
                </li>
              ))}
            </ul>
            <Button
              variant="secondary"
              className="mt-4 w-full h-11 font-bold border border-border bg-card hover:bg-muted"
              onClick={() => onNavigate('piket')}
            >
              Lihat Kalender Piket
            </Button>
          </section>

          {isAdmin && (
            <div className="rounded-[20px] border border-border bg-card p-5 shadow-sm">
              <OnlineUsersWidget onOpenMap={() => onNavigate('map')} compact />
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function KpiCard({
  label,
  sublabel,
  value,
  valueLabel,
  loading,
  icon: Icon,
  tone,
  warn = false,
  onClick,
}: {
  label: string;
  sublabel: string;
  value?: number;
  valueLabel?: string;
  loading: boolean;
  icon: typeof ClipboardList;
  tone: string;
  warn?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group text-left rounded-[20px] border p-[18px] shadow-sm transition-all hover:shadow-md ${
        warn
          ? 'border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/40'
          : 'border-border bg-card hover:border-primary/25'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[13px] font-semibold text-muted-foreground">{label}</p>
          {loading ? (
            <div className="mt-2 h-9 w-16 bg-muted animate-pulse rounded-lg" />
          ) : (
            <p className="mt-1 text-[34px] leading-none font-extrabold tabular-nums tracking-tight text-foreground">
              {valueLabel ?? value ?? 0}
            </p>
          )}
          <p
            className={`text-xs mt-2 font-medium ${
              warn ? 'text-amber-700 dark:text-amber-300 font-bold' : 'text-muted-foreground'
            }`}
          >
            {sublabel}
          </p>
        </div>
        <span className={`flex items-center justify-center w-11 h-11 rounded-xl shrink-0 ${tone}`}>
          <Icon className="w-5 h-5" />
        </span>
      </div>
    </button>
  );
}
