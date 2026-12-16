<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     *
     * Akun admin awal hanya dibuat bila PERTAMAK_SEED_ADMIN_PASSWORD diset
     * di environment. Bila akunnya sudah ada, kata sandinya tidak diubah.
     */
    public function run(): void
    {
        $adminPassword = config('seed.admin_password');

        if (is_string($adminPassword) && $adminPassword !== '') {
            User::firstOrCreate(
                ['email' => config('seed.admin_email')],
                [
                    'name' => 'Administrator Pertamak',
                    'password' => Hash::make($adminPassword),
                ]
            );
        }

        $this->call(RoleSeeder::class);
    }
}
