<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class SeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeder_without_password_env_only_creates_roles(): void
    {
        config([
            'seed.admin_password' => null,
            'seed.karyawan_password' => null,
        ]);

        $this->seed(DatabaseSeeder::class);

        $this->assertTrue(Role::where('name', 'admin')->exists());
        $this->assertTrue(Role::where('name', 'karyawan')->exists());
        $this->assertDatabaseCount('users', 0);
    }

    public function test_seeder_with_password_env_creates_accounts_once(): void
    {
        config([
            'seed.admin_password' => 'kata-sandi-admin-awal',
            'seed.karyawan_password' => 'kata-sandi-karyawan-awal',
        ]);

        $this->seed(DatabaseSeeder::class);

        $admin = User::where('email', config('seed.admin_email'))->first();
        $this->assertNotNull($admin);
        $this->assertTrue($admin->hasRole('admin'));
        $this->assertTrue(Hash::check('kata-sandi-admin-awal', $admin->password));

        $karyawan = User::where('email', config('seed.karyawan_email'))->first();
        $this->assertNotNull($karyawan);
        $this->assertTrue($karyawan->hasRole('karyawan'));
        $this->assertNotNull($karyawan->karyawan);
    }

    public function test_seeder_never_resets_existing_account_passwords(): void
    {
        config([
            'seed.admin_password' => 'kata-sandi-pertama',
            'seed.karyawan_password' => null,
        ]);
        $this->seed(DatabaseSeeder::class);

        config(['seed.admin_password' => 'kata-sandi-kedua']);
        $this->seed(DatabaseSeeder::class);

        $admin = User::where('email', config('seed.admin_email'))->first();
        $this->assertTrue(Hash::check('kata-sandi-pertama', $admin->password));
        $this->assertFalse(Hash::check('kata-sandi-kedua', $admin->password));
        $this->assertDatabaseCount('users', 1);
    }
}
