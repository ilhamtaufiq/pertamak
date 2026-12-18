import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Filter, X, Printer, Calendar, AlertTriangle } from 'lucide-react';
import { useState, useMemo, useEffect } from 'react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { Button, Modal, ModalHeader, ModalBody, ModalFooter, Select, Spinner, TanggalInput } from './ui';
import { api } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { JadwalPiketPrintView } from './JadwalPiketPrintView';
import type { JadwalPiket, JadwalPiketFormData, JadwalPiketResponse, Hari, Shift } from '../types/jadwal_piket';
import type { Karyawan } from '../types/karyawan';

const HARI: Hari[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const HARI_MAP: Record<number, Hari> = {
    0: 'Minggu',
    1: 'Senin',
    2: 'Selasa',
    3: 'Rabu',
    4: 'Kamis',
    5: 'Jumat',
    6: 'Sabtu',
};

interface KaryawanResponse {
    data: Karyawan[];
}

interface ApiResponse<T> {
    message: string;
    data: T;
}

export function JadwalPiketSection() {
    const queryClient = useQueryClient();
    const { user } = useAuth();
    const isAdmin = user?.roles?.some(r => r.name === 'admin');

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

    // Filter state
    const [filterDay, setFilterDay] = useState<string>('');
    const [filterMonth, setFilterMonth] = useState<string>('');
    const [filterYear, setFilterYear] = useState<string>('');
    const [filterUser, setFilterUser] = useState<string>('');

    const { data: karyawanData } = useQuery({
        queryKey: ['karyawans'],
        queryFn: () => api.get<KaryawanResponse>('/karyawans'),
    });

    const { data, isLoading } = useQuery({
        queryKey: ['jadwal-pikets', user?.id],
        queryFn: () => api.get<JadwalPiketResponse>('/jadwal-pikets'),
    });



    // Generate filter options
    const filterOptions = useMemo(() => {
        const days = [
            { value: '', label: 'Semua Tgl' },
            ...Array.from({ length: 31 }, (_, i) => {
                const day = String(i + 1).padStart(2, '0');
                return { value: day, label: day };
            })
        ];

        const months = [
            { value: '', label: 'Semua Bulan' },
            { value: '01', label: 'Januari' },
            { value: '02', label: 'Februari' },
            { value: '03', label: 'Maret' },
            { value: '04', label: 'April' },
            { value: '05', label: 'Mei' },
            { value: '06', label: 'Juni' },
            { value: '07', label: 'Juli' },
            { value: '08', label: 'Agustus' },
            { value: '09', label: 'September' },
            { value: '10', label: 'Oktober' },
            { value: '11', label: 'November' },
            { value: '12', label: 'Desember' },
        ];

        const years = new Set<string>();
        data?.data.forEach(j => {
            if (j.tanggal) {
                const year = j.tanggal.split('-')[0];
                years.add(year);
            }
        });

        const yearOptions = [
            { value: '', label: 'Semua Tahun' },
            ...Array.from(years).sort((a, b) => b.localeCompare(a)).map(y => ({ value: y, label: y }))
        ];

        const userOptions = [
            { value: '', label: 'Semua Petugas' },
            ...(karyawanData?.data.map(k => ({ value: String(k.id), label: k.nama })) || [])
        ];

        return { days, months, years: yearOptions, users: userOptions };
    }, [data, karyawanData]);

    // Filtered data
    const filteredData = useMemo(() => {
        if (!data?.data) return [];
        return data.data.filter(j => {
            if (!j.tanggal) return true; // Legacy data
            const [year, month, day] = j.tanggal.split('-');
            const matchDay = !filterDay || day === filterDay;
            const matchMonth = !filterMonth || month === filterMonth;
            const matchYear = !filterYear || year === filterYear;
            const matchUser = !filterUser || String(j.karyawan_id) === filterUser;
            return matchDay && matchMonth && matchYear && matchUser;
        });
    }, [data, filterDay, filterMonth, filterYear, filterUser]);

    const hasActiveFilter = filterDay || filterMonth || filterYear || filterUser;
    const clearFilters = () => {
        setFilterDay('');
        setFilterMonth('');
        setFilterYear('');
        setFilterUser('');
    };



    const deleteMutation = useMutation({
        mutationFn: (id: number) => api.delete<ApiResponse<null>>(`/jadwal-pikets/${id}`),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['jadwal-pikets'] }),
    });

    const handleDelete = (id: number) => {
        if (confirm('Hapus jadwal ini?')) {
            deleteMutation.mutate(id);
        }
    };

    const handlePrint = () => {
        const printContent = document.getElementById('piket-print-preview');
        if (printContent) {
            const iframe = document.createElement('iframe');
            iframe.style.display = 'none';
            document.body.appendChild(iframe);

            const doc = iframe.contentWindow?.document;
            if (doc) {
                doc.write('<html><head><title>Absensi Piket</title>');
                const styles = document.querySelectorAll('style, link[rel="stylesheet"]');
                styles.forEach(style => doc.write(style.outerHTML));
                doc.write('</head><body>');
                doc.write(printContent.innerHTML);
                doc.write('</body></html>');
                doc.close();

                iframe.contentWindow?.focus();
                iframe.contentWindow?.print();

                setTimeout(() => {
                    document.body.removeChild(iframe);
                }, 1000);
            }
        }
    };

    // Group data by hari and shift from filtered data
    const getScheduleForDay = (hari: Hari, shift: Shift) => {
        return filteredData.filter(j => j.hari === hari && j.shift === shift) || [];
    };

    // Minggu berjalan (Senin..Minggu) untuk penanda hari ini dan hari kosong.
    // Pengelompokan petugas tetap mengikuti data existing per hari dan shift Malam.
    const weekDates = (() => {
        const now = new Date();
        const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
        return HARI.map((_, i) => {
            const date = new Date(monday);
            date.setDate(monday.getDate() + i);
            return date;
        });
    })();
    const todayIndex = (new Date().getDay() + 6) % 7;
    const filledDays = HARI.filter((hari) => getScheduleForDay(hari, 'Malam').length > 0).length;

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-8">
                <Spinner color="primary" />
            </div>
        );
    }

    return (
        <section className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
            {/* Premium Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-1">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <div className="w-8 h-1 bg-primary rounded-full" />
                        <span className="text-[11px] font-bold text-primary-dark dark:text-primary uppercase tracking-[0.14em]">Operasional</span>
                    </div>
                    <h2 className="text-[26px] font-extrabold text-foreground tracking-tight">Jadwal Piket</h2>
                    <p className="text-muted-foreground text-sm font-medium">Jadwal piket malam mingguan. Hari tanpa petugas ditandai jelas.</p>
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="secondary"
                        size="sm"
                        className="min-h-12 px-4 gap-2 text-sm font-bold bg-card border border-border shadow-sm hover:bg-muted"
                        onClick={() => setIsPrintModalOpen(true)}
                        isDisabled={filteredData.length === 0}
                    >
                        <Printer className="w-3.5 h-3.5" />
                        Cetak PDF
                    </Button>
                    <Button
                        variant="primary"
                        size="sm"
                        className="min-h-12 px-4 gap-2 text-sm font-bold shadow-md shadow-primary/20"
                        onClick={() => setIsModalOpen(true)}
                    >
                        <Plus className="w-4 h-4" />
                        Tambah Jadwal
                    </Button>
                </div>
            </div>

            {/* Premium Filter Section (Glassmorphism) */}
            <section className="animate-in fade-in slide-in-from-top-2 duration-500 delay-75">
                <div className="bg-card border border-border rounded-[20px] p-4 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                        <div className="flex items-center gap-2">
                            <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
                                <Filter className="w-4 h-4" />
                            </div>
                            <span className="text-sm font-bold text-foreground">Filter Jadwal</span>
                        </div>
                        {hasActiveFilter && (
                            <button
                                onClick={clearFilters}
                                className="min-h-11 px-3 text-xs font-bold text-destructive rounded-full bg-destructive/10 hover:bg-destructive/20 transition-colors"
                            >
                                Reset Filter
                            </button>
                        )}
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                        <div className="flex min-w-0 flex-col gap-1">
                            <span className="text-xs font-bold text-muted-foreground ml-1">Hari</span>
                            <Select
                                options={filterOptions.days}
                                value={filterDay}
                                onChange={setFilterDay}
                                className="bg-card border border-border"
                            />
                        </div>
                        <div className="flex min-w-0 flex-col gap-1">
                            <span className="text-xs font-bold text-muted-foreground ml-1">Bulan</span>
                            <Select
                                options={filterOptions.months}
                                value={filterMonth}
                                onChange={setFilterMonth}
                                className="bg-card border border-border"
                            />
                        </div>
                        <div className="flex min-w-0 flex-col gap-1">
                            <span className="text-xs font-bold text-muted-foreground ml-1">Tahun</span>
                            <Select
                                options={filterOptions.years}
                                value={filterYear}
                                onChange={setFilterYear}
                                className="bg-card border border-border"
                            />
                        </div>
                    </div>

                    {isAdmin && (
                        <div className="mt-3 flex flex-col gap-1">
                            <span className="text-xs font-bold text-muted-foreground ml-1">Petugas</span>
                            <Select
                                options={filterOptions.users}
                                value={filterUser}
                                onChange={setFilterUser}
                                className="bg-card border border-border"
                            />
                        </div>
                    )}
                </div>
            </section>

            {/* Peringatan hari kosong */}
            {filledDays < 7 && (
                <div className="flex gap-3 rounded-[20px] border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/40" role="alert">
                    <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600" />
                    <div>
                        <p className="text-sm font-bold text-amber-800 dark:text-amber-200">
                            {7 - filledDays} hari minggu ini belum ada petugas piket
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-amber-700 dark:text-amber-300">
                            Hari kosong ditandai garis putus-putus di bawah. Tambahkan jadwal agar piket malam selalu terisi.
                        </p>
                    </div>
                </div>
            )}

            {/* Kalender mingguan */}
            <div className="rounded-[20px] border border-border bg-card p-4 shadow-sm sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-base font-bold text-foreground">
                        Minggu {format(weekDates[0], 'd MMM', { locale: id })} – {format(weekDates[6], 'd MMM yyyy', { locale: id })}
                    </h3>
                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${filledDays === 7 ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200' : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200'}`}>
                        {filledDays} / 7 hari terisi
                    </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7">
                    {HARI.map((hari, dayIndex) => {
                        const schedule = getScheduleForDay(hari, 'Malam');
                        const isToday = dayIndex === todayIndex;
                        const isEmpty = schedule.length === 0;
                        return (
                            <div
                                key={hari}
                                className={`min-h-[120px] rounded-2xl border p-3.5 ${
                                    isEmpty
                                        ? 'border-dashed border-amber-300 bg-amber-50/60 dark:border-amber-900 dark:bg-amber-950/20'
                                        : 'border-border bg-card'
                                } ${isToday ? 'ring-[3px] ring-sky-100 border-primary dark:ring-primary/20' : ''}`}
                            >
                                <p className="text-[13px] font-bold uppercase tracking-wide text-foreground">
                                    {hari}
                                    {isToday && <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-white normal-case tracking-normal">Hari ini</span>}
                                </p>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    {format(weekDates[dayIndex], 'd MMM yyyy', { locale: id })} · Shift Malam
                                </p>
                                <div className="mt-3 flex flex-col gap-2">
                                    {schedule.length > 0 ? (
                                        schedule.map((entry) => {
                                            const isCurrentUser = user?.karyawan?.id === entry.karyawan_id;
                                            return (
                                                <div key={entry.id} className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 ${isCurrentUser ? 'border-primary/30 bg-sky-50 dark:bg-primary/10' : 'border-border/60 bg-muted/40'}`}>
                                                    <div className="flex min-w-0 items-center gap-2.5">
                                                        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${isCurrentUser ? 'bg-primary text-white' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'}`}>
                                                            {entry.karyawan.nama.charAt(0)}
                                                        </span>
                                                        <span className="min-w-0">
                                                            <span className="block text-[13px] font-bold text-foreground leading-snug break-words">{entry.karyawan.nama}</span>
                                                            {entry.tanggal && (
                                                                <span className="block text-[11px] text-muted-foreground">
                                                                    {format(new Date(entry.tanggal), 'dd MMM yyyy', { locale: id })}
                                                                </span>
                                                            )}
                                                        </span>
                                                    </div>
                                                    {isAdmin && (
                                                        <button
                                                            type="button"
                                                            aria-label={`Hapus jadwal ${entry.karyawan.nama} hari ${hari}`}
                                                            onClick={(e) => { e.stopPropagation(); handleDelete(entry.id); }}
                                                            className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                                        >
                                                            <X className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                </div>
                                            );
                                        })
                                    ) : (
                                        <p className="flex items-center gap-2 py-3 text-xs font-semibold text-amber-700 dark:text-amber-300">
                                            <Calendar className="w-4 h-4 shrink-0" />
                                            Belum ada petugas
                                        </p>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
                <p className="mt-4 text-xs text-muted-foreground">
                    Tombol Cetak PDF aktif bila ada jadwal pada filter yang dipilih.
                </p>
            </div>

            {/* Form Modal */}
            <JadwalPiketFormModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                karyawans={karyawanData?.data || []}
            />

            {/* Print Preview Modal */}
            <Modal isOpen={isPrintModalOpen} onClose={() => setIsPrintModalOpen(false)} size="xl">
                <ModalHeader onClose={() => setIsPrintModalOpen(false)}>
                    Preview Absensi Piket
                </ModalHeader>
                <ModalBody className="bg-muted">
                    <div className="max-h-[75vh] overflow-auto p-4 flex justify-center">
                        <div id="piket-print-preview" className="bg-white shadow-xl origin-top scale-[0.6] sm:scale-[0.8] md:scale-90 lg:scale-100 min-w-[800px]">
                            <JadwalPiketPrintView
                                data={filteredData}
                                month={filterMonth}
                                year={filterYear}
                            />
                        </div>
                    </div>
                </ModalBody>
                <ModalFooter className="justify-between">
                    <p className="text-xs text-muted-foreground font-medium">
                        Catatan: Dokumen ini khusus untuk Absensi Piket Malam
                    </p>
                    <div className="flex gap-2">
                        <Button variant="ghost" onClick={() => setIsPrintModalOpen(false)}>
                            Batal
                        </Button>
                        <Button variant="primary" onClick={handlePrint} className="gap-2">
                            <Printer className="w-4 h-4" />
                            Cetak Absensi
                        </Button>
                    </div>
                </ModalFooter>
            </Modal>
        </section>
    );
}

