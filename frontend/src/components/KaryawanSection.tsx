import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { User, Plus, Pencil, Trash2, Search } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Button, Modal, ModalHeader, ModalBody, ModalFooter, Input, Avatar, Spinner } from './ui';
import { api } from '../lib/api';
import type { Karyawan, KaryawanFormData } from '../types/karyawan';
import { maskIdentifier } from '../lib/mask';

interface KaryawanResponse {
    data: Karyawan[];
}

interface ApiResponse<T> {
    message: string;
    data: T;
}

export function KaryawanSection() {
    const queryClient = useQueryClient();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingKaryawan, setEditingKaryawan] = useState<Karyawan | null>(null);
    const [searchQuery, setSearchQuery] = useState('');

    const { data, isLoading } = useQuery({
        queryKey: ['karyawans'],
        queryFn: () => api.get<KaryawanResponse>('/karyawans'),
    });

    const deleteMutation = useMutation({
        mutationFn: (id: number) => api.delete<ApiResponse<null>>(`/karyawans/${id}`),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['karyawans'] }),
    });

    const handleEdit = (karyawan: Karyawan) => {
        setEditingKaryawan(karyawan);
        setIsModalOpen(true);
    };

    const handleAdd = () => {
        setEditingKaryawan(null);
        setIsModalOpen(true);
    };

    const handleDelete = (id: number) => {
        if (confirm('Hapus karyawan ini?')) {
            deleteMutation.mutate(id);
        }
    };

    const handleClose = () => {
        setIsModalOpen(false);
        setEditingKaryawan(null);
    };

    const filteredData = data?.data.filter(k =>
        k.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
        k.jabatan.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (k.nip && k.nip.includes(searchQuery))
    ) || [];

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center py-12 gap-4">
                <Spinner size="lg" color="primary" />
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest animate-pulse">Memuat data karyawan…</p>
            </div>
        );
    }

    return (
        <section className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
            {/* Premium Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-1">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <div className="w-8 h-1 bg-primary rounded-full" />
                        <span className="text-[11px] font-bold text-primary-dark dark:text-primary uppercase tracking-[0.14em]">Data Pegawai</span>
                    </div>
                    <h2 className="text-[26px] font-extrabold text-foreground tracking-tight">Karyawan</h2>
                    <p className="text-muted-foreground text-sm font-medium">Data pegawai UPTD. NIP dan kontak disamarkan di daftar; nilai penuh hanya di form edit.</p>
                </div>
                <Button
                    variant="primary"
                    size="sm"
                    className="min-h-12 px-5 gap-2 text-sm font-bold shadow-md shadow-primary/20"
                    onClick={handleAdd}
                >
                    <Plus className="w-4 h-4" strokeWidth={3} />
                    Tambah Karyawan
                </Button>
            </div>

            {/* Glassmorphism Search Bar */}
            <div className="bg-card border border-border rounded-[20px] p-3 shadow-sm">
                <div className="relative">
                    <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                        <Search className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <input
                        type="text"
                        placeholder="Cari nama atau jabatan…" aria-label="Cari nama atau jabatan"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full min-h-[46px] bg-card border border-border rounded-xl py-3 pl-11 pr-4 text-sm placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                    />
                </div>
            </div>

            {/* Tabel desktop */}
            <div className="hidden md:block overflow-hidden rounded-[20px] border border-border bg-card shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead>
                            <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                                <th className="px-4 py-3 font-bold">Nama</th>
                                <th className="px-4 py-3 font-bold">NIP</th>
                                <th className="px-4 py-3 font-bold">Jabatan</th>
                                <th className="px-4 py-3 font-bold">Kontak</th>
                                <th className="px-4 py-3 font-bold text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredData.map((karyawan) => (
                                <tr key={karyawan.id} className="border-b border-border/60 last:border-0 hover:bg-muted/40">
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-3">
                                            <Avatar src={karyawan.foto?.thumb} alt={karyawan.nama} size="sm" fallback={<User className="w-4 h-4 text-muted-foreground" />} />
                                            <span className="font-bold text-foreground break-words">{karyawan.nama}</span>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 font-mono text-[13px] text-muted-foreground">{maskIdentifier(karyawan.nip)}</td>
                                    <td className="px-4 py-3 text-muted-foreground">{karyawan.jabatan}</td>
                                    <td className="px-4 py-3 font-mono text-[13px] text-muted-foreground">{maskIdentifier(karyawan.no_hp)}</td>
                                    <td className="px-4 py-3">
                                        <div className="flex justify-end gap-1">
                                            <button type="button" aria-label={`Edit ${karyawan.nama}`} onClick={() => handleEdit(karyawan)} className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-muted-foreground hover:bg-sky-50 hover:text-primary-dark dark:hover:bg-primary/15">
                                                <Pencil className="w-4 h-4" />
                                            </button>
                                            <button type="button" aria-label={`Hapus ${karyawan.nama}`} onClick={() => handleDelete(karyawan.id)} className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {filteredData.length === 0 && (
                                <tr><td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">Tidak ada karyawan yang cocok dengan pencarian.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <p className="border-t border-border px-4 py-3 text-[13px] text-muted-foreground">Menampilkan {filteredData.length} karyawan</p>
            </div>

            {/* Kartu mobile */}
            <div className="grid grid-cols-1 gap-3 md:hidden">
                {filteredData.map((karyawan) => (
                    <div key={karyawan.id} className="rounded-[18px] border border-border bg-card p-4 shadow-sm">
                        <div className="flex items-start gap-3">
                            <Avatar src={karyawan.foto?.thumb} alt={karyawan.nama} size="md" fallback={<User className="w-5 h-5 text-muted-foreground" />} />
                            <div className="min-w-0 flex-1">
                                <h3 className="font-bold text-foreground leading-snug break-words">{karyawan.nama}</h3>
                                <p className="text-xs text-muted-foreground mt-0.5">{karyawan.jabatan}</p>
                                <p className="font-mono text-[13px] text-muted-foreground mt-2">NIP {maskIdentifier(karyawan.nip)}</p>
                                <p className="font-mono text-[13px] text-muted-foreground">Kontak {maskIdentifier(karyawan.no_hp)}</p>
                            </div>
                            <div className="flex flex-col gap-1">
                                <button type="button" aria-label={`Edit ${karyawan.nama}`} onClick={() => handleEdit(karyawan)} className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-muted-foreground hover:bg-sky-50 hover:text-primary-dark">
                                    <Pencil className="w-4 h-4" />
                                </button>
                                <button type="button" aria-label={`Hapus ${karyawan.nama}`} onClick={() => handleDelete(karyawan.id)} className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
                {filteredData.length === 0 && (
                    <p className="py-10 text-center text-sm text-muted-foreground">Tidak ada karyawan yang cocok dengan pencarian.</p>
                )}
            </div>

            {/* Form Modal */}
            <KaryawanFormModal
                isOpen={isModalOpen}
                onClose={handleClose}
                karyawan={editingKaryawan}
            />
        </section>
    );
}


// Form Modal
interface KaryawanFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    karyawan: Karyawan | null;
}

function KaryawanFormModal({ isOpen, onClose, karyawan }: KaryawanFormModalProps) {
    const queryClient = useQueryClient();
    const isEditing = !!karyawan;

    const [formData, setFormData] = useState<KaryawanFormData>({
        nama: '',
        jabatan: '',
        nip: '',
        no_hp: '',
    });
    const [foto, setFoto] = useState<File | null>(null);
    const [deleteFoto, setDeleteFoto] = useState(false);

    // Reset form when modal opens with different karyawan
    useEffect(() => {
        if (isOpen) {
            setFormData({
                nama: karyawan?.nama || '',
                jabatan: karyawan?.jabatan || '',
                nip: karyawan?.nip || '',
                no_hp: karyawan?.no_hp || '',
            });
            setFoto(null);
            setDeleteFoto(false);
        }
    }, [isOpen, karyawan]);

    const createMutation = useMutation({
        mutationFn: (data: FormData) => api.post<ApiResponse<Karyawan>>('/karyawans', data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['karyawans'] });
            onClose();
        },
    });

    const updateMutation = useMutation({
        mutationFn: (data: FormData) => api.put<ApiResponse<Karyawan>>(`/karyawans/${karyawan?.id}`, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['karyawans'] });
            onClose();
        },
    });

    const mutation = isEditing ? updateMutation : createMutation;

    const handleSubmit = () => {
        const data = new FormData();
        data.append('nama', formData.nama);
        data.append('jabatan', formData.jabatan);
        if (formData.nip) data.append('nip', formData.nip);
        if (formData.no_hp) data.append('no_hp', formData.no_hp);
        if (foto) data.append('foto', foto);
        if (deleteFoto) data.append('delete_foto', '1');

        mutation.mutate(data);
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose}>
            <ModalHeader onClose={onClose}>
                {isEditing ? 'Edit Karyawan' : 'Tambah Karyawan'}
            </ModalHeader>
            <ModalBody>
                <Input
                    label="Nama"
                    required
                    value={formData.nama}
                    onChange={(e) => setFormData(prev => ({ ...prev, nama: e.target.value }))}
                />

                <Input
                    label="Jabatan"
                    required
                    placeholder="Contoh: Staff, Kepala Seksi"
                    value={formData.jabatan}
                    onChange={(e) => setFormData(prev => ({ ...prev, jabatan: e.target.value }))}
                />

                <div className="grid grid-cols-1 min-[480px]:grid-cols-2 gap-3">
                    <Input
                        label="NIP"
                        value={formData.nip || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, nip: e.target.value }))}
                    />
                    <Input
                        label="No HP"
                        value={formData.no_hp || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, no_hp: e.target.value }))}
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium mb-2">Foto</label>
                    {isEditing && karyawan?.foto && !deleteFoto && (
                        <div className="mb-2 flex items-center gap-2">
                            <Avatar src={karyawan.foto.thumb} size="md" />
                            <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setDeleteFoto(true)}
                            >
                                <Trash2 className="w-4 h-4 text-danger" />
                                Hapus foto
                            </Button>
                        </div>
                    )}
                    <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setFoto(e.target.files?.[0] || null)}
                        className="w-full px-4 py-3 rounded-2xl border border-border bg-muted/30 text-xs font-medium file:mr-4 file:py-1 file:px-3 file:rounded-xl file:border-0 file:bg-primary file:text-white file:text-[10px] file:font-black file:uppercase transition-all focus:ring-2 focus:ring-primary/20 cursor-pointer"
                    />
                    <p className="text-[10px] text-muted-foreground font-medium mt-2 ml-1">Format: JPG, PNG • Maks. 10MB</p>
                </div>

                {mutation.error && (
                    <div className="p-3 bg-danger/10 text-danger rounded-lg text-sm">
                        {mutation.error.message}
                    </div>
                )}
            </ModalBody>
            <ModalFooter>
                <Button variant="ghost" onClick={onClose}>
                    Batal
                </Button>
                <Button
                    variant="primary"
                    onClick={handleSubmit}
                    isLoading={mutation.isPending}
                >
                    {isEditing ? 'Simpan' : 'Tambah'}
                </Button>
            </ModalFooter>
        </Modal>
    );
}
