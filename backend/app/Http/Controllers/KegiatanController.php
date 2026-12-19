<?php

namespace App\Http\Controllers;

use App\Models\Kegiatan;
use App\Models\User;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Carbon\Carbon;
use App\Models\Folder;
use Spatie\MediaLibrary\MediaCollections\Models\Media;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use PhpOffice\PhpWord\PhpWord;
use PhpOffice\PhpWord\Settings;
use PhpOffice\PhpWord\IOFactory;
use PhpOffice\PhpWord\SimpleType\Jc;
use PhpOffice\PhpWord\Style\Table;

class KegiatanController extends Controller
{
    /**
     * Display a listing of kegiatans
     */
    public function index(Request $request): JsonResponse
    {
        $filters = $this->validatedFilters($request);
        $perPage = $request->integer('per_page', 15);

        $kegiatans = $this->filteredQuery($filters)
            ->orderBy('tanggal', 'desc')
            ->paginate($perPage);

        return response()->json($kegiatans);
    }

    /**
     * Export kegiatan to DOCX
     */
    public function exportDocx(Request $request)
    {
        // Increase memory and time limit for large exports with many images
        ini_set('memory_limit', '512M');
        set_time_limit(300);

        $filters = $this->validatedFilters($request);
        $kegiatans = $this->filteredQuery($filters)
            ->orderBy('tanggal', 'asc')
            ->get();

        // Escaping XML PhpWord mati secara default: teks berisi & atau <
        // (termasuk header Hari/Tanggal & Waktu) tertulis mentah dan membuat
        // document.xml tidak valid. Aktifkan supaya semua teks ter-escape.
        Settings::setOutputEscapingEnabled(true);

        $phpWord = new PhpWord();

        // Warna font eksplisit hitam: tanpa ini warna otomatis bisa tampil
        // putih mengikuti tema gelap aplikasi pembaca DOCX.
        $phpWord->setDefaultFontColor('000000');
        $fontHitam = ['color' => '000000'];
        $fontHitamBold = ['bold' => true, 'color' => '000000'];

        // Define styles
        $phpWord->addTitleStyle(1, ['bold' => true, 'size' => 16, 'color' => '000000'], ['alignment' => Jc::CENTER]);
        $phpWord->addTableStyle('KegiatanTable', [
            'borderSize' => 6,
            'borderColor' => '000000',
            'cellMargin' => 80,
            'alignment' => Jc::CENTER,
        ]);

        $section = $phpWord->addSection([
            'orientation' => 'portrait',
            'pageSizeW' => 11906,
            'pageSizeH' => 18709,
            'marginTop' => 800,
            'marginBottom' => 800,
            'marginLeft' => 800,
            'marginRight' => 800,
        ]);

        $section->addTitle('LAPORAN KEGIATAN', 1);
        
        if ($periode = $this->periodeLabel($filters)) {
            $section->addText("Periode: $periode", $fontHitamBold, ['alignment' => Jc::CENTER]);
        }

        if ($exportUser = $this->exportUser($filters)) {
            $section->addText("Nama: {$exportUser->name}", $fontHitamBold, ['alignment' => Jc::CENTER]);
        }

        $section->addTextBreak(1);

        $table = $section->addTable('KegiatanTable');

        // Header
        $table->addRow();
        $table->addCell(400, ['bgColor' => 'EEEEEE'])->addText('No', $fontHitamBold, ['alignment' => Jc::CENTER]);
        $table->addCell(1750, ['bgColor' => 'EEEEEE'])->addText('Hari/Tanggal & Waktu', $fontHitamBold, ['alignment' => Jc::CENTER]);
        $table->addCell(1650, ['bgColor' => 'EEEEEE'])->addText('Mulai - Selesai', $fontHitamBold, ['alignment' => Jc::CENTER]);
        $table->addCell(1450, ['bgColor' => 'EEEEEE'])->addText('Lokasi', $fontHitamBold, ['alignment' => Jc::CENTER]);
        $table->addCell(2600, ['bgColor' => 'EEEEEE'])->addText('Uraian Kegiatan', $fontHitamBold, ['alignment' => Jc::CENTER]);
        $table->addCell(2250, ['bgColor' => 'EEEEEE'])->addText('Dokumentasi', $fontHitamBold, ['alignment' => Jc::CENTER]);

        // Same per-export photo cap as the PDF, so memory stays bounded for large periods
        $limit = (int) config('kegiatan.pdf_max_images', 150);
        $embedded = 0;
        $skipped = 0;

        foreach ($kegiatans as $index => $kegiatan) {
            $table->addRow();
            $table->addCell(400)->addText($index + 1, $fontHitam, ['alignment' => Jc::CENTER]);
            $table->addCell(1750)->addText($this->exportTanggal($kegiatan), $fontHitam);
            $table->addCell(1650)->addText($this->exportRentangWaktu($kegiatan), $fontHitam, ['alignment' => Jc::CENTER]);
            $table->addCell(1450)->addText($kegiatan->lokasi, $fontHitam);
            $table->addCell(2600)->addText($kegiatan->uraian_kegiatan, $fontHitam);

            $docCell = $table->addCell(2250);
            foreach ($kegiatan->media as $media) {
                if ($embedded >= $limit) {
                    $skipped++;
                    continue;
                }

                $imagePath = $media->getPath('optimized');
                
                // Fallback to original if optimized doesn't exist
                if (!file_exists($imagePath)) {
                    $imagePath = $media->getPath();
                }

                if (file_exists($imagePath)) {
                    try {
                        $embedded++;
                        $docCell->addImage($imagePath, [
                            'width' => 105,
                            'height' => 120,
                            'marginTop' => 5,
                            'marginBottom' => 5,
                            'alignment' => Jc::CENTER
                        ]);
                        $docCell->addTextBreak(1);
                    } catch (\Exception $e) {
                        // Skip if image is invalid
                    }
                }
            }
        }

        $filename = $this->exportFilename($filters, 'docx');

        $objWriter = IOFactory::createWriter($phpWord, 'Word2007');
        
        $tempFile = tempnam(sys_get_temp_dir(), 'docx');
        $objWriter->save($tempFile);

        $response = response()->download($tempFile, $filename)->deleteFileAfterSend(true);
        $response->headers->set('X-Export-Images-Limit', (string) $limit);
        $response->headers->set('X-Export-Images-Skipped', (string) $skipped);

        return $response;
    }

