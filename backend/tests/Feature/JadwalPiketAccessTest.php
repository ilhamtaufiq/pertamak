<?php

namespace Tests\Feature;

use App\Models\JadwalPiket;
use App\Models\Karyawan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class JadwalPiketAccessTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;
    private User $karyawan;
    private Karyawan $budi;
    private Karyawan $siti;
    private JadwalPiket $jadwalBudi;
    private JadwalPiket $jadwalSiti;

    protected function setUp(): void
    {
        parent::setUp();

        Role::create(['name' => 'admin', 'guard_name' => 'web']);
        Role::create(['name' => 'karyawan', 'guard_name' => 'web']);

        $this->admin = User::factory()->create()->assignRole('admin');
        $this->karyawan = User::factory()->create()->assignRole('karyawan');
        $other = User::factory()->create()->assignRole('karyawan');

        $this->budi = Karyawan::create([
            'user_id' => $this->karyawan->id,
            'nama' => 'Budi',
            'jabatan' => 'Staf',
        ]);
        $this->siti = Karyawan::create([
            'user_id' => $other->id,
            'nama' => 'Siti',
            'jabatan' => 'Staf',
        ]);

        $this->jadwalBudi = JadwalPiket::create([
            'hari' => 'Senin',
            'tanggal' => '2026-12-21',
            'shift' => 'Malam',
            'karyawan_id' => $this->budi->id,
        ]);
        $this->jadwalSiti = JadwalPiket::create([
            'hari' => 'Selasa',
            'tanggal' => '2026-12-22',
            'shift' => 'Malam',
            'karyawan_id' => $this->siti->id,
        ]);
    }

    public function test_admin_can_create_update_and_delete_jadwal_piket(): void
    {
        Sanctum::actingAs($this->admin);

        $this->postJson('/api/jadwal-pikets', [
            'hari' => 'Rabu',
            'tanggal' => '2026-12-23',
            'karyawan_id' => $this->budi->id,
        ])->assertCreated();

        $this->putJson("/api/jadwal-pikets/{$this->jadwalBudi->id}", [
            'hari' => 'Kamis',
            'tanggal' => '2026-12-24',
        ])->assertOk();

        $this->deleteJson("/api/jadwal-pikets/{$this->jadwalSiti->id}")->assertOk();

        $this->assertDatabaseHas('jadwal_pikets', ['id' => $this->jadwalBudi->id, 'hari' => 'Kamis']);
        $this->assertDatabaseMissing('jadwal_pikets', ['id' => $this->jadwalSiti->id]);
    }

    public function test_karyawan_cannot_create_update_or_delete_jadwal_piket(): void
    {
        Sanctum::actingAs($this->karyawan);

        $this->postJson('/api/jadwal-pikets', [
            'hari' => 'Rabu',
            'tanggal' => '2026-12-23',
            'karyawan_id' => $this->budi->id,
        ])->assertForbidden();

        $this->putJson("/api/jadwal-pikets/{$this->jadwalBudi->id}", [
            'hari' => 'Kamis',
            'tanggal' => '2026-12-24',
        ])->assertForbidden();

        $this->deleteJson("/api/jadwal-pikets/{$this->jadwalBudi->id}")->assertForbidden();

        $this->assertDatabaseHas('jadwal_pikets', ['id' => $this->jadwalBudi->id, 'hari' => 'Senin']);
        $this->assertDatabaseCount('jadwal_pikets', 2);
    }

    public function test_karyawan_index_and_show_only_cover_own_jadwal(): void
    {
        Sanctum::actingAs($this->karyawan);

        $rows = $this->getJson('/api/jadwal-pikets')->assertOk()->json('data');
        $this->assertCount(1, $rows);
        $this->assertSame($this->jadwalBudi->id, $rows[0]['id']);

        $this->getJson("/api/jadwal-pikets/{$this->jadwalBudi->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $this->jadwalBudi->id);

        $this->getJson("/api/jadwal-pikets/{$this->jadwalSiti->id}")->assertForbidden();
    }

    public function test_admin_can_show_any_jadwal(): void
    {
        Sanctum::actingAs($this->admin);

        $this->getJson("/api/jadwal-pikets/{$this->jadwalSiti->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $this->jadwalSiti->id);
    }
}
