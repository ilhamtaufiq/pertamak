<?php

namespace Tests\Feature;

use App\Models\Kegiatan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class KegiatanExportTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;
    private User $karyawan;
    private User $other;

    protected function setUp(): void
    {
        parent::setUp();

        Role::create(['name' => 'admin', 'guard_name' => 'web']);
        Role::create(['name' => 'karyawan', 'guard_name' => 'web']);

        $this->admin = User::factory()->create()->assignRole('admin');
        $this->karyawan = User::factory()->create(['name' => 'Budi'])->assignRole('karyawan');
        $this->other = User::factory()->create(['name' => 'Siti'])->assignRole('karyawan');

        $this->kegiatan($this->karyawan, '2026-03-02', 'Survey Budi Maret');
        $this->kegiatan($this->karyawan, '2025-03-10', 'Survey Budi tahun lalu');
        $this->kegiatan($this->other, '2026-03-05', 'Survey Siti Maret');
    }

    private function kegiatan(User $user, string $tanggal, string $uraian): Kegiatan
    {
        return Kegiatan::create([
            'user_id' => $user->id,
            'tanggal' => $tanggal,
            'hari' => 'Senin',
            'lokasi' => 'Cianjur',
            'uraian_kegiatan' => $uraian,
        ]);
    }

    public function test_karyawan_pdf_export_only_contains_own_kegiatan(): void
    {
        Sanctum::actingAs($this->karyawan);

        $response = $this->get('/api/kegiatans/export/pdf?month=3&year=2026&user_id=' . $this->other->id);

        $response->assertOk();
        $response->assertHeader('content-type', 'application/pdf');
        $this->assertStringContainsString('filename="Laporan Kegiatan - Budi - Maret - 2026.pdf"', $response->headers->get('content-disposition'));
        $this->assertStringStartsWith('%PDF', $response->getContent());
    }

    public function test_pdf_view_scopes_rows_to_requesting_karyawan(): void
    {
        Sanctum::actingAs($this->karyawan);

        // Render the HTML the PDF is built from to assert on its contents
        \Barryvdh\DomPDF\Facade\Pdf::shouldReceive('loadView')
            ->once()
            ->withArgs(function ($view, $data) {
                $uraian = collect($data['rows'])->pluck('uraian')->all();

                return $view === 'exports.kegiatan-pdf'
                    && $uraian === ['Survey Budi Maret']
                    && $data['periode'] === 'Maret 2026'
                    && $data['nama'] === 'Budi';
            })
            ->andReturnSelf();
        \Barryvdh\DomPDF\Facade\Pdf::shouldReceive('setPaper')->andReturnSelf();
        \Barryvdh\DomPDF\Facade\Pdf::shouldReceive('download')->andReturn(response('ok'));

        $this->get('/api/kegiatans/export/pdf?month=3&year=2026')->assertOk();
    }

    public function test_pdf_export_date_includes_recording_time_in_wib(): void
    {
        // created_at is stored in UTC (app timezone): 02.41 UTC is 09.41 WIB.
        Kegiatan::where('uraian_kegiatan', 'Survey Budi Maret')
            ->update([
                'created_at' => '2026-03-02 02:41:00',
                'waktu_mulai' => '2026-03-02 00:30:00',
                'waktu_selesai' => '2026-03-02 02:15:00',
            ]);
        // Without created_at the export shows the date only, no invented time.
        $tanpaJam = $this->kegiatan($this->karyawan, '2026-03-03', 'Survey Budi tanpa jam');
        Kegiatan::whereKey($tanpaJam->id)->update(['created_at' => null]);

        Sanctum::actingAs($this->karyawan);

        \Barryvdh\DomPDF\Facade\Pdf::shouldReceive('loadView')
            ->once()
            ->withArgs(function ($view, $data) {
                $tanggal = collect($data['rows'])->pluck('tanggal')->all();
                $rentang = collect($data['rows'])->pluck('rentang_waktu')->all();

                return $view === 'exports.kegiatan-pdf'
                    && $tanggal === [
                        'Senin, 2 Maret 2026, 09.41 WIB',
                        'Senin, 3 Maret 2026',
                    ]
                    && $rentang === ['07.30 - 09.15 WIB', '-'];
            })
            ->andReturnSelf();
        \Barryvdh\DomPDF\Facade\Pdf::shouldReceive('setPaper')->andReturnSelf();
        \Barryvdh\DomPDF\Facade\Pdf::shouldReceive('download')->andReturn(response('ok'));

        $this->get('/api/kegiatans/export/pdf?month=3&year=2026')->assertOk();
    }

    public function test_docx_export_date_includes_recording_time_in_wib(): void
    {
        if (!class_exists(\ZipArchive::class)) {
            $this->markTestSkipped('ZipArchive tidak tersedia');
        }

        Kegiatan::where('uraian_kegiatan', 'Survey Budi Maret')
            ->update([
                'created_at' => '2026-03-02 02:41:00',
                'uraian_kegiatan' => 'Pembersihan & penataan <taman>',
                // 07.30-09.15 WIB tersimpan sebagai UTC.
                'waktu_mulai' => '2026-03-02 00:30:00',
                'waktu_selesai' => '2026-03-02 02:15:00',
            ]);

        Sanctum::actingAs($this->karyawan);

        $response = $this->get('/api/kegiatans/export/docx?month=3&year=2026');
        $response->assertOk();

        $zip = new \ZipArchive();
        $zip->open($response->baseResponse->getFile()->getRealPath());
        $documentXml = $zip->getFromName('word/document.xml');
        $stylesXml = $zip->getFromName('word/styles.xml');
        $zip->close();
        $this->assertStringContainsString('000000', $stylesXml);

        $this->assertStringContainsString('Hari/Tanggal &amp; Waktu', $documentXml);
        $this->assertStringContainsString('Senin, 2 Maret 2026, 09.41 WIB', $documentXml);
        // Kolom terpisah Mulai - Selesai, bukan digabung ke kolom tanggal.
        $this->assertStringContainsString('Mulai - Selesai', $documentXml);
        $this->assertStringContainsString('07.30 - 09.15 WIB', $documentXml);
        // Warna font eksplisit hitam, bukan otomatis yang bisa tampil putih
        // mengikuti tema gelap pembaca DOCX.
        $this->assertStringContainsString('w:val="000000"', $documentXml);
        $this->assertStringNotContainsString('w:val="FFFFFF"', $documentXml);
        // Teks pengguna ber-& dan < harus ter-escape, bukan mentah merusak XML.
        $this->assertStringContainsString('Pembersihan &amp; penataan &lt;taman&gt;', $documentXml);
        $this->assertStringNotContainsString('Pembersihan & penataan', $documentXml);
    }

    public function test_docx_export_works_for_karyawan(): void
    {
        Sanctum::actingAs($this->karyawan);

        $response = $this->get('/api/kegiatans/export/docx?month=3&year=2026');

        $response->assertOk();
        $this->assertStringContainsString('.docx', $response->headers->get('content-disposition'));
    }

    public function test_invalid_filters_are_rejected(): void
    {
        Sanctum::actingAs($this->karyawan);

        $this->getJson('/api/kegiatans/export/pdf?month=13')->assertUnprocessable();
        $this->getJson('/api/kegiatans/export/docx?year=abc')->assertUnprocessable();
        $this->getJson('/api/kegiatans?day=0')->assertUnprocessable();
    }

    public function test_empty_filters_are_ignored(): void
    {
        Sanctum::actingAs($this->karyawan);

        $this->getJson('/api/kegiatans?month=&year=')
            ->assertOk()
            ->assertJsonCount(2, 'data');
    }

    public function test_index_is_scoped_for_karyawan_and_filterable_for_admin(): void
    {
        Sanctum::actingAs($this->karyawan);
        $this->getJson('/api/kegiatans?year=2026')->assertOk()->assertJsonCount(1, 'data');

        Sanctum::actingAs($this->admin);
        $this->getJson('/api/kegiatans?month=3&year=2026')->assertOk()->assertJsonCount(2, 'data');
        $this->getJson('/api/kegiatans?user_id=' . $this->other->id)->assertOk()->assertJsonCount(1, 'data');
    }

    public function test_karyawan_cannot_view_other_users_kegiatan(): void
    {
        $foreign = Kegiatan::where('user_id', $this->other->id)->first();
        $own = Kegiatan::where('user_id', $this->karyawan->id)->first();

        Sanctum::actingAs($this->karyawan);
        $this->getJson("/api/kegiatans/{$foreign->id}")->assertForbidden();
        $this->getJson("/api/kegiatans/{$own->id}")->assertOk();

        Sanctum::actingAs($this->admin);
        $this->getJson("/api/kegiatans/{$foreign->id}")->assertOk();
    }
}