    /**
     * Export kegiatan to PDF
     */
    public function exportPdf(Request $request)
    {
        ini_set('memory_limit', '512M');
        set_time_limit(300);

        $filters = $this->validatedFilters($request);
        $kegiatans = $this->filteredQuery($filters)
            ->orderBy('tanggal', 'asc')
            ->get();

        // Embed photos as data URIs so dompdf never needs filesystem or remote access.
        // Capped per export to keep memory bounded; the cap is reported via headers.
        $limit = (int) config('kegiatan.pdf_max_images', 150);
        $embedded = 0;
        $skipped = 0;

        $rows = $kegiatans->map(function (Kegiatan $kegiatan) use ($limit, &$embedded, &$skipped) {
            $images = [];
            foreach ($kegiatan->media as $media) {
                if ($embedded >= $limit) {
                    $skipped++;
                    continue;
                }

                $imagePath = $media->getPath('optimized');
                if (!file_exists($imagePath)) {
                    $imagePath = $media->getPath();
                }
                if (file_exists($imagePath)) {
                    $mime = mime_content_type($imagePath) ?: $media->mime_type;
                    $images[] = 'data:' . $mime . ';base64,' . base64_encode(file_get_contents($imagePath));
                    $embedded++;
                }
            }

            return [
                'tanggal' => $this->exportTanggal($kegiatan),
                'rentang_waktu' => $this->exportRentangWaktu($kegiatan),
                'lokasi' => $kegiatan->lokasi,
                'uraian' => $kegiatan->uraian_kegiatan,
                'images' => $images,
            ];
        });

        $pdf = Pdf::loadView('exports.kegiatan-pdf', [
            'rows' => $rows,
            'periode' => $this->periodeLabel($filters),
            'nama' => $this->exportUser($filters)?->name,
        ])->setPaper([0, 0, 595.28, 935.43]); // F4 (210 x 330 mm), same as the DOCX export

        return $pdf->download($this->exportFilename($filters, 'pdf'))
            ->header('X-Export-Images-Limit', (string) $limit)
            ->header('X-Export-Images-Skipped', (string) $skipped);
    }

