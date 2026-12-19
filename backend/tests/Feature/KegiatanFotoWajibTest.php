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

class KegiatanFotoWajibTest extends TestCase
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
            'tanggal' => '2026-03-02',
            'lokasi' => 'Taman Kota Cianjur',
            'uraian_kegiatan' => 'Pemangkasan pohon',
            'waktu_mulai' => '2026-03-02T07:30:00+07:00',
            'waktu_selesai' => '2026-03-02T09:15:00+07:00',
        ], $extra);
    }

    private function kegiatanTanpaFoto(): Kegiatan
    {
        return Kegiatan::create([
            'user_id' => $this->karyawan->id,
            'tanggal' => '2026-03-02',
            'hari' => 'Senin',
            'lokasi' => 'Cianjur',
            'uraian_kegiatan' => 'Kegiatan lama',
            'waktu_mulai' => '2026-03-02 00:30:00',
            'waktu_selesai' => '2026-03-02 02:15:00',
        ]);
    }

    public function test_store_tanpa_foto_ditolak_422(): void
    {
        $this->postJson('/api/kegiatans', $this->payload())
            ->assertUnprocessable()
            ->assertJsonValidationErrors('dokumentasi');

        $this->assertDatabaseCount('kegiatans', 0);
    }

    public function test_store_dengan_foto_diterima(): void
    {
        $this->post('/api/kegiatans', $this->payload([
            'dokumentasi' => [UploadedFile::fake()->image('foto.jpg', 400, 300)],
        ]), ['Accept' => 'application/json'])
            ->assertCreated();

        $kegiatan = Kegiatan::first();
        $this->assertNotNull($kegiatan);
        $this->assertSame(1, $kegiatan->getMedia('dokumentasi')->count());
    }

    public function test_update_kegiatan_berfoto_tanpa_upload_baru_diterima(): void
    {
        $kegiatan = $this->kegiatanTanpaFoto();
        $kegiatan->addMedia(UploadedFile::fake()->image('foto.jpg', 400, 300))
            ->toMediaCollection('dokumentasi');

        $this->putJson("/api/kegiatans/{$kegiatan->id}", [
            'uraian_kegiatan' => 'Uraian diperbarui',
        ])->assertOk();
    }

    public function test_update_kegiatan_tanpa_foto_dan_tanpa_upload_ditolak(): void
    {
        $kegiatan = $this->kegiatanTanpaFoto();

        $this->putJson("/api/kegiatans/{$kegiatan->id}", [
            'uraian_kegiatan' => 'Uraian diperbarui',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('dokumentasi');
    }

    public function test_update_menghapus_semua_foto_existing_ditolak(): void
    {
        $kegiatan = $this->kegiatanTanpaFoto();
        $media = $kegiatan->addMedia(UploadedFile::fake()->image('foto.jpg', 400, 300))
            ->toMediaCollection('dokumentasi');

        $this->putJson("/api/kegiatans/{$kegiatan->id}", [
            'delete_dokumentasi' => [$media->id],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('dokumentasi');

        $this->assertSame(1, $kegiatan->fresh()->getMedia('dokumentasi')->count());
    }
}
