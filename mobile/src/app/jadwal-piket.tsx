import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from '../tw';
import { RefreshControl, StatusBar, StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import { ChevronLeft, ChevronRight, MoonStar, TriangleAlert } from 'lucide-react-native';
import { ScreenHeader } from '../components/profile/FormParts';
import { useJadwalPiket, HARI, mondayOfWeek, isoDate } from '../hooks/useJadwalPiket';
import { useAuthStore } from '../stores/authStore';
import { TYPOGRAPHY, COLORS as T, RADIUS, SPACING } from '../tokens';

export default function JadwalPiketScreen() {
  const { user } = useAuthStore();
  const [offset, setOffset] = useState(0);
  const { data, isLoading, isError, refetch, isRefetching } = useJadwalPiket();

  const days = useMemo(() => {
    const monday = mondayOfWeek(offset);
    return HARI.map((hari, i) => {
      const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      const iso = isoDate(date);
      const petugas = (data ?? []).filter((j) => String(j.tanggal).slice(0, 10) === iso);
      return { hari, date, iso, petugas };
    });
  }, [data, offset]);

  const emptyDays = days.filter((d) => d.petugas.length === 0);
  const rangeLabel = `${days[0].date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} – ${days[6].date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}`;
  const todayIso = isoDate(new Date());

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <Stack.Screen options={{ headerShown: false }} />
      <ScreenHeader title="Jadwal piket" />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={T.primary} />}
      >
        <View style={styles.weekNav}>
          <TouchableOpacity onPress={() => setOffset(offset - 1)} style={styles.navBtn} accessibilityRole="button" accessibilityLabel="Minggu sebelumnya">
            <ChevronLeft color={T.text} size={20} />
          </TouchableOpacity>
          <View style={styles.weekText}>
            <Text style={styles.weekTitle}>{offset === 0 ? 'Minggu ini' : rangeLabel}</Text>
            <Text style={styles.weekSub}>{rangeLabel} · shift malam</Text>
          </View>
          <TouchableOpacity onPress={() => setOffset(offset + 1)} style={styles.navBtn} accessibilityRole="button" accessibilityLabel="Minggu berikutnya">
            <ChevronRight color={T.text} size={20} />
          </TouchableOpacity>
        </View>

        {user?.role !== 'admin' && (
          <Text style={styles.scopeNote}>Menampilkan jadwal piket Anda sendiri. Pengaturan jadwal dilakukan admin dari dashboard web.</Text>
        )}

        {isLoading ? (
          <View style={styles.centerBox}><ActivityIndicator color={T.primary} /></View>
        ) : isError ? (
          <View style={styles.centerBox}>
            <Text style={styles.errorText}>Jadwal piket tidak bisa dimuat. Periksa koneksi, lalu tarik untuk memuat ulang.</Text>
          </View>
        ) : (
          <>
            {emptyDays.length > 0 && (
              <View style={styles.alert}>
                <TriangleAlert color={T.amber} size={20} />
                <Text style={styles.alertText}>
                  {emptyDays.length} hari belum ada petugas: {emptyDays.map((d) => d.hari).join(', ')}.
                </Text>
              </View>
            )}
            {days.map(({ hari, date, iso, petugas }) => (
              <View key={iso} style={[styles.dayCard, petugas.length === 0 && styles.dayEmpty, iso === todayIso && styles.dayToday]}>
                <View style={styles.dayHead}>
                  <Text style={styles.dayName}>{hari}</Text>
                  <Text style={styles.dayDate}>{date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long' })}</Text>
                  {iso === todayIso && <Text style={styles.todayChip}>Hari ini</Text>}
                </View>
                {petugas.length > 0 ? (
                  petugas.map((j) => (
                    <View key={j.id} style={styles.petugasRow}>
                      <MoonStar color={T.green} size={16} />
                      <Text style={styles.petugasName}>{j.karyawan?.nama ?? 'Petugas piket'}</Text>
                      {!!j.karyawan?.jabatan && <Text style={styles.petugasRole}>{j.karyawan.jabatan}</Text>}
                    </View>
                  ))
                ) : (
                  <Text style={styles.emptyText}>Belum ada petugas</Text>
                )}
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.darkBg },
  content: { paddingHorizontal: SPACING.xl, paddingTop: SPACING.md, paddingBottom: 48 },
  weekNav: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.lg },
  navBtn: {
    width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: T.darkBorder, backgroundColor: T.darkSurface,
  },
  weekText: { flex: 1, alignItems: 'center' },
  weekTitle: { color: T.text, ...TYPOGRAPHY.subheading },
  weekSub: { color: T.textSecondary, ...TYPOGRAPHY.caption, marginTop: 2 },
  scopeNote: { color: T.textSecondary, ...TYPOGRAPHY.caption, marginBottom: SPACING.lg },
  centerBox: { paddingVertical: 64, alignItems: 'center', paddingHorizontal: SPACING.lg },
  errorText: { color: T.rose, ...TYPOGRAPHY.body, textAlign: 'center' },
  alert: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.md, padding: SPACING.lg,
    borderRadius: RADIUS.lg, backgroundColor: T.amberSoft, borderWidth: 1, borderColor: '#FDE68A',
    marginBottom: SPACING.lg,
  },
  alertText: { flex: 1, color: '#92400E', ...TYPOGRAPHY.bodySecondary },
  dayCard: {
    backgroundColor: T.darkSurface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: T.darkBorder,
    padding: SPACING.lg, marginBottom: SPACING.md,
  },
  dayEmpty: { borderStyle: 'dashed', borderColor: '#F59E0B', backgroundColor: '#FFFBEB' },
  dayToday: { borderColor: T.primarySolid, borderWidth: 2 },
  dayHead: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.sm },
  dayName: { color: T.text, ...TYPOGRAPHY.subheading },
  dayDate: { color: T.textSecondary, ...TYPOGRAPHY.caption },
  todayChip: {
    color: T.primary, backgroundColor: T.skySoft, ...TYPOGRAPHY.badge,
    paddingHorizontal: SPACING.sm, paddingVertical: 2, borderRadius: RADIUS.sm, overflow: 'hidden',
  },
  petugasRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, minHeight: 32 },
  petugasName: { color: T.text, ...TYPOGRAPHY.bodySecondary },
  petugasRole: { color: T.textSecondary, ...TYPOGRAPHY.caption },
  emptyText: { color: T.amber, ...TYPOGRAPHY.bodySecondary },
});