    /**
     * Validate the shared list/export filters.
     */
    private function validatedFilters(Request $request): array
    {
        return $request->validate([
            'day' => 'nullable|integer|between:1,31',
            'month' => 'nullable|integer|between:1,12',
            'year' => 'nullable|integer|between:2000,2100',
            'user_id' => 'nullable|integer|exists:users,id',
            'per_page' => 'nullable|integer|between:1,100',
        ]);
    }

    /**
     * Base query honoring filters. Non-admins are always scoped to their own kegiatan.
     */
    private function filteredQuery(array $filters): Builder
    {
        $user = auth()->user();
        $query = Kegiatan::with(['media', 'user.karyawan']);

        if (!$user->hasRole('admin')) {
            $query->where('user_id', $user->id);
        } elseif (!empty($filters['user_id'])) {
            $query->where('user_id', $filters['user_id']);
        }

        if (!empty($filters['day'])) {
            $query->whereDay('tanggal', $filters['day']);
        }
        if (!empty($filters['month'])) {
            $query->whereMonth('tanggal', $filters['month']);
        }
        if (!empty($filters['year'])) {
            $query->whereYear('tanggal', $filters['year']);
        }

        return $query;
    }

    /**
     * Export date with recording time, e.g. "Kamis, 18 Desember 2026, 09.41 WIB".
     * The date comes from `tanggal`; the hour/minute from `created_at`, which is
     * stored in the app timezone (UTC) and converted once to Asia/Jakarta.
     * Without a valid `created_at` only the date is shown, no time is invented.
     */
    private function exportTanggal(Kegiatan $kegiatan): string
    {
        $tanggal = $kegiatan->hari . ', ' . $kegiatan->tanggal->copy()->locale('id')->translatedFormat('j F Y');

        if ($kegiatan->created_at) {
            $jam = $kegiatan->created_at->copy()->setTimezone('Asia/Jakarta')->format('H.i');
            $tanggal .= ", {$jam} WIB";
        }

        return $tanggal;
    }

    /**
     * Kolom terpisah "Mulai - Selesai" pada ekspor, format ringkas WIB.
     * Beda hari tanggalnya ikut tampil; kosong tampil tanda strip.
     * Nilai tersimpan UTC, dikonversi sekali ke Asia/Jakarta.
     */
    private function exportRentangWaktu(Kegiatan $kegiatan): string
    {
        if (!$kegiatan->waktu_mulai || !$kegiatan->waktu_selesai) {
            return '-';
        }

        $mulai = $kegiatan->waktu_mulai->copy()->setTimezone('Asia/Jakarta');
        $selesai = $kegiatan->waktu_selesai->copy()->setTimezone('Asia/Jakarta');

        if ($mulai->isSameDay($selesai)) {
            return $mulai->format('H.i') . ' - ' . $selesai->format('H.i') . ' WIB';
        }

        return $mulai->locale('id')->translatedFormat('j M Y H.i')
            . ' - ' . $selesai->locale('id')->translatedFormat('j M Y H.i') . ' WIB';
    }

    /**
     * Aturan waktu mulai/selesai. Keduanya wajib untuk kegiatan baru dan
     * hasil akhir update; selesai tidak boleh sebelum mulai. Kolom tetap
     * nullable demi data lama yang belum punya waktu.
     *
     * Pada update, $wajib false hanya bila klien tidak mengirim field waktu
     * sama sekali dan kegiatan existing sudah punya keduanya, supaya klien
     * lama tidak menghapus waktu yang sudah tersimpan.
     */
    private function waktuRules(bool $wajib = true): array
    {
        if ($wajib) {
            return [
                'waktu_mulai' => 'required|date',
                'waktu_selesai' => 'required|date|after_or_equal:waktu_mulai',
            ];
        }

        return [
            'waktu_mulai' => 'sometimes|nullable|date',
            'waktu_selesai' => 'sometimes|nullable|date|after_or_equal:waktu_mulai',
        ];
    }

    private function waktuMessages(): array
    {
        return [
            'waktu_mulai.required' => 'Waktu mulai wajib diisi.',
            'waktu_selesai.required' => 'Waktu selesai wajib diisi.',
            'waktu_selesai.after_or_equal' => 'Waktu selesai harus sesudah atau sama dengan waktu mulai.',
            'waktu_mulai.date' => 'Format waktu mulai tidak valid.',
            'waktu_selesai.date' => 'Format waktu selesai tidak valid.',
        ];
    }

