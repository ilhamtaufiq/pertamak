<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Akun awal dari seeder
    |--------------------------------------------------------------------------
    |
    | Kata sandi akun awal hanya dibaca dari environment. Bila env kata sandi
    | kosong, seeder hanya membuat role dan tidak membuat akun apa pun,
    | sehingga tidak ada akun berkredensial yang diketahui publik. Akun yang
    | sudah ada tidak pernah diubah kata sandinya oleh seeder.
    |
    */

    'admin_email' => env('PERTAMAK_SEED_ADMIN_EMAIL', 'admin@pertamak.com'),
    'admin_password' => env('PERTAMAK_SEED_ADMIN_PASSWORD'),

    'karyawan_email' => env('PERTAMAK_SEED_KARYAWAN_EMAIL', 'karyawan@pertamak.com'),
    'karyawan_password' => env('PERTAMAK_SEED_KARYAWAN_PASSWORD'),
];
