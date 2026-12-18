/** Samarkan identifier panjang untuk daftar: tampilkan awal dan akhir saja. */
export function maskIdentifier(value: string | null | undefined): string {
    if (!value) return '-';
    const clean = value.replace(/\s+/g, '');
    if (clean.length <= 6) return '••••••';
    return `${clean.slice(0, 2)}••••••${clean.slice(-4)}`;
}