    /** Normalisasi ke UTC untuk penyimpanan, konsisten dengan created_at. */
    private function normalisasiWaktu(array $validated): array
    {
        foreach (['waktu_mulai', 'waktu_selesai'] as $field) {
            if (array_key_exists($field, $validated)) {
                $validated[$field] = $validated[$field]
                    ? Carbon::parse($validated[$field])->setTimezone('UTC')
                    : null;
            }
        }

        return $validated;
    }

    /**
     * Human readable period for export headers, e.g. "Maret 2026" or "2026".
     */
    private function periodeLabel(array $filters): ?string
    {
        if (!empty($filters['month']) && !empty($filters['year'])) {
            return Carbon::createFromDate((int) $filters['year'], (int) $filters['month'], 1)->locale('id')->translatedFormat('F Y');
        }
        if (!empty($filters['year'])) {
            return (string) $filters['year'];
        }

        return null;
    }

    /**
     * The user whose kegiatan are exported (null when an admin exports everyone).
     */
    private function exportUser(array $filters): ?User
    {
        $user = auth()->user();
        if (!$user->hasRole('admin')) {
            return $user;
        }

        return !empty($filters['user_id']) ? User::find($filters['user_id']) : null;
    }

    /**
     * "Laporan Kegiatan - {Nama} - {Bulan} - {Tahun}.{ext}". Missing parts read "Semua ...".
     */
    private function exportFilename(array $filters, string $extension): string
    {
        $nama = $this->cleanFilenamePart($this->exportUser($filters)?->name ?? 'Semua Karyawan');
        $bulan = !empty($filters['month'])
            ? Carbon::create(2000, (int) $filters['month'], 1)->locale('id')->translatedFormat('F')
            : 'Semua Bulan';
        $tahun = !empty($filters['year']) ? (string) $filters['year'] : 'Semua Tahun';

        return "Laporan Kegiatan - {$nama} - {$bulan} - {$tahun}.{$extension}";
    }

    /** Removes characters that are not allowed in file names and collapses spaces. */
    private function cleanFilenamePart(string $value): string
    {
        $clean = str_replace(['/', '\\', ':', '*', '?', '"', '<', '>', '|'], ' ', $value);

        return trim(preg_replace('/\s+/', ' ', $clean));
    }

