<?php

namespace Tests\Feature;

use App\Models\Kegiatan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class KegiatanWaktuMulaiSelesaiTest extends TestCase
{
    use RefreshDatabase;

    private User $karyawan;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('media');
        Role::create(['name' => 'admin', 'guard_name' => 'web']);
        Role::create(['name' => 'karyawan', 'guard_name' => 'web']);

        $this->karyawan = User::factory()->create()->assignRole('karyawan');
        Sanctum::actingAs($this->karyawan);
    }

    private function payload(array $extra = []): array
    {
        return array_merge([
            'tanggal' => '2026-12-18',
            'lokasi' => 'Taman Kota Cianjur',
            'uraian_kegiatan' => 'Pemangkasan pohon',
            'dokumentasi' => [UploadedFile::fake()->image('foto.jpg', 400, 300)],
        ], $extra);
    }

    private function kegiatanBerfoto(array $extra = []): Kegiatan
    {
        $kegiatan = Kegiatan::create(array_merge([
            'user_id' => $this->karyawan->id,
            'tanggal' => '2026-12-18',
            'hari' => 'Jumat',
            'lokasi' => 'Cianjur',
            'uraian_kegiatan' => 'Kegiatan lama',
        ], $extra));
        $kegiatan->addMedia(UploadedFile::fake()->image('foto.jpg', 400, 300))
            ->toMediaCollection('dokumentasi');

        return $kegiatan;
    }

    public function test_store_dengan_mulai_selesai_valid_dan_konversi_zona_waktu(): void
    {
        // 07.30 WIB tersimpan 00.30 UTC, konsisten dengan created_at.
        $this->post('/api/kegiatans', $this->payload([
            'waktu_mulai' => '2026-12-18T07:30:00+07:00',
            'waktu_selesai' => '2026-12-18T09:15:00+07:00',
        ]), ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('data.waktu_mulai', '2026-12-18T00:30:00.000000Z')
            ->assertJsonPath('data.waktu_selesai', '2026-12-18T02:15:00.000000Z');

        $this->assertDatabaseHas('kegiatans', [
            'waktu_mulai' => '2026-12-18 00:30:00',
            'waktu_selesai' => '2026-12-18 02:15:00',
        ]);

        $kegiatan = Kegiatan::first();
        $this->assertSame('07.30', $kegiatan->waktu_mulai->copy()->setTimezone('Asia/Jakarta')->format('H.i'));
        $this->assertSame('09.15', $kegiatan->waktu_selesai->copy()->setTimezone('Asia/Jakarta')->format('H.i'));
    }

    public function test_store_tanpa_waktu_ditolak_422(): void
    {
        $this->post('/api/kegiatans', $this->payload(), ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['waktu_mulai', 'waktu_selesai']);

        $this->assertDatabaseCount('kegiatans', 0);
    }

    public function test_store_selesai_sebelum_mulai_ditolak_422(): void
    {
        $this->post('/api/kegiatans', $this->payload([
            'waktu_mulai' => '2026-12-18T09:15:00+07:00',
            'waktu_selesai' => '2026-12-18T07:30:00+07:00',
        ]), ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('waktu_selesai');

        $this->assertDatabaseCount('kegiatans', 0);
    }

    public function test_store_hanya_satu_waktu_diisi_ditolak_422(): void
    {
        $this->post('/api/kegiatans', $this->payload([
            'waktu_mulai' => '2026-12-18T07:30:00+07:00',
        ]), ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('waktu_selesai');

        $this->post('/api/kegiatans', $this->payload([
            'waktu_selesai' => '2026-12-18T09:15:00+07:00',
        ]), ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('waktu_mulai');

        $this->assertDatabaseCount('kegiatans', 0);
    }

    public function test_update_kegiatan_lama_wajib_mengisi_waktu(): void
    {
        $kegiatan = $this->kegiatanBerfoto();

        // Tanpa field waktu sama sekali tetap ditolak karena data lama
        // belum punya waktu mulai dan selesai.
        $this->putJson("/api/kegiatans/{$kegiatan->id}", [
            'uraian_kegiatan' => 'Uraian diperbarui',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['waktu_mulai', 'waktu_selesai']);

        $this->putJson("/api/kegiatans/{$kegiatan->id}", [
            'waktu_mulai' => '2026-12-18T07:30:00+07:00',
            'waktu_selesai' => '2026-12-18T09:15:00+07:00',
        ])->assertOk()
            ->assertJsonPath('data.waktu_mulai', '2026-12-18T00:30:00.000000Z')
            ->assertJsonPath('data.waktu_selesai', '2026-12-18T02:15:00.000000Z');
    }

    public function test_update_tidak_bisa_mengosongkan_waktu(): void
    {
        $kegiatan = $this->kegiatanBerfoto([
            'waktu_mulai' => '2026-12-18 00:30:00',
            'waktu_selesai' => '2026-12-18 02:15:00',
        ]);

        $this->putJson("/api/kegiatans/{$kegiatan->id}", [
            'waktu_mulai' => '',
            'waktu_selesai' => '',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['waktu_mulai', 'waktu_selesai']);

        $this->assertNotNull($kegiatan->fresh()->waktu_mulai);
        $this->assertNotNull($kegiatan->fresh()->waktu_selesai);
    }

    public function test_update_tanpa_field_waktu_mempertahankan_waktu_existing(): void
    {
        // Klien lama yang tidak mengirim field waktu tidak menghapus waktu
        // yang sudah tersimpan.
        $kegiatan = $this->kegiatanBerfoto([
            'waktu_mulai' => '2026-12-18 00:30:00',
            'waktu_selesai' => '2026-12-18 02:15:00',
        ]);

        $this->putJson("/api/kegiatans/{$kegiatan->id}", [
            'uraian_kegiatan' => 'Uraian diperbarui',
        ])->assertOk()
            ->assertJsonPath('data.waktu_mulai', '2026-12-18T00:30:00.000000Z')
            ->assertJsonPath('data.waktu_selesai', '2026-12-18T02:15:00.000000Z');
    }

    public function test_update_selesai_sebelum_mulai_ditolak_422(): void
    {
        $kegiatan = $this->kegiatanBerfoto([
            'waktu_mulai' => '2026-12-18 00:30:00',
            'waktu_selesai' => '2026-12-18 02:15:00',
        ]);

        $this->putJson("/api/kegiatans/{$kegiatan->id}", [
            'waktu_mulai' => '2026-12-18T09:15:00+07:00',
            'waktu_selesai' => '2026-12-18T07:30:00+07:00',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('waktu_selesai');
    }
}
