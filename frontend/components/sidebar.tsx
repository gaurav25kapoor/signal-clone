'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { UserPlus, Users, Settings, LogOut } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import AddContactDialog from './dialogs/add-contact-dialog';
import CreateGroupDialog from './dialogs/create-group-dialog';
import SettingsDialog from './dialogs/settings-dialog';
import api from '../services/api';

export default function Sidebar() {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [isAddContactOpen, setIsAddContactOpen] = useState(false);
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const handleLogout = () => {
    api.post('/auth/logout').catch(() => undefined);
    logout();
    router.push('/login');
  };

  const userInitials = user
    ? user.display_name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase()
    : '??';

  return (
    <div className="flex h-full w-[70px] flex-col items-center justify-between border-r border-[#e0e0e0] bg-[#f6f6f6] py-6 dark:border-[#2d3139] dark:bg-[#15171a]">
      {/* Top Section - User profile avatar */}
      <div className="flex flex-col items-center space-y-6">
        <button
          onClick={() => setIsSettingsOpen(true)}
          className="relative flex h-11 w-11 items-center justify-center rounded-full bg-[#2c6bed] text-sm font-bold text-white transition hover:scale-105 active:scale-95 cursor-pointer shadow-md shadow-blue-500/10"
          title="Profile settings"
        >
          {user?.avatar_url ? (
            <img
              src={user.avatar_url}
              alt={user.display_name}
              className="h-full w-full rounded-full object-cover"
            />
          ) : (
            <span>{userInitials}</span>
          )}
          {/* Online dot for oneself */}
          <span className="absolute right-0 bottom-0 block h-3 w-3 rounded-full border-2 border-white bg-green-500 dark:border-[#15171a]"></span>
        </button>
      </div>

      {/* Middle Section - Navigation items */}
      <div className="flex flex-col items-center space-y-4">
        <button
          onClick={() => setIsAddContactOpen(true)}
          className="flex h-11 w-11 items-center justify-center rounded-xl text-gray-500 hover:bg-gray-200 hover:text-[#2c6bed] dark:text-gray-400 dark:hover:bg-zinc-800/80 dark:hover:text-blue-400 transition cursor-pointer"
          title="Add Contact"
        >
          <UserPlus className="h-5.5 w-5.5" />
        </button>

        <button
          onClick={() => setIsCreateGroupOpen(true)}
          className="flex h-11 w-11 items-center justify-center rounded-xl text-gray-500 hover:bg-gray-200 hover:text-[#2c6bed] dark:text-gray-400 dark:hover:bg-zinc-800/80 dark:hover:text-blue-400 transition cursor-pointer"
          title="Create Group"
        >
          <Users className="h-5.5 w-5.5" />
        </button>

        <button
          onClick={() => setIsSettingsOpen(true)}
          className="flex h-11 w-11 items-center justify-center rounded-xl text-gray-500 hover:bg-gray-200 hover:text-[#2c6bed] dark:text-gray-400 dark:hover:bg-zinc-800/80 dark:hover:text-blue-400 transition cursor-pointer"
          title="Settings"
        >
          <Settings className="h-5.5 w-5.5" />
        </button>
      </div>

      {/* Bottom Section - Action items */}
      <div className="flex flex-col items-center">
        <button
          onClick={handleLogout}
          className="flex h-11 w-11 items-center justify-center rounded-xl text-gray-500 hover:bg-red-50 hover:text-red-600 dark:text-gray-400 dark:hover:bg-red-950/20 dark:hover:text-red-400 transition cursor-pointer"
          title="Log out"
        >
          <LogOut className="h-5.5 w-5.5" />
        </button>
      </div>

      {/* Modals */}
      <AddContactDialog isOpen={isAddContactOpen} onClose={() => setIsAddContactOpen(false)} />
      <CreateGroupDialog isOpen={isCreateGroupOpen} onClose={() => setIsCreateGroupOpen(false)} />
      <SettingsDialog isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
    </div>
  );
}
