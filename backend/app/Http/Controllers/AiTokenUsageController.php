<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AiTokenUsageController extends Controller
{
    /**
     * Ringkasan pemakaian token AI (dari tabel ai_token_usages, diisi cron sync_ai_usage.py).
     */
    public function index(Request $request): JsonResponse
    {
        $days = (int) $request->get('days', 30);
        $days = max(1, min(365, $days));
        $since = now()->subDays($days - 1)->toDateString();

        $rows = DB::table('ai_token_usages')
            ->where('tanggal', '>=', $since)
            ->orderByDesc('tanggal')
            ->get(['tanggal', 'profile', 'model', 'api_calls', 'input_tokens', 'output_tokens', 'cache_read_tokens']);

        $keys = ['api_calls', 'input_tokens', 'output_tokens', 'cache_read_tokens'];
        $totals = array_fill_keys($keys, 0);
        $daily = [];
        $models = [];
        $profiles = [];

        foreach ($rows as $r) {
            $day = substr((string) $r->tanggal, 0, 10);
            foreach ([
                'daily' => &$daily,
                'models' => &$models,
                'profiles' => &$profiles,
            ] as $bucketName => &$bucket) {
                $key = $bucketName === 'daily' ? $day : ($bucketName === 'models' ? $r->model : $r->profile);
                $label = $bucketName;
                $bucket[$key] ??= [$label => $key] + array_fill_keys($keys, 0);
                foreach ($keys as $k) {
                    $bucket[$key][$k] += (int) $r->$k;
                }
            }
            unset($bucket);
            foreach ($keys as $k) {
                $totals[$k] += (int) $r->$k;
            }
        }

        $sort = function (array $list, string $field): array {
            usort($list, fn ($a, $b) => $b[$field] <=> $a[$field]);

            return $list;
        };

        ksort($daily);

        return response()->json([
            'data' => [
                'days' => $days,
                'since' => $since,
                'totals' => $totals,
                'daily' => array_values($daily),
                'models' => $sort(array_values($models), 'input_tokens'),
                'profiles' => $sort(array_values($profiles), 'input_tokens'),
                'updated_at' => DB::table('ai_token_usages')->max('updated_at'),
            ],
        ]);
    }
}
