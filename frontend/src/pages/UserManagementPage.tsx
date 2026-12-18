import React, { useState, useMemo } from 'react';
import {
    Plus,
    Search,
    Edit2,
    Trash2,
    Mail,
    ShieldCheck,
    AlertCircle,
    Users,
    UserPlus,
    CheckCircle2
} from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

// UI Components
import { Button, Modal, ModalHeader, ModalBody, ModalFooter, Spinner, Avatar, Input, Select } from '../components/ui';

interface Karyawan {
    id: string;
    nama: string;
    jabatan: string;
    foto?: {
        thumb: string;
        url: string;
    } | null;
}

interface User {
    id: string;
    name: string;
    email: string;
    role: 'admin' | 'karyawan';
    roles?: Array<{ name: string }>;
    karyawan_id?: string;
    karyawan?: Karyawan;
    created_at: string;
}

interface UserFormData {
    id?: string;
    name: string;
    email: string;
    password?: string;
    role: 'admin' | 'karyawan';
    karyawan_id: string;
}

const UserManagementPage: React.FC = () => {
    const queryClient = useQueryClient();
    const [searchTerm, setSearchTerm] = useState('');
    const [roleFilter, setRoleFilter] = useState<string>('all');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<User | null>(null);

    // Form State
    const [formData, setFormData] = useState<UserFormData>({
        name: '',
        email: '',
        password: '',
        role: 'karyawan',
        karyawan_id: ''
    });

    // Queries
    const { data: userData, isLoading: isLoadingUsers } = useQuery<{ data: User[] }>({
        queryKey: ['users'],
        queryFn: async () => {
            return api.get<{ data: User[] }>('/users');
        }
    });

    const users = userData?.data || [];

    const { data: karyawanData } = useQuery<{ data: Karyawan[] }>({
        queryKey: ['karyawans'],
        queryFn: async () => {
            return api.get<{ data: Karyawan[] }>('/karyawans');
        }
    });

    const karyawans = karyawanData?.data || [];

    // Mutations
    const createUserMutation = useMutation({
        mutationFn: (newUser: UserFormData) => api.post('/users', newUser as unknown as Record<string, unknown>),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['users'] });
            handleCloseModal();
        }
    });

    const updateUserMutation = useMutation({
        mutationFn: (updatedUser: UserFormData) => api.put(`/users/${updatedUser.id}`, updatedUser as unknown as Record<string, unknown>),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['users'] });
            handleCloseModal();
        }
    });

    const deleteUserMutation = useMutation({
        mutationFn: (id: string) => api.delete(`/users/${id}`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['users'] });
        }
    });

    // Filtered Users
    const filteredUsers = useMemo(() => {
        return users.filter(user => {
            const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                user.email.toLowerCase().includes(searchTerm.toLowerCase());

            const userRole = user.roles?.[0]?.name || user.role;
            const matchesRole = roleFilter === 'all' || userRole === roleFilter;

            return matchesSearch && matchesRole;
        });
    }, [users, searchTerm, roleFilter]);

    // Handlers
    const handleOpenModal = (user: User | null = null) => {
        if (user) {
            setEditingUser(user);
            const userRole = (user.roles?.[0]?.name as 'admin' | 'karyawan') || user.role;
            setFormData({
                id: user.id,
                name: user.name,
                email: user.email,
                role: userRole,
                karyawan_id: user.karyawan_id || ''
            });
        } else {
            setEditingUser(null);
            setFormData({
                name: '',
                email: '',
                password: '',
                role: 'karyawan',
                karyawan_id: ''
            });
        }
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEditingUser(null);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingUser) {
            updateUserMutation.mutate(formData);
        } else {
            createUserMutation.mutate(formData);
        }
    };

    const handleDeleteUser = (id: string) => {
        if (window.confirm('Hapus pengguna ini?')) {
            deleteUserMutation.mutate(id);
        }
    };

    if (isLoadingUsers) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
                <Spinner size="lg" color="primary" />
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest animate-pulse">Memuat data pengguna…</p>
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
            {/* Premium Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-1">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <div className="w-8 h-1 bg-primary rounded-full" />
                        <span className="text-[11px] font-bold text-primary-dark dark:text-primary uppercase tracking-[0.14em]">Keamanan dan Akses</span>
                    </div>
                    <h2 className="text-[26px] font-extrabold text-foreground tracking-tight">Pengguna</h2>
                    <p className="text-muted-foreground text-sm font-medium">Kelola akun dan peran akses sistem.</p>
                </div>
                <Button
                    onClick={() => handleOpenModal()}
                    variant="primary"
                    className="min-h-12 px-5 gap-2 text-sm font-bold shadow-md shadow-primary/20"
                >
                    <Plus className="w-5 h-5" strokeWidth={3} />
                    Tambah Pengguna
                </Button>
            </div>

            {/* Glassmorphism Filters & Search */}
            <section className="animate-in fade-in slide-in-from-top-2 duration-500 delay-75">
                <div className="bg-card border border-border rounded-[20px] p-4 shadow-sm">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="md:col-span-2 relative">
                            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                                <Search className="w-4 h-4 text-primary opacity-50" />
                            </div>
                            <input
                                type="text"
                                placeholder="Cari pengguna…" aria-label="Cari pengguna"
                                className="w-full min-h-[46px] pl-11 pr-4 py-3 bg-card border border-border rounded-xl focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-sm placeholder:text-muted-foreground"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <div className="flex flex-col gap-1">
                            <Select
                                value={roleFilter}
                                onChange={(val) => setRoleFilter(val)}
                                options={[
                                    { value: 'all', label: 'Semua peran' },
                                    { value: 'admin', label: 'Administrator' },
                                    { value: 'karyawan', label: 'Karyawan' }
                                ]}
                                className="bg-card border border-border"
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* Tabel desktop */}
            <div className="hidden md:block overflow-hidden rounded-[20px] border border-border bg-card shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead>
                            <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                                <th className="px-4 py-3 font-bold">Pengguna</th>
                                <th className="px-4 py-3 font-bold">Email</th>
                                <th className="px-4 py-3 font-bold">Peran</th>
                                <th className="px-4 py-3 font-bold">Profil Karyawan</th>
                                <th className="px-4 py-3 font-bold text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredUsers.map((user) => {
                                const userRole = user.roles?.[0]?.name || user.role;
                                const isAdminUser = userRole === 'admin';
                                return (
                                    <tr key={user.id} className="border-b border-border/60 last:border-0 hover:bg-muted/40">
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-3">
                                                <Avatar src={user.karyawan?.foto?.thumb} alt={user.name} size="sm" fallback={<Users className="w-4 h-4 text-muted-foreground" />} />
                                                <span className="font-bold text-foreground break-words">{user.name}</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-muted-foreground break-all">{user.email}</td>
                                        <td className="px-4 py-3">
                                            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${isAdminUser ? 'bg-sky-100 text-sky-800 dark:bg-primary/15 dark:text-primary' : 'bg-muted text-muted-foreground'}`}>
                                                {isAdminUser ? 'Administrator' : 'Karyawan'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-muted-foreground">{user.karyawan ? user.karyawan.nama : 'Belum terhubung'}</td>
                                        <td className="px-4 py-3">
                                            <div className="flex justify-end gap-1">
                                                <button type="button" aria-label={`Edit ${user.name}`} onClick={() => handleOpenModal(user)} className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-muted-foreground hover:bg-sky-50 hover:text-primary-dark dark:hover:bg-primary/15">
                                                    <Edit2 className="w-4 h-4" />
                                                </button>
                                                <button type="button" aria-label={`Hapus ${user.name}`} onClick={() => handleDeleteUser(user.id)} className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                            {filteredUsers.length === 0 && (
                                <tr><td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">Tidak ada pengguna yang cocok dengan pencarian.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <p className="border-t border-border px-4 py-3 text-[13px] text-muted-foreground">
                    Menampilkan {filteredUsers.length} dari {users.length} akun
                    {' · '}{users.filter((u) => (u.roles?.[0]?.name || u.role) === 'admin').length} administrator
                </p>
            </div>

            {/* Kartu mobile */}
            <div className="grid grid-cols-1 gap-3 md:hidden">
                {filteredUsers.map((user) => {
                    const userRole = user.roles?.[0]?.name || user.role;
                    const isAdminUser = userRole === 'admin';
                    return (
                        <div key={user.id} className="rounded-[18px] border border-border bg-card p-4 shadow-sm">
                            <div className="flex items-start gap-3">
                                <Avatar src={user.karyawan?.foto?.thumb} alt={user.name} size="md" fallback={<Users className="w-5 h-5 text-muted-foreground" />} />
                                <div className="min-w-0 flex-1">
                                    <h3 className="font-bold text-foreground leading-snug break-words">{user.name}</h3>
                                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1 break-all">
                                        <Mail className="w-3.5 h-3.5 shrink-0" />{user.email}
                                    </p>
                                    <span className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${isAdminUser ? 'bg-sky-100 text-sky-800' : 'bg-muted text-muted-foreground'}`}>
                                        {isAdminUser ? 'Administrator' : 'Karyawan'}
                                    </span>
                                    <p className="text-xs text-muted-foreground mt-2">
                                        Profil karyawan: {user.karyawan ? user.karyawan.nama : 'belum terhubung'}
                                    </p>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <button type="button" aria-label={`Edit ${user.name}`} onClick={() => handleOpenModal(user)} className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-muted-foreground hover:bg-sky-50 hover:text-primary-dark">
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                    <button type="button" aria-label={`Hapus ${user.name}`} onClick={() => handleDeleteUser(user.id)} className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    );
                })}
                {filteredUsers.length === 0 && (
                    <p className="py-10 text-center text-sm text-muted-foreground">Tidak ada pengguna yang cocok dengan pencarian.</p>
                )}
            </div>

            {/* Modal User Form */}
            <Modal isOpen={isModalOpen} onClose={handleCloseModal} size="md">
                <ModalHeader onClose={handleCloseModal}>
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-inner">
                            {editingUser ? <Edit2 className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
                        </div>
                        <div>
                            <h2 className="text-xl font-black text-foreground tracking-tight">{editingUser ? 'Edit Pengguna' : 'Tambah Pengguna'}</h2>
                            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">Kontrol akses dan peran keamanan</p>
                        </div>
                    </div>
                </ModalHeader>
                <form onSubmit={handleSubmit}>
                    <ModalBody className="space-y-6">
                        <div className="space-y-4">
                            <Input
                                label="Nama lengkap"
                                placeholder="Nama pengguna"
                                required
                                className="bg-background/50"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            />
                            <Input
                                label="Email"
                                type="email"
                                placeholder="nama@pertamak.cianjur.space"
                                required
                                className="bg-background/50"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            />

                            <div className="relative">
                                <Input
                                    label={editingUser ? "Kata sandi baru (opsional)" : "Kata sandi awal"}
                                    type="password"
                                    placeholder="••••••••"
                                    required={!editingUser}
                                    className="bg-background/50"
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                />
                                {!editingUser && (
                                    <div className="absolute top-[34px] right-3">
                                        <ShieldCheck className="w-4 h-4 text-emerald-500" />
                                    </div>
                                )}
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-1">Peran akses</label>
                                <div className="grid grid-cols-1 min-[480px]:grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setFormData({ ...formData, role: 'karyawan' })}
                                        className={`flex flex-col items-center p-4 rounded-[1.5rem] border-2 transition-all active:scale-95 ${formData.role === 'karyawan' ? 'bg-primary/5 border-primary ring-4 ring-primary/10' : 'bg-background border-border hover:border-muted-foreground/30'}`}
                                    >
                                        <CheckCircle2 className={`w-5 h-5 mb-2 ${formData.role === 'karyawan' ? 'text-primary' : 'text-muted-foreground/30'}`} />
                                        <span className="font-black text-xs text-foreground uppercase tracking-tight">Karyawan</span>
                                        <span className="text-[9px] font-bold text-muted-foreground uppercase opacity-50 tracking-tighter">Akses reguler</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setFormData({ ...formData, role: 'admin' })}
                                        className={`flex flex-col items-center p-4 rounded-[1.5rem] border-2 transition-all active:scale-95 ${formData.role === 'admin' ? 'bg-amber-500/5 border-amber-400 ring-4 ring-amber-400/10' : 'bg-background border-border hover:border-muted-foreground/30'}`}
                                    >
                                        <AlertCircle className={`w-5 h-5 mb-2 ${formData.role === 'admin' ? 'text-amber-500' : 'text-muted-foreground/30'}`} />
                                        <span className="font-black text-xs text-foreground uppercase tracking-tight">Administrator</span>
                                        <span className="text-[9px] font-bold text-muted-foreground uppercase opacity-50 tracking-tighter">Akses penuh sistem</span>
                                    </button>
                                </div>
                            </div>

                            <div className="pt-5 border-t border-border/40">
                                <div className="space-y-2">
                                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                                        <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-1">Hubungkan ke profil karyawan</label>
                                        <span className="text-[9px] bg-muted text-muted-foreground font-black px-2 py-0.5 rounded-lg">OPSIONAL</span>
                                    </div>
                                    <Select
                                        value={formData.karyawan_id}
                                        onChange={(val) => setFormData({ ...formData, karyawan_id: val })}
                                        options={[
                                            { value: '', label: '- Belum terhubung -' },
                                            ...karyawans.map((k) => ({ value: String(k.id), label: `${k.nama.toUpperCase()} (${k.jabatan.toUpperCase()})` }))
                                        ]}
                                        className="bg-card border border-border"
                                    />
                                </div>
                            </div>
                        </div>
                    </ModalBody>
                    <ModalFooter className="bg-muted/30">
                        <Button variant="ghost" onClick={handleCloseModal} type="button" className="text-xs font-bold uppercase tracking-widest">
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            className="px-8 h-11 text-xs font-black uppercase tracking-[0.15em] shadow-lg shadow-primary/20"
                            isLoading={createUserMutation.isPending || updateUserMutation.isPending}
                        >
                            {editingUser ? 'Simpan Perubahan' : 'Buat Akun'}
                        </Button>
                    </ModalFooter>
                </form>
            </Modal>
        </div>
    );
};

export default UserManagementPage;
