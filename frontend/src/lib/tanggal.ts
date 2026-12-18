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
