<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('ai_token_usages')) {
            return;
        }

        Schema::create('ai_token_usages', function (Blueprint $table) {
            $table->id();
            $table->date('tanggal');
            $table->string('profile', 64);
            $table->string('model', 128);
            $table->unsignedInteger('api_calls')->default(0);
            $table->unsignedBigInteger('input_tokens')->default(0);
            $table->unsignedBigInteger('output_tokens')->default(0);
            $table->unsignedBigInteger('cache_read_tokens')->default(0);
            $table->timestamp('updated_at')->nullable()->useCurrentOnUpdate();
            $table->unique(['tanggal', 'profile', 'model'], 'uniq_tanggal_profile_model');
            $table->index('tanggal');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ai_token_usages');
    }
};
