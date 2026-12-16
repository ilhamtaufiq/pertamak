<?php

namespace Database\Seeders;

use App\Models\Karyawan;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Role;

class RoleSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * Role selalu dibuat. Akun karyawan contoh hanya dibuat bila
     * PERTAMAK_SEED_KARYAWAN_PASSWORD diset di environment, dan akun atau
     * profil yang sudah ada tidak pernah ditimpa oleh seeder.
     */
    public function run(): void
    {
        // 1. Create Roles
        $adminRole = Role::firstOrCreate(['name' => 'admin', 'guard_name' => 'web']);
        $karyawanRole = Role::firstOrCreate(['name' => 'karyawan', 'guard_name' => 'web']);

        // 2. Assign Admin Role to Administrator (bila akunnya ada)
        $admin = User::where('email', config('seed.admin_email'))->first();
        if ($admin) {
            $admin->assignRole($adminRole);
        }

        // 3. Create Sample Karyawan User & Profile (hanya bila env diset)
        $karyawanPassword = config('seed.karyawan_password');

        if (! is_string($karyawanPassword) || $karyawanPassword === '') {
            return;
        }

        $userKaryawan = User::firstOrCreate(
            ['email' => config('seed.karyawan_email')],
            [
                'name' => 'Karyawan Pertamak',
                'password' => Hash::make($karyawanPassword),
            ]
        );
        $userKaryawan->assignRole($karyawanRole);

        Karyawan::firstOrCreate(
            ['user_id' => $userKaryawan->id],
            [
                'nama' => 'Karyawan Pertamak',
                'jabatan' => 'Staff Administrasi',
            ]
        );
    }
}
