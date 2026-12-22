import { useState } from 'react';
import {
    Home,
    Plus,
    ClipboardList,
    User,
    FolderOpen,
    Users,
    Calendar,
    MapPin,
    Shield,
    LayoutGrid,
    X,
    Activity,
} from 'lucide-react';
import type { PageType } from './AppSidebar';

interface BottomNavProps {
    onAddClick: () => void;
    onPageChange: (page: PageType) => void;
    activePage: string;
    isAdmin?: boolean;
}

const mainItems: { id: PageType; label: string; icon: typeof Home }[] = [
    { id: 'home', label: 'Beranda', icon: Home },
    { id: 'kegiatan', label: 'Jurnal', icon: ClipboardList },
    { id: 'media', label: 'Media', icon: FolderOpen },
    { id: 'profile', label: 'Profil', icon: User },
];

export function BottomNav({ onAddClick, onPageChange, activePage, isAdmin = false }: BottomNavProps) {
    const [moreOpen, setMoreOpen] = useState(false);

    const moreItems: { id: PageType; label: string; description: string; icon: typeof Home }[] = [
        { id: 'karyawan', label: 'Karyawan', description: 'Data pegawai', icon: Users },
        { id: 'piket', label: 'Jadwal Piket', description: 'Jadwal kerja malam', icon: Calendar },
        ...(isAdmin
            ? [
                  { id: 'map' as PageType, label: 'Peta Lokasi', description: 'Pantau tim lapangan', icon: MapPin },
                  { id: 'users' as PageType, label: 'Pengguna', description: 'Kelola akun', icon: Shield },
                  { id: 'ai-usage' as PageType, label: 'Token AI', description: 'Pemakaian model AI', icon: Activity },
              ]
            : []),
    ];

    const go = (page: PageType) => {
        setMoreOpen(false);
        onPageChange(page);
    };

    const moreActive = moreItems.some((item) => item.id === activePage);

    return (
        <>
            {moreOpen && (
                <div className="md:hidden fixed inset-0 z-[55]">
                    <button
                        type="button"
                        aria-label="Tutup menu lainnya"
                        className="absolute inset-0 bg-slate-900/50"
                        onClick={() => setMoreOpen(false)}
                    />
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Menu lainnya"
                        className="absolute inset-x-3 bottom-24 rounded-[20px] border border-border bg-card p-3 shadow-2xl"
                    >
                        <div className="flex items-center justify-between px-2 pb-2">
                            <p className="text-sm font-extrabold text-foreground">Menu lainnya</p>
                            <button
                                type="button"
                                aria-label="Tutup"
                                onClick={() => setMoreOpen(false)}
                                className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            {moreItems.map((item) => {
                                const Icon = item.icon;
                                const active = activePage === item.id;
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => go(item.id)}
                                        className={`flex min-h-14 items-center gap-3 rounded-2xl border p-3 text-left transition-colors ${
                                            active
                                                ? 'border-primary/30 bg-sky-50 text-primary-dark dark:bg-primary/15 dark:text-primary'
                                                : 'border-border bg-card text-foreground hover:bg-muted'
                                        }`}
                                    >
                                        <Icon className="w-5 h-5 shrink-0 text-primary" />
                                        <span className="min-w-0">
                                            <span className="block text-sm font-bold leading-tight">{item.label}</span>
                                            <span className="block text-[11px] text-muted-foreground leading-tight mt-0.5">
                                                {item.description}
                                            </span>
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}

            <nav
                aria-label="Navigasi utama"
                className="md:hidden fixed bottom-0 inset-x-0 z-50 border-t border-border bg-card/95 backdrop-blur-xl"
                style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
            >
                <div className="mx-auto flex max-w-lg items-stretch justify-between px-2 py-1.5">
                    {mainItems.slice(0, 2).map((item) => (
                        <NavButton
                            key={item.id}
                            label={item.label}
                            icon={item.icon}
                            active={activePage === item.id}
                            onClick={() => go(item.id)}
                        />
                    ))}

                    <div className="flex items-center px-1">
                        <button
                            type="button"
                            aria-label="Tambah kegiatan"
                            onClick={onAddClick}
                            className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-white shadow-lg shadow-primary/30 transition-transform active:scale-95"
                        >
                            <Plus className="w-6 h-6" strokeWidth={2.5} />
                        </button>
                    </div>

                    {mainItems.slice(2).map((item) => (
                        <NavButton
                            key={item.id}
                            label={item.label}
                            icon={item.icon}
                            active={activePage === item.id}
                            onClick={() => go(item.id)}
                        />
                    ))}

                    <NavButton
                        label="Lainnya"
                        icon={LayoutGrid}
                        active={moreActive || moreOpen}
                        onClick={() => setMoreOpen((open) => !open)}
                    />
                </div>
            </nav>
        </>
    );
}

function NavButton({
    label,
    icon: Icon,
    active,
    onClick,
}: {
    label: string;
    icon: typeof Home;
    active: boolean;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            aria-current={active ? 'page' : undefined}
            onClick={onClick}
            className={`flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 transition-colors ${
                active
                    ? 'bg-sky-50 text-primary-dark dark:bg-primary/15 dark:text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
        >
            <Icon className="w-5 h-5" />
            <span className="text-[11px] font-semibold leading-none">{label}</span>
        </button>
    );
}
