import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Activity, Cpu, Database, Layers, RefreshCw, Server, TrendingUp } from 'lucide-react';
import { api } from '../lib/api';
import { Button, Card, CardContent, Spinner } from '../components/ui';

interface Bucket {
    label?: string;
    api_calls: number;
    input_tokens: number;
    output_tokens: number;
    cache_read_tokens: number;
}

interface UsageResponse {
    data: {
        days: number;
        since: string;
        totals: Omit<Bucket, 'label'>;
        daily: Array<Bucket & { daily: string }>;
        models: Array<Bucket & { models: string }>;
        profiles: Array<Bucket & { profiles: string }>;
        updated_at: string | null;
    };
}

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n ?? 0);

function compact(n: number): string {
    if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)} M`;
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)} jt`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(1)} rb`;
    return fmt(n);
}

const PERIODS = [
    { days: 7, label: '7 hari' },
    { days: 30, label: '30 hari' },
    { days: 90, label: '90 hari' },
];

export function AiTokenUsagePage() {
    const [days, setDays] = useState(30);
    const { data, isLoading, isError, refetch, isFetching } = useQuery({
        queryKey: ['ai-token-usage', days],
        queryFn: () => api.get<UsageResponse>('/ai-token-usage', { days }),
    });

    const d = data?.data;
    const maxInput = Math.max(1, ...(d?.daily ?? []).map((r) => r.input_tokens));

    if (isLoading) {
        return (
            <div className="flex min-h-[40vh] items-center justify-center">
                <Spinner size="lg" />
            </div>
        );
    }

    if (isError || !d) {
        return (
            <div className="space-y-3 py-10 text-center">
                <p className="text-sm font-semibold text-muted-foreground">Gagal memuat data pemakaian token.</p>
                <Button variant="secondary" onClick={() => refetch()}>
                    Coba lagi
                </Button>
            </div>
        );
    }

    const cards = [
        { label: 'Total Panggilan API', value: fmt(d.totals.api_calls), icon: Activity, color: 'text-sky-600 bg-sky-50' },
        { label: 'Token Masuk', value: compact(d.totals.input_tokens), sub: fmt(d.totals.input_tokens), icon: TrendingUp, color: 'text-emerald-600 bg-emerald-50' },
        { label: 'Token Keluar', value: compact(d.totals.output_tokens), sub: fmt(d.totals.output_tokens), icon: Layers, color: 'text-amber-600 bg-amber-50' },
        { label: 'Cache Dibaca', value: compact(d.totals.cache_read_tokens), sub: fmt(d.totals.cache_read_tokens), icon: Database, color: 'text-violet-600 bg-violet-50' },
    ];

    return (
        <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-xl font-bold text-foreground">Pemakaian Token AI</h2>
                    <p className="text-sm text-muted-foreground">
                        Ringkasan panggilan model AI dari log Hermes — sejak {d.since}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    {PERIODS.map((p) => (
                        <Button
                            key={p.days}
                            size="sm"
                            variant={days === p.days ? 'primary' : 'secondary'}
                            onClick={() => setDays(p.days)}
                        >
                            {p.label}
                        </Button>
                    ))}
                    <Button size="sm" variant="ghost" onClick={() => refetch()} isDisabled={isFetching}>
                        <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {cards.map((c) => (
                    <Card key={c.label}>
                        <CardContent className="flex items-start gap-3">
                            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${c.color}`}>
                                <c.icon className="h-5 w-5" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{c.label}</p>
                                <p className="truncate text-xl font-black tabular-nums text-foreground">{c.value}</p>
                                {c.sub && <p className="truncate text-[10px] text-muted-foreground">{c.sub}</p>}
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <Card>
                <CardContent>
                    <p className="mb-3 text-sm font-bold text-foreground">Pemakaian Harian (token masuk)</p>
                    {d.daily.length === 0 ? (
                        <p className="py-6 text-center text-sm text-muted-foreground">Belum ada data.</p>
                    ) : (
                        <div className="flex items-end gap-1 overflow-x-auto pb-2">
                            {d.daily.map((r) => (
                                <div key={r.daily} className="flex min-w-[18px] flex-1 flex-col items-center gap-1">
                                    <div
                                        className="w-full rounded-t bg-primary/70 transition-all hover:bg-primary"
                                        style={{ height: `${Math.max(2, (r.input_tokens / maxInput) * 140)}px` }}
                                        title={`${r.daily}: ${fmt(r.input_tokens)} token masuk, ${fmt(r.output_tokens)} keluar, ${fmt(r.api_calls)} panggilan`}
                                    />
                                    <span className="whitespace-nowrap text-[9px] text-muted-foreground">
                                        {r.daily.slice(5)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            <div className="grid gap-4 lg:grid-cols-2">
                <Card>
                    <CardContent>
                        <div className="mb-3 flex items-center gap-2">
                            <Cpu className="h-4 w-4 text-primary" />
                            <p className="text-sm font-bold text-foreground">Per Model</p>
                        </div>
                        <div className="space-y-2">
                            {d.models.length === 0 && <p className="text-sm text-muted-foreground">Belum ada data.</p>}
                            {d.models.map((r) => (
                                <div key={r.models} className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-2">
                                    <div className="min-w-0">
                                        <p className="truncate text-xs font-bold text-foreground">{r.models}</p>
                                        <p className="text-[10px] text-muted-foreground">
                                            {fmt(r.api_calls)} panggilan · masuk {compact(r.input_tokens)} · keluar {compact(r.output_tokens)}
                                        </p>
                                    </div>
                                    <p className="shrink-0 text-sm font-black tabular-nums text-foreground">{compact(r.input_tokens + r.output_tokens)}</p>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent>
                        <div className="mb-3 flex items-center gap-2">
                            <Server className="h-4 w-4 text-primary" />
                            <p className="text-sm font-bold text-foreground">Per Profil Agen</p>
                        </div>
                        <div className="space-y-2">
                            {d.profiles.length === 0 && <p className="text-sm text-muted-foreground">Belum ada data.</p>}
                            {d.profiles.map((r) => (
                                <div key={r.profiles} className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-2">
                                    <div className="min-w-0">
                                        <p className="truncate text-xs font-bold text-foreground">{r.profiles}</p>
                                        <p className="text-[10px] text-muted-foreground">
                                            {fmt(r.api_calls)} panggilan · masuk {compact(r.input_tokens)} · keluar {compact(r.output_tokens)}
                                        </p>
                                    </div>
                                    <p className="shrink-0 text-sm font-black tabular-nums text-foreground">{compact(r.input_tokens + r.output_tokens)}</p>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            </div>

            <p className="text-[11px] text-muted-foreground">
                Terakhir sinkron: {d.updated_at ? new Date(d.updated_at).toLocaleString('id-ID') : '—'}
            </p>
        </section>
    );
}
