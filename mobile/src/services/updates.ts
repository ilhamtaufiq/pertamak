import { Alert, Platform } from 'react-native';
import * as Updates from 'expo-updates';

/**
 * Pemeriksaan pembaruan OTA (EAS Update).
 *
 * Jalur otomatis berjalan sekali per sesi saat aplikasi dibuka, hanya di
 * build nyata (bukan Expo Go/dev/web). Kegagalan jalur otomatis tidak
 * menampilkan alert, cukup dicatat di log. Jalur manual dari Profil selalu
 * memberi hasil yang jelas ke pengguna. Keduanya berbagi status sesi yang
 * sama supaya tidak ada prompt ganda.
 */

export type HasilCekUpdate =
  | 'siap' // pembaruan terunduh, menunggu muat ulang
  | 'terbaru' // tidak ada pembaruan baru
  | 'tidak-tersedia' // Expo Go/dev/web atau updates nonaktif
  | 'gagal';

let cekOtomatisSudahJalan = false;
let sedangMemeriksa = false;
let pembaruanSiapDimuat = false;
let promptSedangTampil = false;

export function updateTersediaDiPerangkat(): boolean {
  return Platform.OS !== 'web' && !__DEV__ && Updates.isEnabled;
}

function ringkasError(e: unknown): string {
  const pesan = e instanceof Error ? e.message : String(e ?? '');
  const rendah = pesan.toLowerCase();
  if (rendah.includes('network') || rendah.includes('fetch') || rendah.includes('timeout') || rendah.includes('internet')) {
    return 'Koneksi ke server pembaruan gagal. Periksa internet Anda lalu coba lagi.';
  }
  if (rendah.includes('not enabled') || rendah.includes('expo go') || rendah.includes('development')) {
    return 'Pembaruan OTA tidak tersedia di build ini. Gunakan APK resmi Pertamak Hub.';
  }
  return 'Server pembaruan tidak bisa dihubungi saat ini. Coba lagi beberapa saat lagi.';
}

function tampilkanPromptMuatUlang(): void {
  if (promptSedangTampil) return;
  promptSedangTampil = true;
  Alert.alert(
    'Pembaruan tersedia',
    'Versi terbaru Pertamak Hub sudah terunduh. Muat ulang sekarang untuk memakainya, atau nanti saat aplikasi dibuka lagi.',
    [
      {
        text: 'Nanti',
        style: 'cancel',
        onPress: () => {
          promptSedangTampil = false;
        },
      },
      {
        text: 'Muat ulang sekarang',
        onPress: () => {
          promptSedangTampil = false;
          Updates.reloadAsync().catch((e) => {
            console.warn('[updates] gagal muat ulang', e);
          });
        },
      },
    ],
    {
      cancelable: true,
      onDismiss: () => {
        promptSedangTampil = false;
      },
    },
  );
}

/**
 * Periksa dan unduh pembaruan. Bila `otomatis`, kegagalan diam saja dan
 * pemeriksaan hanya jalan sekali per sesi. Mengembalikan hasil ringkas
 * untuk dipakai jalur manual.
 */
export async function periksaPembaruan(otomatis: boolean): Promise<HasilCekUpdate> {
  if (!updateTersediaDiPerangkat()) {
    if (!otomatis) {
      Alert.alert(
        'Pembaruan tidak tersedia',
        'Pembaruan OTA hanya tersedia di APK resmi Pertamak Hub, bukan di Expo Go atau mode pengembangan.',
      );
    }
    return 'tidak-tersedia';
  }

  if (pembaruanSiapDimuat) {
    tampilkanPromptMuatUlang();
    return 'siap';
  }

  if (sedangMemeriksa) return 'terbaru';
  if (otomatis && cekOtomatisSudahJalan) return 'terbaru';
  if (otomatis) cekOtomatisSudahJalan = true;

  sedangMemeriksa = true;
  try {
    const hasil = await Updates.checkForUpdateAsync();
    if (!hasil.isAvailable) {
      if (!otomatis) {
        Alert.alert('Sudah versi terbaru', 'Tidak ada pembaruan baru untuk aplikasi ini saat ini.');
      }
      return 'terbaru';
    }
    await Updates.fetchUpdateAsync();
    pembaruanSiapDimuat = true;
    tampilkanPromptMuatUlang();
    return 'siap';
  } catch (e) {
    console.warn('[updates] pemeriksaan pembaruan gagal', e);
    if (!otomatis) {
      Alert.alert('Gagal memeriksa pembaruan', ringkasError(e));
    }
    return 'gagal';
  } finally {
    sedangMemeriksa = false;
  }
}

/** Info diagnostik update yang sedang berjalan, untuk ditampilkan di Profil. */
export function infoUpdateBerjalan() {
  return {
    channel: Updates.channel ?? 'tidak ada',
    runtimeVersion: Updates.runtimeVersion ?? 'tidak ada',
    status: !Updates.isEnabled
      ? 'OTA nonaktif'
      : Updates.isEmbeddedLaunch
        ? 'Bawaan APK'
        : 'OTA terpasang',
    updateIdPendek: Updates.updateId ? Updates.updateId.slice(0, 8) : 'tidak ada',
    tanggalUpdate: Updates.createdAt
      ? new Intl.DateTimeFormat('id-ID', {
          timeZone: 'Asia/Jakarta',
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(Updates.createdAt) + ' WIB'
      : 'tidak ada',
  };
}
