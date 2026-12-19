import { format } from 'date-fns';
import { id } from 'date-fns/locale';

/**
 * Tanggal kegiatan + jam-menit pencatatan untuk ekspor/cetak dan
 * detail kegiatan web, konsisten dengan ekspor backend dan detail mobile.
 * Tanggal dari `tanggal`, jam-menit dari `created_at` (Asia/Jakarta).
 * Tanpa `created_at` yang valid hanya tanggal yang tampil.
 * Contoh: "18 Desember 2026, 09.41 WIB".
 */
export function formatTanggalJamKegiatan(
    tanggal: string,
    createdAt?: string | null,
    options?: { denganHari?: boolean },
): string {
    const tanggalText = format(
        new Date(tanggal),
        options?.denganHari ? 'EEEE, d MMMM yyyy' : 'dd MMMM yyyy',
        { locale: id },
    );
    if (!createdAt) return tanggalText;

    const created = new Date(createdAt);
    if (Number.isNaN(created.getTime())) return tanggalText;

    const jam = created
        .toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
            timeZone: 'Asia/Jakarta',
        })
        .replace(':', '.');

    return `${tanggalText}, ${jam} WIB`;
}

function jamWib(value: string): string | null {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return null;
    return d
        .toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
            timeZone: 'Asia/Jakarta',
        })
        .replace(':', '.');
}

function tanggalWib(value: string): string | null {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
}

/** Waktu mulai/selesai lengkap, contoh "Jumat, 18 Desember 2026, 07.30 WIB". */
export function formatWaktuKegiatan(value?: string | null): string {
    if (!value) return '-';
    const d = new Date(value);
    const jam = jamWib(value);
    if (Number.isNaN(d.getTime()) || !jam) return '-';
    const tanggal = d.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'Asia/Jakarta',
    });
    return `${tanggal}, ${jam} WIB`;
}

/**
 * Rentang ringkas untuk daftar dan kolom ekspor "Mulai - Selesai".
 * Contoh "07.30 - 09.15 WIB"; beda hari tanggalnya ikut tampil.
 */
export function formatRentangWaktu(mulai?: string | null, selesai?: string | null): string {
    if (!mulai || !selesai) return '-';
    const jamMulai = jamWib(mulai);
    const jamSelesai = jamWib(selesai);
    if (!jamMulai || !jamSelesai) return '-';
    if (tanggalWib(mulai) === tanggalWib(selesai)) {
        return `${jamMulai} - ${jamSelesai} WIB`;
    }
    const tgl = (v: string) =>
        new Date(v).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            timeZone: 'Asia/Jakarta',
        });
    return `${tgl(mulai)} ${jamMulai} - ${tgl(selesai)} ${jamSelesai} WIB`;
}

/** Nilai API (ISO UTC) ke nilai input datetime-local waktu Jakarta. */
export function keDatetimeLocal(value?: string | null): string {
    if (!value) return '';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    const jakarta = new Date(d.getTime() + 7 * 60 * 60 * 1000);
    return jakarta.toISOString().slice(0, 16);
}

/** Nilai datetime-local dianggap waktu Jakarta, dikirim sebagai ISO UTC. */
export function dariDatetimeLocal(value: string): string {
    return new Date(`${value}:00+07:00`).toISOString();
}

/**
 * Jam 24 jam format HH.MM (00.00-23.59). Input datetime-local tidak
 * dipakai untuk pilihan waktu karena tampilannya mengikuti locale
 * browser dan bisa menjadi AM/PM.
 */
export function jam24Valid(jam: string): boolean {
    return /^([01]\d|2[0-3])\.[0-5]\d$/.test(jam);
}

/** Rapikan ketikan jam menjadi HH.MM; huruf AM/PM dibuang lalu ditolak validasi bila tidak lengkap. */
export function formatInputJam24(raw: string): string {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    if (digits.length <= 2) return digits;
    return `${digits.slice(0, 2)}.${digits.slice(2)}`;
}

/** Pisah nilai datetime-local "YYYY-MM-DDTHH:MM" menjadi tanggal dan jam HH.MM. */
export function pisahTanggalJam(value: string): { tanggal: string; jam: string } {
    if (!value) return { tanggal: '', jam: '' };
    const [tanggal, waktu = ''] = value.split('T');
    return { tanggal, jam: waktu.slice(0, 5).replace(':', '.') };
}

/** Gabung tanggal dan jam HH.MM menjadi nilai datetime-local; kosong bila salah satu kosong. */
export function gabungTanggalJam(tanggal: string, jam: string): string {
    if (!tanggal || !jam) return '';
    return `${tanggal}T${jam.replace('.', ':')}`;
}

/**
 * Isian tanggal teks DD/MM/YYYY. Input date bawaan browser tidak dipakai
 * karena tampilannya mengikuti locale (bisa mm/dd/yyyy). Nilai yang
 * dipertukarkan dengan API tetap ISO YYYY-MM-DD.
 */
export function formatInputTanggal(raw: string): string {
    const digits = raw.replace(/\D/g, '').slice(0, 8);
    if (digits.length <= 2) return digits;
    if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

/** ISO YYYY-MM-DD menjadi tampilan DD/MM/YYYY; kosong bila tidak valid. */
export function isoKeTanggalInput(iso: string): string {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (!m) return '';
    return `${m[3]}/${m[2]}/${m[1]}`;
}

/** Tampilan DD/MM/YYYY menjadi ISO YYYY-MM-DD; kosong bila bukan tanggal nyata. */
export function tanggalInputKeIso(value: string): string {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
    if (!m) return '';
    const [, dd, mm, yyyy] = m;
    const d = new Date(Date.UTC(Number(yyyy), Number(mm) - 1, Number(dd)));
    if (
        d.getUTCFullYear() !== Number(yyyy) ||
        d.getUTCMonth() !== Number(mm) - 1 ||
        d.getUTCDate() !== Number(dd)
    ) {
        return '';
    }
    return `${yyyy}-${mm}-${dd}`;
}

/**
 * Jam awal form Tambah Kegiatan: jam sekarang WIB untuk mulai dan satu jam
 * sesudahnya untuk selesai (dibatasi 23.59 pada hari yang sama), format
 * 24 jam HH.MM. Pengguna menyesuaikannya sebelum simpan.
 */
export function jamDefaultMulaiSelesai(sekarang: Date = new Date()): { mulaiJam: string; selesaiJam: string } {
    const jakarta = new Date(sekarang.getTime() + 7 * 60 * 60 * 1000);
    const menitMulai = jakarta.getUTCHours() * 60 + jakarta.getUTCMinutes();
    const menitSelesai = Math.min(menitMulai + 60, 23 * 60 + 59);
    const keJam = (menit: number) =>
        `${String(Math.floor(menit / 60)).padStart(2, '0')}.${String(menit % 60).padStart(2, '0')}`;
    return { mulaiJam: keJam(menitMulai), selesaiJam: keJam(menitSelesai) };
}

/**
 * Tanggal mulai/selesai mengikuti tanggal kegiatan selama pengguna belum
 * mengubahnya manual (mis. untuk kegiatan lintas hari).
 */
export function tanggalWaktuMengikuti(
    tanggalKegiatan: string,
    tanggalWaktu: string,
    sudahDiubahManual: boolean,
): string {
    return sudahDiubahManual ? tanggalWaktu : tanggalKegiatan;
}
