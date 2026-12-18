import "../global.css";
import { Stack } from "expo-router";
import { QueryProvider } from "../providers/QueryProvider";
import { StatusBar } from "expo-status-bar";
import React from 'react';
import { periksaPembaruan } from "../services/updates";

export default function RootLayout() {
  React.useEffect(() => {
    // Cek OTA sekali per sesi, ditunda sebentar supaya tidak mengganggu
    // startup. Kegagalan diam saja, prompt hanya bila update terunduh.
    const timer = setTimeout(() => {
      periksaPembaruan(true).catch(() => undefined);
    }, 2000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <QueryProvider>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }}>
        {/* Auth Group: Initial Login/Signup flows */}
        <Stack.Screen name="(auth)" />
        
        {/* Root Transition: Redirects to tabs after login */}
        <Stack.Screen name="index" options={{ gestureEnabled: false }} />
        
        {/* Main Application: Featured-based Tab system */}
        <Stack.Screen name="(tabs)" options={{ gestureEnabled: false }} />
      </Stack>
    </QueryProvider>
  );
}
