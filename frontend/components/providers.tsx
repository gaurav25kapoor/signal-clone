'use client';

import React, { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from '../store/useAuthStore';
import { useChatStore } from '../store/useChatStore';
import { socketService } from '../services/socket';
import ToastContainer from './toast-container';
import api from '../services/api';
import { UserSettings } from '../types';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export function Providers({ children }: { children: React.ReactNode }) {
  const { fetchMe, token, isAuthenticated } = useAuthStore();
  const [mounted, setMounted] = useState(false);

  const applyStoredTheme = React.useCallback(() => {
    const storedTheme = localStorage.getItem('theme');
    const legacyDarkMode = localStorage.getItem('darkMode');
    const useDarkMode = storedTheme === 'dark' ||
      (!storedTheme && legacyDarkMode === 'true') ||
      ((!storedTheme || storedTheme === 'system') &&
        legacyDarkMode === null &&
        window.matchMedia('(prefers-color-scheme: dark)').matches);

    document.documentElement.classList.toggle('dark', useDarkMode);
  }, []);

  const hydrateSettings = React.useCallback(async () => {
    try {
      const res = await api.get<UserSettings>('/settings');
      localStorage.setItem('theme', res.data.theme);
      localStorage.setItem('darkMode', String(res.data.theme === 'dark'));
      localStorage.setItem('readReceipts', String(res.data.read_receipts));
      localStorage.setItem('screenLock', String(res.data.screen_lock));
      localStorage.setItem('notificationSounds', String(res.data.notification_sounds));
      localStorage.setItem('desktopAlerts', String(res.data.desktop_notifications));
      applyStoredTheme();
    } catch {
      applyStoredTheme();
    }
  }, [applyStoredTheme]);

  useEffect(() => {
    setMounted(true);
    applyStoredTheme();

    fetchMe().then((user) => {
      if (user && token) {
        hydrateSettings();
        socketService.connect(token);
      }
    });

    return () => {
      socketService.disconnect();
    };
  }, [applyStoredTheme, fetchMe, hydrateSettings, token]);

  // Connect socket when authenticated state changes
  useEffect(() => {
    if (isAuthenticated && token) {
      socketService.connect(token);
    } else {
      socketService.disconnect();
    }
  }, [isAuthenticated, token]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      useChatStore.getState().purgeExpiredMessages();
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  if (!mounted) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-white text-black dark:bg-[#121212] dark:text-white">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-solid border-[#2c6bed] border-t-transparent"></div>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ToastContainer />
    </QueryClientProvider>
  );
}