// Form Modal
interface JadwalPiketFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    karyawans: Karyawan[];
}

function JadwalPiketFormModal({ isOpen, onClose, karyawans }: JadwalPiketFormModalProps) {
    const queryClient = useQueryClient();

    const [formData, setFormData] = useState<JadwalPiketFormData>({
        hari: 'Senin',
        tanggal: format(new Date(), 'yyyy-MM-dd'),
        shift: 'Pagi',
        karyawan_id: karyawans[0]?.id || 0,
    });

    // Update hari whenever tanggal changes
    useEffect(() => {
        if (formData.tanggal) {
            const date = new Date(formData.tanggal);
            const dayIndex = date.getDay();
            setFormData(prev => ({ ...prev, hari: HARI_MAP[dayIndex] }));
        }
    }, [formData.tanggal]);

    const createMutation = useMutation({
        mutationFn: (data: JadwalPiketFormData) => api.post<ApiResponse<JadwalPiket>>('/jadwal-pikets', data as unknown as Record<string, unknown>),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['jadwal-pikets'] });
            onClose();
        },
    });

    const handleSubmit = () => {
        if (!formData.tanggal) return;
        createMutation.mutate(formData);
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose}>
            <ModalHeader onClose={onClose}>Tambah Jadwal Piket</ModalHeader>
            <ModalBody>
                <div className="grid grid-cols-1 min-[480px]:grid-cols-2 gap-3">
                    <TanggalInput
                        label="Tanggal"
                        required
                        value={formData.tanggal}
                        onChange={(iso) => setFormData(prev => ({ ...prev, tanggal: iso }))}
                    />
                    <div className="space-y-2">
                        <label className="block text-sm font-medium">Hari</label>
                        <div className="px-4 py-2 bg-muted rounded-xl border border-border text-muted-foreground text-sm h-[42px] flex items-center">
                            {formData.hari}
                        </div>
                    </div>
                </div>

                <Select
                    label="Karyawan"
                    value={formData.karyawan_id ? String(formData.karyawan_id) : ''}
                    onChange={(value) => setFormData(prev => ({ ...prev, karyawan_id: Number(value) }))}
                    options={karyawans.map(k => ({ value: String(k.id), label: k.nama }))}
                    disabled={karyawans.length === 0}
                    showSearch={true}
                />


                {karyawans.length === 0 && (
                    <p className="text-xs text-danger">Tambahkan karyawan terlebih dahulu</p>
                )}

                {createMutation.error && (
                    <div className="p-3 bg-danger/10 text-danger rounded-lg text-sm">
                        {createMutation.error.message}
                    </div>
                )}
            </ModalBody>
            <ModalFooter>
                <Button variant="ghost" onClick={onClose}>
                    Batal
                </Button>
                <Button
                    variant="primary"
                    onClick={handleSubmit}
                    isLoading={createMutation.isPending}
                    isDisabled={karyawans.length === 0}
                >
                    Tambah Jadwal
                </Button>
            </ModalFooter>
        </Modal>
    );
}