    /**
     * Store a newly created kegiatan
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate(array_merge([
            'tanggal' => 'required|date',
            'lokasi' => 'required|string|max:255',
            'latitude' => 'nullable|numeric|between:-90,90',
            'longitude' => 'nullable|numeric|between:-180,180',
            'uraian_kegiatan' => 'required|string',
            'dokumentasi' => 'required|array|min:1',
            'dokumentasi.*' => 'image|mimes:jpeg,png,jpg,gif|max:51200',
        ], $this->waktuRules()), array_merge([
            'dokumentasi.required' => 'Foto dokumentasi wajib diisi, tambahkan minimal 1 foto.',
            'dokumentasi.min' => 'Foto dokumentasi wajib diisi, tambahkan minimal 1 foto.',
        ], $this->waktuMessages()));
        $validated = $this->normalisasiWaktu($validated);

        // Auto-generate hari from tanggal
        $tanggal = Carbon::parse($validated['tanggal']);
        $hariIndo = [
            'Sunday' => 'Minggu',
            'Monday' => 'Senin',
            'Tuesday' => 'Selasa',
            'Wednesday' => 'Rabu',
            'Thursday' => 'Kamis',
            'Friday' => 'Jumat',
            'Saturday' => 'Sabtu',
        ];

        $kegiatan = Kegiatan::create([
            'user_id' => auth()->id(),
            'tanggal' => $validated['tanggal'],
            'hari' => $hariIndo[$tanggal->format('l')],
            'lokasi' => $validated['lokasi'],
            'latitude' => $validated['latitude'] ?? null,
            'longitude' => $validated['longitude'] ?? null,
            'uraian_kegiatan' => $validated['uraian_kegiatan'],
            'waktu_mulai' => $validated['waktu_mulai'] ?? null,
            'waktu_selesai' => $validated['waktu_selesai'] ?? null,
        ]);

        // Handle multiple dokumentasi uploads
        if ($request->hasFile('dokumentasi')) {
            foreach ($request->file('dokumentasi') as $file) {
                $kegiatan->addMedia($file)
                    ->toMediaCollection('dokumentasi');
            }
        }

        return response()->json([
            'message' => 'Kegiatan berhasil ditambahkan',
            'data' => $kegiatan->load('media'),
        ], 201);
    }

    /**
     * Display the specified kegiatan
     */
    public function show(Kegiatan $kegiatan): JsonResponse
    {
        $user = auth()->user();
        if (!$user->hasRole('admin') && $kegiatan->user_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        return response()->json($kegiatan->load('media'));
    }

    /**
     * Update the specified kegiatan
     */
    public function update(Request $request, Kegiatan $kegiatan): JsonResponse
    {
        $user = auth()->user();
        if (!$user->hasRole('admin') && $kegiatan->user_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        // Hasil akhir update wajib punya waktu mulai dan selesai. Klien lama
        // yang tidak mengirim field waktu pada kegiatan yang sudah punya
        // keduanya tetap diterima dan waktunya dipertahankan; kegiatan lama
        // tanpa waktu wajib mengirim keduanya.
        $waktuWajib = $request->hasAny(['waktu_mulai', 'waktu_selesai'])
            || !$kegiatan->waktu_mulai
            || !$kegiatan->waktu_selesai;

        $validated = $request->validate(array_merge([
            'tanggal' => 'sometimes|required|date',
            'lokasi' => 'sometimes|required|string|max:255',
            'latitude' => 'nullable|numeric|between:-90,90',
            'longitude' => 'nullable|numeric|between:-180,180',
            'uraian_kegiatan' => 'sometimes|required|string',
            'dokumentasi' => 'nullable|array',
            'dokumentasi.*' => 'image|mimes:jpeg,png,jpg,gif|max:51200',
            'delete_dokumentasi' => 'nullable|array',
            'delete_dokumentasi.*' => 'integer',
        ], $this->waktuRules($waktuWajib)), $this->waktuMessages());
        $validated = $this->normalisasiWaktu($validated);

        // Foto dokumentasi wajib: foto existing yang tidak dihapus dan foto
        // baru yang diupload dihitung bersama, hasil akhir minimal 1 foto.
        $existingIds = $kegiatan->media()
            ->where('collection_name', 'dokumentasi')
            ->pluck('id');
        $deleteIds = collect($request->input('delete_dokumentasi', []))
            ->map(fn ($id) => (int) $id);
        $remaining = $existingIds->diff($deleteIds)->count();
        $uploaded = $request->hasFile('dokumentasi')
            ? count($request->file('dokumentasi'))
            : 0;
        if ($remaining + $uploaded < 1) {
            throw ValidationException::withMessages([
                'dokumentasi' => 'Foto dokumentasi wajib diisi, tambahkan minimal 1 foto.',
            ]);
        }

        // Update hari if tanggal changed
        if (isset($validated['tanggal'])) {
            $tanggal = Carbon::parse($validated['tanggal']);
            $hariIndo = [
                'Sunday' => 'Minggu',
                'Monday' => 'Senin',
                'Tuesday' => 'Selasa',
                'Wednesday' => 'Rabu',
                'Thursday' => 'Kamis',
                'Friday' => 'Jumat',
                'Saturday' => 'Sabtu',
            ];
            $validated['hari'] = $hariIndo[$tanggal->format('l')];
        }

        $kegiatan->update($validated);

        // Delete selected dokumentasi
        if ($request->has('delete_dokumentasi')) {
            $kegiatan->media()
                ->whereIn('id', $request->delete_dokumentasi)
                ->delete();
        }

        // Add new dokumentasi
        if ($request->hasFile('dokumentasi')) {
            foreach ($request->file('dokumentasi') as $file) {
                $kegiatan->addMedia($file)
                    ->toMediaCollection('dokumentasi');
            }
        }

        return response()->json([
            'message' => 'Kegiatan berhasil diperbarui',
            'data' => $kegiatan->fresh()->load('media'),
        ]);
    }

    /**
     * Remove the specified kegiatan
     */
    public function destroy(Kegiatan $kegiatan): JsonResponse
    {
        $user = auth()->user();
        if (!$user->hasRole('admin') && $kegiatan->user_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $kegiatan->delete();

        return response()->json([
            'message' => 'Kegiatan berhasil dihapus',
        ]);
    }
}
