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

function jamWibMobile(value: string): string | null {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d
    .toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Jakarta' })
    .replace(':', '.');
}

/** Waktu mulai/selesai lengkap WIB, contoh "Jumat, 18 Desember 2026, 07.30 WIB". */
export function formatWaktuKegiatan(value?: string | null): string {
  if (!value) return '-';
  const d = new Date(value);
  const jam = jamWibMobile(value);
  if (Number.isNaN(d.getTime()) || !jam) return '-';
  const tanggal = d.toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta',
  });
  return `${tanggal}, ${jam} WIB`;
}

/** Rentang ringkas "07.30 - 09.15 WIB"; beda hari tanggal ikut tampil. */
export function formatRentangWaktu(mulai?: string | null, selesai?: string | null): string {
  if (!mulai || !selesai) return '-';
  const jamMulai = jamWibMobile(mulai);
  const jamSelesai = jamWibMobile(selesai);
  if (!jamMulai || !jamSelesai) return '-';
  const hari = (v: string) => new Date(v).toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
  if (hari(mulai) === hari(selesai)) return `${jamMulai} - ${jamSelesai} WIB`;
  const tgl = (v: string) => new Date(v).toLocaleDateString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta',
  });
  return `${tgl(mulai)} ${jamMulai} - ${tgl(selesai)} ${jamSelesai} WIB`;
}
