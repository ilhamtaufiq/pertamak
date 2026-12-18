import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { api } from '../lib/api';
import { Avatar, Spinner, Button } from '../components/ui';
import type { User } from '../types/user';
import { ArrowLeft, User as UserIcon, MapPin } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { id } from 'date-fns/locale';

// Fix Leaflet marker icon issue
// @ts-expect-error leaflet default icon path patch
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

function toCoord(value: unknown): number | null {
    if (value === null || value === undefined || value === '') return null;
    const n = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(n) ? n : null;
}

function formatCoord(value: unknown, digits = 6): string {
    const n = toCoord(value);
    return n === null ? '—' : n.toFixed(digits);
}

function MapRecenter({ center }: { center: [number, number] }) {
    const map = useMap();
    // Only recenter once when the map mounts / center first becomes available
    useEffect(() => {
        map.setView(center);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: avoid fighting user pan/zoom
    }, [map, center[0], center[1]]);
    return null;
}

export function OnlineUsersMapPage({ onBack }: { onBack: () => void }) {
    const { data: onlineUsersData, isLoading, isError, error } = useQuery({
        queryKey: ['online-users'],
        queryFn: () => api.get<{ data: User[] }>('/users/online'),
        refetchInterval: 30000,
    });

    const onlineUsers = onlineUsersData?.data || [];
    const usersWithLocation = onlineUsers
        .map((u) => {
            const lat = toCoord(u.latitude);
            const lng = toCoord(u.longitude);
            if (lat === null || lng === null) return null;
            return { ...u, lat, lng };
        })
        .filter((u): u is User & { lat: number; lng: number } => u !== null);

    // Default center to Cianjur (or first user)
    const defaultCenter: [number, number] = usersWithLocation.length > 0
        ? [usersWithLocation[0].lat, usersWithLocation[0].lng]
        : [-6.8173, 107.1424];

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
                <Spinner size="lg" color="primary" />
                <p className="text-muted-foreground animate-pulse font-bold text-sm uppercase tracking-widest">Memuat Peta...</p>
            </div>
        );
    }

    if (isError) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3 px-4 text-center">
                <MapPin className="w-10 h-10 text-destructive/60" />
                <p className="text-sm font-bold text-foreground">Gagal memuat peta</p>
                <p className="text-xs text-muted-foreground max-w-sm">
                    {(error as Error)?.message || 'Periksa koneksi atau pastikan Anda login sebagai admin.'}
                </p>
                <Button variant="secondary" size="sm" onClick={onBack} className="mt-2 rounded-xl">
                    Kembali
                </Button>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-[calc(100vh-140px)] md:h-[calc(100vh-11rem)] animate-in fade-in slide-in-from-bottom-2 duration-500">
            {/* Premium Header */}
            <div className="flex items-center justify-between mb-6 px-1">
                <div className="flex items-center gap-4">
                    <Button
                        variant="ghost"
                        isIconOnly
                        onClick={onBack}
                        className="md:hidden bg-card shadow-sm border border-border/40 rounded-2xl hover:scale-105 active:scale-95 transition-all"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </Button>
                    <div>
                        <div className="flex items-center gap-2 mb-0.5">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                            <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-[0.14em]">Petugas Online</span>
                        </div>
                        <h2 className="text-[26px] font-extrabold text-foreground tracking-tight">Peta Lokasi</h2>
                    </div>
                </div>

                <div className="hidden sm:flex flex-col items-end">
                    <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wide">Total Online</span>
                    <span className="text-lg font-black text-primary tabular-nums leading-none">{onlineUsers.length}</span>
                </div>
            </div>

            <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-[1.4fr_0.9fr] min-h-0">
            <div className="relative rounded-[20px] overflow-hidden border border-border shadow-sm min-h-[380px]">
                <MapContainer
                    center={defaultCenter}
                    zoom={13}
                    style={{ height: '100%', width: '100%', zIndex: 1 }}
                    zoomControl={true}
                >
                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    {usersWithLocation.length > 0 && <MapRecenter center={defaultCenter} />}

                    {usersWithLocation.map((user) => (
                        <Marker
                            key={user.id}
                            position={[user.lat, user.lng]}
                        >
                            <Popup className="premium-popup">
                                <div className="p-0 min-w-[180px] bg-card overflow-hidden rounded-xl">
                                    <div className="p-3 bg-gradient-to-br from-primary/10 to-transparent flex items-center gap-3 border-b border-border/20">
                                        <Avatar
                                            src={user.karyawan?.foto?.thumb}
                                            alt={user.name}
                                            size="sm"
                                            className="ring-2 ring-primary/20"
                                            fallback={<UserIcon className="w-3 h-3 text-primary/40" />}
                                        />
                                        <div className="min-w-0">
                                            <p className="text-xs font-black text-foreground truncate">{user.name}</p>
                                            <p className="text-[9px] font-bold text-muted-foreground uppercase opacity-70 truncate lowercase first-letter:uppercase">
                                                {user.karyawan?.jabatan || 'Petugas'}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="p-3 space-y-2">
                                        <div className="flex items-center gap-2 text-[10px] font-bold text-emerald-600">
                                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                            <span>Aktif {user.last_seen ? formatDistanceToNow(new Date(user.last_seen), { addSuffix: true, locale: id }) : 'baru saja'}</span>
                                        </div>
                                        <div className="flex items-center gap-1.5 text-[9px] text-muted-foreground font-medium bg-muted/50 px-2 py-1 rounded-lg">
                                            <MapPin className="w-2.5 h-2.5" />
                                            <span className="truncate">
                                                {formatCoord(user.lat)}, {formatCoord(user.lng)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </Popup>
                        </Marker>
                    ))}
                </MapContainer>

                {/* Glassmorphism Status Overlay */}
                <div className="absolute top-4 left-4 z-[1000] max-w-[280px]">
                    <div className="bg-card/95 backdrop-blur border border-border p-4 rounded-2xl shadow-lg flex items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0 shadow-inner">
                                <MapPin className="w-6 h-6 text-primary" />
                            </div>
                            <div className="min-w-0">
                                <h3 className="text-sm font-bold text-foreground tracking-tight">
                                    {usersWithLocation.length} Petugas Terdeteksi
                                </h3>
                                <p className="text-[11px] text-muted-foreground font-medium leading-none mt-1">
                                    {onlineUsers.length - usersWithLocation.length} petugas lainnya belum memperbarui GPS
                                </p>
                            </div>
                        </div>

                        <div className="flex -space-x-2 overflow-hidden px-2">
                            {usersWithLocation.slice(0, 4).map((user) => (
                                <Avatar
                                    key={user.id}
                                    src={user.karyawan?.foto?.thumb}
                                    className="w-7 h-7 ring-2 ring-card bg-muted"
                                    size="sm"
                                    fallback={<UserIcon className="w-3 h-3" />}
                                />
                            ))}
                            {usersWithLocation.length > 4 && (
                                <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center ring-2 ring-card z-10">
                                    <span className="text-[9px] font-black text-white">+{usersWithLocation.length - 4}</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <aside className="rounded-[20px] border border-border bg-card p-5 shadow-sm overflow-y-auto">
                <h3 className="text-base font-bold text-foreground">Daftar petugas online</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                    {usersWithLocation.length} terdeteksi GPS dari {onlineUsers.length} petugas online.
                </p>
                {onlineUsers.length === 0 ? (
                    <p className="py-8 text-sm text-muted-foreground">Tidak ada petugas online saat ini.</p>
                ) : (
                    <ul className="mt-4 space-y-2">
                        {onlineUsers.map((user) => {
                            const hasLocation = usersWithLocation.some((u) => u.id === user.id);
                            return (
                                <li key={user.id} className={`flex min-h-14 items-center gap-3 rounded-2xl border border-border/60 p-3 ${hasLocation ? '' : 'opacity-60'}`}>
                                    <Avatar
                                        src={user.karyawan?.foto?.thumb}
                                        alt={user.name}
                                        size="sm"
                                        className="border border-border"
                                        fallback={<UserIcon className="w-4 h-4 text-muted-foreground" />}
                                    />
                                    <span className="min-w-0">
                                        <span className="block text-sm font-bold text-foreground leading-snug break-words">{user.name}</span>
                                        <span className="block text-xs text-muted-foreground mt-0.5">
                                            {hasLocation ? 'GPS terdeteksi' : 'Belum memperbarui GPS'}
                                            {user.karyawan?.jabatan ? ` · ${user.karyawan.jabatan}` : ''}
                                            {user.last_seen ? ` · aktif ${formatDistanceToNow(new Date(user.last_seen), { addSuffix: true, locale: id })}` : ''}
                                        </span>
                                    </span>
                                    <span className={`ml-auto h-2.5 w-2.5 shrink-0 rounded-full ${hasLocation ? 'bg-emerald-500' : 'bg-slate-300'}`} aria-hidden="true" />
                                </li>
                            );
                        })}
                    </ul>
                )}
            </aside>
            </div>

            <style dangerouslySetInnerHTML={{
                __html: `
                .premium-popup .leaflet-popup-content-wrapper {
                    padding: 0;
                    overflow: hidden;
                    border-radius: 1rem;
                    background: transparent;
                    box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
                }
                .premium-popup .leaflet-popup-content {
                    margin: 0;
                    width: auto !important;
                }
                .premium-popup .leaflet-popup-tip-container {
                    display: none;
                }
            `}} />
        </div>
    );
}

