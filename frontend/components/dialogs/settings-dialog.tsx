'use client';

import React, { useState, useEffect } from 'react';
import { User, Shield, Bell, Moon, Sun, Check, Link, Lock, CircleDot } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import api from '../../services/api';
import { UserSettings } from '../../types';

interface SettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

type TabType = 'profile' | 'privacy' | 'notifications' | 'appearance';

export default function SettingsDialog({ isOpen, onClose }: SettingsDialogProps) {
  const { user, setUser } = useAuthStore();
  const [activeTab, setActiveTab] = useState<TabType>('profile');
  
  // Profile edit states
  const [displayName, setDisplayName] = useState(user?.display_name || '');
  const [username, setUsername] = useState(user?.username || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Privacy settings states
  const [readReceipts, setReadReceipts] = useState(true);
  const [screenLock, setScreenLock] = useState(false);

  // Notification settings states
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [desktopAlerts, setDesktopAlerts] = useState(false);

  // Load persisted preferences, falling back to localStorage for offline continuity.
  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;

    const applySettings = (settings: UserSettings) => {
      setReadReceipts(settings.read_receipts);
      setScreenLock(settings.screen_lock);
      setSoundEnabled(settings.notification_sounds);
      setDesktopAlerts(settings.desktop_notifications);
      localStorage.setItem('theme', settings.theme);
      localStorage.setItem('darkMode', String(settings.theme === 'dark'));
      localStorage.setItem('readReceipts', String(settings.read_receipts));
      localStorage.setItem('screenLock', String(settings.screen_lock));
      localStorage.setItem('notificationSounds', String(settings.notification_sounds));
      localStorage.setItem('desktopAlerts', String(settings.desktop_notifications));
      document.documentElement.classList.toggle('dark', settings.theme === 'dark');
    };

    api.get<UserSettings>('/settings')
      .then((res) => applySettings(res.data))
      .catch(() => {
        setReadReceipts(localStorage.getItem('readReceipts') !== 'false');
        setScreenLock(localStorage.getItem('screenLock') === 'true');
        setSoundEnabled(localStorage.getItem('notificationSounds') !== 'false');
        setDesktopAlerts(localStorage.getItem('desktopAlerts') === 'true');
      });
  }, [isOpen]);

  useEffect(() => {
    if (user) {
      setDisplayName(user.display_name);
      setUsername(user.username || '');
      setAvatarUrl(user.avatar_url || '');
    }
  }, [user, isOpen]);

  if (!isOpen) return null;

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setError('Display name is required');
      return;
    }

    setIsLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await api.put('/auth/me', {
        display_name: displayName.trim(),
        username: username.trim() || null,
        avatar_url: avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(displayName)}`
      });
      setUser(res.data);
      setSuccess('Profile updated successfully!');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to update profile');
    } finally {
      setIsLoading(false);
    }
  };

  const persistSettings = async (payload: Partial<UserSettings>, message: string) => {
    const res = await api.put<UserSettings>('/settings', payload);
    localStorage.setItem('theme', res.data.theme);
    localStorage.setItem('darkMode', String(res.data.theme === 'dark'));
    localStorage.setItem('readReceipts', String(res.data.read_receipts));
    localStorage.setItem('screenLock', String(res.data.screen_lock));
    localStorage.setItem('notificationSounds', String(res.data.notification_sounds));
    localStorage.setItem('desktopAlerts', String(res.data.desktop_notifications));
    setSuccess(message);
    return res.data;
  };

  const handleToggleReadReceipts = async (val: boolean) => {
    setReadReceipts(val);
    localStorage.setItem('readReceipts', String(val));
    setError(null);
    try {
      await persistSettings({ read_receipts: val }, 'Privacy preference saved');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to save privacy preference');
    }
  };

  const handleToggleScreenLock = async (val: boolean) => {
    setScreenLock(val);
    localStorage.setItem('screenLock', String(val));
    setError(null);
    try {
      await persistSettings({ screen_lock: val }, 'Screen lock preference saved');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to save screen lock preference');
    }
  };

  const handleToggleSound = async (val: boolean) => {
    setSoundEnabled(val);
    localStorage.setItem('notificationSounds', String(val));
    setError(null);
    try {
      await persistSettings({ notification_sounds: val }, 'Sound settings updated');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to save sound settings');
    }
  };

  const handleToggleDesktopAlerts = async (val: boolean) => {
    setDesktopAlerts(val);
    localStorage.setItem('desktopAlerts', String(val));
    if (val && typeof window !== 'undefined' && 'Notification' in window) {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        setDesktopAlerts(false);
        localStorage.setItem('desktopAlerts', 'false');
        setError('Notification permission denied by browser.');
        return;
      }
    }
    setError(null);
    try {
      await persistSettings({ desktop_notifications: val }, 'Notification settings updated');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to save notification settings');
    }
  };

  const toggleTheme = async (mode: 'light' | 'dark') => {
    if (mode === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('theme', mode);
    localStorage.setItem('darkMode', String(mode === 'dark'));
    setError(null);
    try {
      await persistSettings({ theme: mode }, 'Appearance preference saved');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to save appearance preference');
    }
    setActiveTab(activeTab);
  };

  const isDarkMode = () => {
    if (typeof window !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  };

  // List of pre-made avatars for profile selection
  const avatarTemplates = [
    `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(displayName || 'User')}`,
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
    'https://api.dicebear.com/7.x/bottts/svg?seed=Aria',
    'https://api.dicebear.com/7.x/lorelei/svg?seed=Jack',
    'https://api.dicebear.com/7.x/pixel-art/svg?seed=Leo',
    'https://api.dicebear.com/7.x/adventurer/svg?seed=Eva'
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="flex h-[550px] w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-[#1d1f23] border border-gray-100 dark:border-zinc-800">
        
        {/* Sidebar tabs */}
        <div className="w-1/3 bg-gray-50 p-4 dark:bg-[#15171a] border-r border-gray-100 dark:border-zinc-800 flex flex-col justify-between">
          <div className="space-y-1">
            <h3 className="mb-4 px-2 text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Settings
            </h3>
            
            <button
              onClick={() => { setActiveTab('profile'); setError(null); setSuccess(null); }}
              className={`flex w-full items-center space-x-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition cursor-pointer ${
                activeTab === 'profile'
                  ? 'bg-blue-50 text-[#2c6bed] dark:bg-blue-950/30 dark:text-blue-400'
                  : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-zinc-800/50'
              }`}
            >
              <User className="h-4.5 w-4.5" />
              <span>Profile</span>
            </button>

            <button
              onClick={() => { setActiveTab('privacy'); setError(null); setSuccess(null); }}
              className={`flex w-full items-center space-x-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition cursor-pointer ${
                activeTab === 'privacy'
                  ? 'bg-blue-50 text-[#2c6bed] dark:bg-blue-950/30 dark:text-blue-400'
                  : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-zinc-800/50'
              }`}
            >
              <Shield className="h-4.5 w-4.5" />
              <span>Privacy</span>
            </button>

            <button
              onClick={() => { setActiveTab('notifications'); setError(null); setSuccess(null); }}
              className={`flex w-full items-center space-x-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition cursor-pointer ${
                activeTab === 'notifications'
                  ? 'bg-blue-50 text-[#2c6bed] dark:bg-blue-950/30 dark:text-blue-400'
                  : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-zinc-800/50'
              }`}
            >
              <Bell className="h-4.5 w-4.5" />
              <span>Notifications</span>
            </button>

            <button
              onClick={() => { setActiveTab('appearance'); setError(null); setSuccess(null); }}
              className={`flex w-full items-center space-x-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition cursor-pointer ${
                activeTab === 'appearance'
                  ? 'bg-blue-50 text-[#2c6bed] dark:bg-blue-950/30 dark:text-blue-400'
                  : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-zinc-800/50'
              }`}
            >
              <Moon className="h-4.5 w-4.5" />
              <span>Appearance</span>
            </button>

            {[
              { label: 'Stories', icon: CircleDot },
              { label: 'Linked Devices', icon: Link },
              { label: 'End-to-End Encryption', icon: Lock },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  disabled
                  className="flex w-full items-center space-x-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-gray-400 opacity-70 dark:text-gray-500"
                  title={`${item.label} Coming Soon`}
                >
                  <Icon className="h-4.5 w-4.5" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          <button
            onClick={onClose}
            className="flex w-full justify-center rounded-xl border border-gray-300 dark:border-zinc-700 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-zinc-800 cursor-pointer"
          >
            Close
          </button>
        </div>

        {/* Tab content area */}
        <div className="flex-1 p-8 overflow-y-auto">
          {success && (
            <div className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-600 dark:bg-green-950/20 dark:text-green-400 border border-green-200 dark:border-green-900/30">
              {success}
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950/20 dark:text-red-400 border border-red-200 dark:border-red-900/30">
              {error}
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="space-y-6">
              <div>
                <h4 className="text-lg font-bold text-gray-900 dark:text-white">Profile Settings</h4>
                <p className="text-xs text-gray-500 dark:text-gray-400">Edit your display name, username and select your avatar</p>
              </div>

              {/* Avatar Selection Grid */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-2">
                  Select Avatar
                </label>
                <div className="grid grid-cols-6 gap-2">
                  {avatarTemplates.map((tpl, i) => {
                    const isSelected = avatarUrl === tpl || (i === 0 && !avatarUrl);
                    return (
                      <button
                        type="button"
                        key={tpl}
                        onClick={() => { setAvatarUrl(tpl); setSuccess(null); }}
                        className={`relative rounded-full h-11 w-11 border-2 transition overflow-hidden hover:scale-105 active:scale-95 cursor-pointer ${
                          isSelected ? 'border-[#2c6bed]' : 'border-gray-200 dark:border-zinc-800'
                        }`}
                      >
                        <img src={tpl} alt={`Avatar option ${i}`} className="h-full w-full object-cover" />
                        {isSelected && (
                          <span className="absolute inset-0 bg-[#2c6bed]/20 flex items-center justify-center text-white">
                            <Check className="h-4 w-4 stroke-[3]" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                    Phone Number (Not editable)
                  </label>
                  <input
                    type="text"
                    disabled
                    value={user?.phone_number || ''}
                    className="mt-1 block w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 px-3 text-gray-400 dark:border-zinc-800 dark:bg-zinc-900/40 text-sm font-medium cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                    Display Name
                  </label>
                  <input
                    type="text"
                    placeholder="Alice Vance"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="mt-1 block w-full rounded-xl border border-gray-300 bg-white py-2.5 px-3 text-black placeholder-gray-500 focus:border-[#2c6bed] focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:placeholder-gray-400 text-sm font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                    Username
                  </label>
                  <div className="relative mt-1">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400 dark:text-gray-500 text-sm font-medium">@</span>
                    <input
                      type="text"
                      placeholder="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="block w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-7 pr-3 text-black placeholder-gray-500 focus:border-[#2c6bed] focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:placeholder-gray-400 text-sm font-semibold"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex w-full justify-center rounded-xl bg-[#2c6bed] py-2.5 text-sm font-semibold text-white hover:bg-[#1b52c5] disabled:opacity-50 cursor-pointer"
                >
                  {isLoading ? 'Saving Changes...' : 'Save Settings'}
                </button>
              </form>
            </div>
          )}

          {activeTab === 'privacy' && (
            <div className="space-y-6">
              <div>
                <h4 className="text-lg font-bold text-gray-900 dark:text-white">Privacy Settings</h4>
                <p className="text-xs text-gray-500 dark:text-gray-400">Manage security settings, read receipts, and lock screens</p>
              </div>

              <div className="space-y-4 pt-2">
                {/* Read receipts toggle */}
                <div className="flex items-center justify-between p-3 rounded-xl border border-gray-100 dark:border-zinc-800 bg-gray-50/50 dark:bg-zinc-900/30">
                  <div>
                    <p className="text-sm font-bold text-gray-900 dark:text-white">Read Receipts</p>
                    <p className="text-xs text-gray-400 dark:text-gray-500">If disabled, you won't send or receive read receipts.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={readReceipts}
                    onChange={(e) => handleToggleReadReceipts(e.target.checked)}
                    className="h-5 w-5 rounded border-gray-300 text-[#2c6bed] focus:ring-[#2c6bed] cursor-pointer"
                  />
                </div>

                {/* Screen lock toggle */}
                <div className="flex items-center justify-between p-3 rounded-xl border border-gray-100 dark:border-zinc-800 bg-gray-50/50 dark:bg-zinc-900/30">
                  <div>
                    <p className="text-sm font-bold text-gray-900 dark:text-white">Screen Lock</p>
                    <p className="text-xs text-gray-400 dark:text-gray-500">Require credentials to unlock Signal Desktop.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={screenLock}
                    onChange={(e) => handleToggleScreenLock(e.target.checked)}
                    className="h-5 w-5 rounded border-gray-300 text-[#2c6bed] focus:ring-[#2c6bed] cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <div>
                <h4 className="text-lg font-bold text-gray-900 dark:text-white">Notifications</h4>
                <p className="text-xs text-gray-500 dark:text-gray-400">Configure sounds, badges, and alerts</p>
              </div>

              <div className="space-y-4 pt-2">
                {/* Play sounds toggle */}
                <div className="flex items-center justify-between p-3 rounded-xl border border-gray-100 dark:border-zinc-800 bg-gray-50/50 dark:bg-zinc-900/30">
                  <div>
                    <p className="text-sm font-bold text-gray-900 dark:text-white">Notification Sound</p>
                    <p className="text-xs text-gray-400 dark:text-gray-500">Play a chime when a new message is received.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={soundEnabled}
                    onChange={(e) => handleToggleSound(e.target.checked)}
                    className="h-5 w-5 rounded border-gray-300 text-[#2c6bed] focus:ring-[#2c6bed] cursor-pointer"
                  />
                </div>

                {/* Desktop Notification toggle */}
                <div className="flex items-center justify-between p-3 rounded-xl border border-gray-100 dark:border-zinc-800 bg-gray-50/50 dark:bg-zinc-900/30">
                  <div>
                    <p className="text-sm font-bold text-gray-900 dark:text-white">Desktop Alerts</p>
                    <p className="text-xs text-gray-400 dark:text-gray-500">Show system notifications for incoming messages.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={desktopAlerts}
                    onChange={(e) => handleToggleDesktopAlerts(e.target.checked)}
                    className="h-5 w-5 rounded border-gray-300 text-[#2c6bed] focus:ring-[#2c6bed] cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'appearance' && (
            <div className="space-y-6">
              <div>
                <h4 className="text-lg font-bold text-gray-900 dark:text-white">Appearance</h4>
                <p className="text-xs text-gray-500 dark:text-gray-400">Choose your application theme</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => toggleTheme('light')}
                  className={`flex flex-col items-center justify-center rounded-2xl border p-6 transition cursor-pointer ${
                    !isDarkMode()
                      ? 'border-[#2c6bed] bg-blue-50/50 text-[#2c6bed] dark:bg-blue-950/20'
                      : 'border-gray-200 hover:bg-gray-50 dark:border-zinc-800 dark:hover:bg-zinc-800/40 text-gray-500 dark:text-gray-400'
                  }`}
                >
                  <Sun className="h-8 w-8 mb-3" />
                  <span className="text-sm font-bold">Light Theme</span>
                </button>

                <button
                  onClick={() => toggleTheme('dark')}
                  className={`flex flex-col items-center justify-center rounded-2xl border p-6 transition cursor-pointer ${
                    isDarkMode()
                      ? 'border-[#2c6bed] bg-blue-50/50 text-[#2c6bed] dark:bg-blue-950/20 dark:text-blue-400'
                      : 'border-gray-200 hover:bg-gray-50 dark:border-zinc-800 dark:hover:bg-zinc-800/40 text-gray-500 dark:text-gray-400'
                  }`}
                >
                  <Moon className="h-8 w-8 mb-3" />
                  <span className="text-sm font-bold">Dark Theme</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
