<?php

namespace Tests\Feature;

use App\Models\Karyawan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class AuthProfileTest extends TestCase
{
    use RefreshDatabase;

    private User $karyawan;

    protected function setUp(): void
    {
        parent::setUp();

        Role::create(['name' => 'admin', 'guard_name' => 'web']);
        Role::create(['name' => 'karyawan', 'guard_name' => 'web']);

        $this->karyawan = User::factory()->create([
            'name' => 'Budi',
            'email' => 'budi@example.com',
            'password' => Hash::make('rahasia123'),
        ])->assignRole('karyawan');
    }

    public function test_wrong_credentials_return_an_indonesian_message(): void
    {
        $this->postJson('/api/login', ['email' => 'budi@example.com', 'password' => 'salah-sekali'])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Kredensial yang diberikan salah.');
    }

    public function test_user_can_update_own_name_and_email(): void
    {
        Sanctum::actingAs($this->karyawan);

        $this->patchJson('/api/me', ['name' => 'Budi Santoso', 'email' => 'budi.s@example.com'])
            ->assertOk()
            ->assertJsonPath('user.name', 'Budi Santoso')
            ->assertJsonPath('user.email', 'budi.s@example.com');

        $this->assertDatabaseHas('users', ['id' => $this->karyawan->id, 'name' => 'Budi Santoso']);
    }

    public function test_email_must_be_unique_on_profile_update(): void
    {
        User::factory()->create(['email' => 'taken@example.com']);
        Sanctum::actingAs($this->karyawan);

        $this->patchJson('/api/me', ['email' => 'taken@example.com'])->assertUnprocessable();
    }

    public function test_profile_update_cannot_change_role_or_password(): void
    {
        Sanctum::actingAs($this->karyawan);

        $this->patchJson('/api/me', ['name' => 'Budi', 'role' => 'admin', 'password' => 'hacked123'])
            ->assertOk();

        $this->assertFalse($this->karyawan->fresh()->hasRole('admin'));
        $this->assertTrue(Hash::check('rahasia123', $this->karyawan->fresh()->password));
    }

    public function test_password_change_requires_the_current_password(): void
    {
        Sanctum::actingAs($this->karyawan);

        $this->putJson('/api/me/password', [
            'current_password' => 'bukan-ini',
            'password' => 'baru-sekali',
            'password_confirmation' => 'baru-sekali',
        ])->assertUnprocessable()->assertJsonValidationErrors('current_password');
    }

    public function test_password_change_succeeds_and_signs_out_other_devices(): void
    {
        $current = $this->karyawan->createToken('mobile')->plainTextToken;
        $this->karyawan->createToken('laptop');
        $this->assertSame(2, $this->karyawan->tokens()->count());

        $this->withHeader('Authorization', 'Bearer ' . $current)
            ->putJson('/api/me/password', [
                'current_password' => 'rahasia123',
                'password' => 'baru-sekali',
                'password_confirmation' => 'baru-sekali',
            ])
            ->assertOk();

        $this->assertTrue(Hash::check('baru-sekali', $this->karyawan->fresh()->password));
        $this->assertSame(1, $this->karyawan->tokens()->count());
    }

    public function test_password_change_needs_confirmation(): void
    {
        Sanctum::actingAs($this->karyawan);

        $this->putJson('/api/me/password', [
            'current_password' => 'rahasia123',
            'password' => 'baru-sekali',
            'password_confirmation' => 'beda-sekali',
        ])->assertUnprocessable()->assertJsonValidationErrors('password');
    }

    public function test_login_is_throttled_after_five_failed_attempts(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/login', ['email' => 'budi@example.com', 'password' => 'salah-sekali'])
                ->assertUnprocessable();
        }

        // Percobaan keenam ditolak sementara, bahkan dengan kata sandi benar.
        $this->postJson('/api/login', ['email' => 'budi@example.com', 'password' => 'rahasia123'])
            ->assertTooManyRequests()
            ->assertHeader('Retry-After');

        // Akun lain dari IP yang sama tidak ikut terkunci.
        User::factory()->create([
            'email' => 'siti@example.com',
            'password' => Hash::make('rahasia456'),
        ])->assignRole('karyawan');

        $this->postJson('/api/login', ['email' => 'siti@example.com', 'password' => 'rahasia456'])
            ->assertOk();
    }

    public function test_successful_login_clears_failed_attempts(): void
    {
        for ($i = 0; $i < 4; $i++) {
            $this->postJson('/api/login', ['email' => 'budi@example.com', 'password' => 'salah-sekali'])
                ->assertUnprocessable();
        }

        $this->postJson('/api/login', ['email' => 'budi@example.com', 'password' => 'rahasia123'])
            ->assertOk();

        for ($i = 0; $i < 4; $i++) {
            $this->postJson('/api/login', ['email' => 'budi@example.com', 'password' => 'salah-sekali'])
                ->assertUnprocessable();
        }

        $this->postJson('/api/login', ['email' => 'budi@example.com', 'password' => 'rahasia123'])
            ->assertOk();
    }

    public function test_user_can_update_own_nip_no_hp_and_foto(): void
    {
        Storage::fake('media');
        Sanctum::actingAs($this->karyawan);

        // Pengguna belum punya profil karyawan; profil dibuat otomatis.
        $this->post('/api/me', [
            '_method' => 'PATCH',
            'nip' => '198001012000011001',
            'no_hp' => '081234567890',
            'foto' => UploadedFile::fake()->image('foto.jpg', 400, 400),
        ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('user.karyawan.nip', '198001012000011001')
            ->assertJsonPath('user.karyawan.no_hp', '081234567890');

        $karyawan = Karyawan::where('user_id', $this->karyawan->id)->first();
        $this->assertNotNull($karyawan);
        $this->assertSame('Budi', $karyawan->nama);
        $this->assertTrue($karyawan->getMedia('foto')->isNotEmpty());
    }

    public function test_profile_update_cannot_change_jabatan(): void
    {
        Karyawan::create([
            'user_id' => $this->karyawan->id,
            'nama' => 'Budi',
            'jabatan' => 'Staf',
        ]);
        Sanctum::actingAs($this->karyawan);

        $this->patchJson('/api/me', [
            'nip' => '198001012000011001',
            'jabatan' => 'Kepala UPTD',
            'nama' => 'Nama Lain',
        ])->assertOk();

        $karyawan = Karyawan::where('user_id', $this->karyawan->id)->first();
        $this->assertSame('198001012000011001', $karyawan->nip);
        $this->assertSame('Staf', $karyawan->jabatan);
        $this->assertSame('Budi', $karyawan->nama);
    }

    public function test_profile_foto_rejects_svg_uploads(): void
    {
        Storage::fake('media');
        Sanctum::actingAs($this->karyawan);

        $svg = UploadedFile::fake()->createWithContent(
            'logo.svg',
            '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(document.cookie)</script></svg>'
        );

        $this->post('/api/me', [
            '_method' => 'PATCH',
            'foto' => $svg,
        ], ['Accept' => 'application/json'])->assertUnprocessable();

        $this->assertDatabaseMissing('karyawans', ['user_id' => $this->karyawan->id]);
    }
}
