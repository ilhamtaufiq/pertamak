<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Laravel\Sanctum\PersonalAccessToken;

/**
 * Self-service profile for the signed-in user.
 *
 * Akun (name, email) dan data karyawan milik sendiri (nip, no_hp, foto)
 * dapat diubah di sini. Nama karyawan, jabatan, dan role tidak dapat
 * diubah lewat jalur ini; ketiganya tetap urusan admin.
 */
class ProfileController extends Controller
{
    public function update(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'email' => ['sometimes', 'required', 'string', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'nip' => 'sometimes|nullable|string|max:50',
            'no_hp' => 'sometimes|nullable|string|max:20',
            'foto' => 'sometimes|nullable|image|mimes:jpeg,jpg,png,gif,webp|max:51200',
        ]);

        $user->fill(array_intersect_key($validated, array_flip(['name', 'email'])))->save();

        $karyawanFields = array_intersect_key($validated, array_flip(['nip', 'no_hp']));

        if ($karyawanFields !== [] || $request->hasFile('foto')) {
            $karyawan = $user->karyawan()->firstOrCreate([], [
                'nama' => $user->name,
                'jabatan' => $user->hasRole('admin') ? 'Administrator' : 'Staf',
            ]);

            if ($karyawanFields !== []) {
                $karyawan->fill($karyawanFields)->save();
            }

            if ($request->hasFile('foto')) {
                $karyawan->clearMediaCollection('foto');
                $karyawan->addMediaFromRequest('foto')
                    ->toMediaCollection('foto');
            }
        }

        return response()->json([
            'message' => 'Profil berhasil diperbarui',
            'user' => $user->fresh()->load(['roles', 'karyawan.media']),
        ]);
    }

    public function updatePassword(Request $request): JsonResponse
    {
        $user = $request->user();

        $request->validate([
            'current_password' => 'required|string',
            'password' => 'required|string|min:8|confirmed',
        ]);

        if (! Hash::check($request->current_password, $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => ['Kata sandi saat ini tidak sesuai.'],
            ]);
        }

        $user->password = $request->password; // hashed by the model cast
        $user->save();

        // Sign out every other device; keep the session that made this change
        $current = $user->currentAccessToken();
        $others = $user->tokens();
        if ($current instanceof PersonalAccessToken) {
            $others->where('id', '!=', $current->id);
        }
        $others->delete();

        return response()->json([
            'message' => 'Kata sandi berhasil diubah',
        ]);
    }
}
