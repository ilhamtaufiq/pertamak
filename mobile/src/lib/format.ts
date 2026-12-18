/** Format tanggal kegiatan + jam-menit pencatatan (Asia/Jakarta). */
export function formatTanggalJam(tanggal: string, createdAt?: string | null): string {
  const d = new Date(tanggal);
  const tanggalText = Number.isNaN(d.getTime())
    ? tanggal
    : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
  if (!createdAt) return tanggalText;
  const c = new Date(createdAt);
  if (Number.isNaN(c.getTime())) return tanggalText;
  const jam = c.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jakarta',
  }).replace(':', '.');
  return `${tanggalText}, ${jam} WIB`;
}

/** Samarkan identifier untuk tampilan ringkas: 19••••••0001, 08••••••89. */
export function maskIdentifier(value?: string | null): string {
  if (!value) return '-';
  const v = String(value).trim();
  if (v.length <= 4) return '••••';
  return `${v.slice(0, 2)}••••••${v.slice(-2)}`;
}
