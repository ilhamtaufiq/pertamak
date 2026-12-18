import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useAuthStore } from '../stores/authStore';

export interface JadwalPiketItem {
  id: number;
  hari: string;
  tanggal: string;
  shift?: string;
  karyawan_id: number;
  karyawan?: { id: number; nama?: string; jabatan?: string } | null;
}

interface JadwalPiketResponse {
  data: JadwalPiketItem[];
}

/** Jadwal piket read-only. Non-admin hanya menerima jadwalnya sendiri dari server. */
export function useJadwalPiket() {
  const { token } = useAuthStore();
  return useQuery({
    queryKey: ['jadwal-pikets'],
    queryFn: async () => {
      const res = await api.get<JadwalPiketResponse>('/jadwal-pikets');
      return res.data.data ?? [];
    },
    enabled: !!token,
  });
}

export const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'] as const;

/** Senin minggu berjalan (lokal perangkat), offsetWeeks untuk minggu lain. */
export function mondayOfWeek(offsetWeeks = 0, from = new Date()): Date {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const day = (d.getDay() + 6) % 7; // Senin = 0
  d.setDate(d.getDate() - day + offsetWeeks * 7);
  return d;
}

export function isoDate(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}
