import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import type { Kegiatan } from '../types/kegiatan';
import { formatTanggalJamKegiatan, formatRentangWaktu } from '../lib/tanggal';

interface KegiatanPrintViewProps {
    data: Kegiatan[];
    month?: string;
    year?: string;
    userInfo?: {
        nama: string;
        nip: string | null;
        jabatan: string;
    };
}

export function KegiatanPrintView({ data, month, year, userInfo }: KegiatanPrintViewProps) {
    const monthText = month ? `BULAN ${format(new Date(2024, parseInt(month) - 1), 'MMMM', { locale: id }).toUpperCase()}` : 'SEMUA BULAN';
    const displayYear = year || new Date().getFullYear().toString();
    const today = format(new Date(), 'dd MMMM yyyy', { locale: id });

    return (
        <div className="bg-white p-8 text-black font-serif" id="print-area">
            <style>
                {`

                /* Ekspor/cetak selalu terang: tema gelap sistem tidak boleh membuat teks putih. */
                :root { color-scheme: light; }
                #print-area, #print-area * { color: #000 !important; }
                #print-area { background: #fff !important; color-scheme: light; }
                #print-area th { background-color: #f3f4f6 !important; }
                #print-area .text-gray-500, #print-area .text-gray-400 { color: #374151 !important; }
                @media print {
                    @page { size: 210mm 330mm; margin: 1cm; orientation: portrait; }
                    body { background: #fff !important; color: #000 !important; color-scheme: light; }
                    #print-area { padding: 0; }
                }
                table { width: 100%; border-collapse: collapse; margin-top: 20px; table-layout: fixed; }
                th, td { border: 1px solid black; padding: 10px 6px; vertical-align: top; font-size: 11px; word-wrap: break-word; }
                th { background-color: #f3f4f6; font-weight: bold; text-align: center; text-transform: uppercase; }
                .header { text-align: center; margin-bottom: 25px; }
                .header h1 { font-size: 16px; font-weight: bold; margin: 0; padding: 0; text-transform: uppercase; line-height: 1.4; }
                .no-col { width: 35px; text-align: center; }
                .date-col { width: 105px; text-align: center; }
                .range-col { width: 95px; text-align: center; }
                .location-col { width: 110px; }
                .content-col { width: auto; }
                .image-col { width: 150px; }
                .doc-image { width: 100%; max-height: 120px; object-fit: cover; margin-bottom: 5px; border: 1px solid #ddd; }
                `}
            </style>

            <div className="header">
                <h1>JURNAL KEGIATAN SKP {monthText} {displayYear}</h1>
                <h1>UPTD PERTAMANAN DAN PEMAKAMAN</h1>
                {userInfo && (
                    <h1 className="mt-2 text-base">{userInfo.nama.toUpperCase()}</h1>
                )}
            </div>

            <table>
                <thead>
                    <tr>
                        <th className="no-col">NO</th>
                        <th className="date-col">HARI/TANGGAL & WAKTU</th>
                        <th className="range-col">MULAI - SELESAI</th>
                        <th className="location-col">LOKASI</th>
                        <th className="content-col">URAIAN KEGIATAN</th>
                        <th className="image-col">DOKUMENTASI</th>
                    </tr>
                </thead>
                <tbody>
                    {data.map((k, index) => (
                        <tr key={k.id}>
                            <td className="no-col">{index + 1}</td>
                            <td className="date-col text-center">
                                {k.hari},<br />
                                {formatTanggalJamKegiatan(k.tanggal, k.created_at)}
                            </td>
                            <td className="range-col text-center">
                                {formatRentangWaktu(k.waktu_mulai, k.waktu_selesai)}
                            </td>
                            <td className="location-col">
                                <ul className="list-disc ml-4">
                                    <li>{k.lokasi}</li>
                                </ul>
                            </td>
                            <td className="content-col whitespace-pre-wrap">
                                {k.uraian_kegiatan.split('\n').map((line, i) => (
                                    <div key={i} className="flex gap-2">
                                        <span>•</span>
                                        <span>{line.replace(/^[•\-\*]\s*/, '')}</span>
                                    </div>
                                ))}
                            </td>
                            <td className="image-col">
                                <div className="space-y-2">
                                    {k.dokumentasi.map((img) => (
                                        <img
                                            key={img.id}
                                            src={img.url}
                                            alt="Dokumentasi"
                                            className="doc-image"
                                        />
                                    ))}
                                    {k.dokumentasi.length === 0 && (
                                        <p className="text-[10px] text-center italic">Tidak ada foto</p>
                                    )}
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            {/* Signature Section */}
            {userInfo && (
                <div className="mt-12 flex justify-end">
                    <div className="text-center w-[300px]">
                        <p>Cianjur, {today}</p>
                        <p className="mt-1">Yang Melaporkan,</p>
                        <div className="h-[100px]" />
                        <p className="font-bold underline">{userInfo.nama}</p>
                        <p>NIP. {userInfo.nip || '-'}</p>
                    </div>
                </div>
            )}
        </div>
    );
}
