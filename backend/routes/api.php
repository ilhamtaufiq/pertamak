<?php

use App\Http\Controllers\KegiatanController;
use App\Http\Controllers\KaryawanController;
use App\Http\Controllers\JadwalPiketController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\DashboardController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Media\MediaFileController;

Route::post('/login', [AuthController::class, 'login']);

// Private media. Authorised by the signed URL (see App\Support\MediaUrl), not a bearer token.
Route::get('/media/{media}/{variant}', [MediaFileController::class, 'show'])
    ->whereIn('variant', ['original', 'optimized', 'thumb'])
    ->middleware('signed:relative')
    ->name('media.file');

Route::middleware(['auth:sanctum', 'last_seen'])->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::patch('/me', [ProfileController::class, 'update']);
    Route::put('/me/password', [ProfileController::class, 'updatePassword']);
    Route::post('/logout', [AuthController::class, 'logout']);
    
    Route::get('/dashboard/stats', [DashboardController::class, 'stats']);
    Route::get('/ai-token-usage', [\App\Http\Controllers\AiTokenUsageController::class, 'index']);
    
    Route::get('kegiatans/export/docx', [KegiatanController::class, 'exportDocx']);
    Route::get('kegiatans/export/pdf', [KegiatanController::class, 'exportPdf']);
    Route::apiResource('kegiatans', KegiatanController::class);
    Route::get('karyawans', [KaryawanController::class, 'index']);
    Route::get('karyawans/{karyawan}', [KaryawanController::class, 'show']);
    Route::apiResource('jadwal-pikets', JadwalPiketController::class)->only(['index', 'show']);

    // Admin only
    Route::middleware('role:admin')->group(function () {
        Route::get('/users/online', [UserController::class, 'online']);
        Route::apiResource('users', UserController::class);
        Route::apiResource('karyawans', KaryawanController::class)->only(['store', 'update', 'destroy']);
        Route::apiResource('jadwal-pikets', JadwalPiketController::class)->only(['store', 'update', 'destroy']);
    });

    // Media Library Organizer
    Route::prefix('v1/media')->group(function () {
        Route::get('/', [\App\Http\Controllers\Api\V1\MediaController::class, 'index']);
        Route::get('/all-folders', [\App\Http\Controllers\Api\V1\MediaController::class, 'allFolders']);
        Route::post('/upload', [\App\Http\Controllers\Api\V1\MediaController::class, 'upload']);
        Route::post('/folders', [\App\Http\Controllers\Api\V1\MediaController::class, 'createFolder']);
        Route::patch('/{type}/{id}', [\App\Http\Controllers\Api\V1\MediaController::class, 'rename']);
        Route::delete('/{type}/{id}', [\App\Http\Controllers\Api\V1\MediaController::class, 'destroy']);
    });
});
