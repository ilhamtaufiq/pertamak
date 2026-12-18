import { Calendar, Clock, MapPin, Pencil, Trash2, Image as ImageIcon, User } from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { Button, Card, CardContent, CardFooter } from './ui';
import { useAuth } from '../contexts/AuthContext';
import type { Kegiatan } from '../types/kegiatan';
import { formatRentangWaktu } from '../lib/tanggal';

interface KegiatanCardProps {
    kegiatan: Kegiatan;
    index: number;
    onClick: (kegiatan: Kegiatan) => void;
    onEdit: (kegiatan: Kegiatan) => void;
    onDelete: (id: number) => void;
    isDeleting?: boolean;
}

export function KegiatanCard({ kegiatan, onClick, onEdit, onDelete, isDeleting }: KegiatanCardProps) {
    const { user } = useAuth();
    const isAdmin = user?.roles?.some(r => r.name === 'admin');
    const heroImage = kegiatan.dokumentasi[0];

    return (
        <Card
            className="group overflow-hidden shadow-sm hover:shadow-[0_12px_32px_rgba(15,23,42,0.10)] transition-all duration-300 rounded-[18px] bg-card border border-border cursor-pointer"
            onClick={() => onClick(kegiatan)}
        >
            {/* Hero Section */}
            <div className="h-[140px] bg-sky-50 dark:bg-primary/10 relative overflow-hidden">
                {heroImage ? (
                    <img
                        src={heroImage.url}
                        alt={kegiatan.uraian_kegiatan}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                    />
                ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground/30 bg-muted/30">
                        <ImageIcon className="w-10 h-10 mb-1" />
                        <span className="text-[11px] font-semibold">Belum ada dokumentasi</span>
                    </div>
                )}

                {/* Photo count badge */}
                {kegiatan.dokumentasi.length > 1 && (
                    <div className="absolute bottom-3 right-3 px-2 py-1 rounded-full bg-slate-900/70 text-white text-[11px] font-bold flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5" />
                        +{kegiatan.dokumentasi.length - 1}
                    </div>
                )}
            </div>

            <CardContent className="p-4 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-2.5 py-1 text-xs font-bold text-sky-800 dark:bg-primary/15 dark:text-primary">
                        <Calendar className="w-3.5 h-3.5" />
                        {format(new Date(kegiatan.tanggal), 'dd MMM yyyy', { locale: id })}
                    </span>
                    {kegiatan.waktu_mulai && kegiatan.waktu_selesai && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                            <Clock className="w-3.5 h-3.5" />
                            {formatRentangWaktu(kegiatan.waktu_mulai, kegiatan.waktu_selesai)}
                        </span>
                    )}
                    {isAdmin && kegiatan.user_name && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                            <User className="w-3.5 h-3.5" />
                            {kegiatan.user_name}
                        </span>
                    )}
                </div>
                <h3 className="text-[15px] font-bold text-foreground leading-snug line-clamp-2 group-hover:text-primary-dark dark:group-hover:text-primary transition-colors">
                    {kegiatan.uraian_kegiatan}
                </h3>
                <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                    <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-primary" />
                    <span className="break-words">{kegiatan.lokasi}</span>
                </p>
            </CardContent>

            <div className="mx-4 border-t border-border/60" />

            <CardFooter className="p-3 gap-2">
                <Button
                    variant="ghost"
                    size="sm"
                    className="flex-1 min-h-11 font-bold text-xs text-muted-foreground hover:bg-muted"
                    onClick={(e) => { e.stopPropagation(); onEdit(kegiatan); }}
                >
                    <Pencil className="w-3.5 h-3.5 mr-2" />
                    Edit
                </Button>
                <Button
                    variant="ghost"
                    size="sm"
                    className="flex-1 min-h-11 font-bold text-xs text-destructive hover:bg-destructive/5"
                    onClick={(e) => { e.stopPropagation(); onDelete(kegiatan.id); }}
                    isDisabled={isDeleting}
                >
                    <Trash2 className="w-3.5 h-3.5 mr-2" />
                    Hapus
                </Button>
            </CardFooter>
        </Card>
    );
}
