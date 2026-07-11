'use client';

import React from 'react';
import { X, Phone, MessageSquare, Shield, Ban } from 'lucide-react';
import { User } from '../../types';
import { formatLastSeen } from '../../utils/date';

interface ContactProfileDialogProps {
  isOpen: boolean;
  onClose: () => void;
  user: User;
}

export default function ContactProfileDialog({ isOpen, onClose, user }: ContactProfileDialogProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl dark:bg-[#1d1f23] border border-gray-100 dark:border-zinc-800 flex flex-col items-center">
        {/* Header */}
        <div className="w-full flex justify-between items-center mb-4 flex-shrink-0">
          <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
            Contact Info
          </h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:text-gray-500 dark:hover:bg-zinc-800 dark:hover:text-gray-300 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Profile Card details */}
        <div className="flex flex-col items-center text-center space-y-4 w-full">
          <div className="relative">
            <img
              src={user.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${user.display_name}`}
              alt={user.display_name}
              className="h-24 w-24 rounded-full border-2 border-gray-100 dark:border-zinc-800 object-cover"
            />
            {user.is_online && (
              <span className="absolute right-1 bottom-1 block h-5 w-5 rounded-full border-4 border-white bg-green-500 dark:border-[#1d1f23]"></span>
            )}
          </div>

          <div>
            <h4 className="text-lg font-extrabold text-gray-900 dark:text-white">
              {user.display_name}
            </h4>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {user.username ? `@${user.username}` : 'No username set'}
            </p>
          </div>

          <div className="inline-block rounded-full bg-blue-50 dark:bg-blue-950/40 px-3 py-1 text-xs font-bold text-[#2c6bed] dark:text-blue-400">
            {user.is_online ? 'Online' : formatLastSeen(user.last_seen)}
          </div>

          {/* Details list */}
          <div className="w-full text-left space-y-3 pt-4 border-t border-gray-100 dark:border-zinc-800">
            <div className="flex items-center space-x-3 text-sm text-gray-600 dark:text-gray-300">
              <Phone className="h-4.5 w-4.5 text-gray-400 dark:text-gray-500" />
              <div>
                <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Phone</p>
                <p className="font-semibold text-gray-900 dark:text-white">{user.phone_number}</p>
              </div>
            </div>

            <div className="flex items-center space-x-3 text-sm text-gray-600 dark:text-gray-300">
              <Shield className="h-4.5 w-4.5 text-gray-400 dark:text-gray-500" />
              <div>
                <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Privacy</p>
                <p className="font-semibold text-gray-900 dark:text-white">Messages are fully encrypted</p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="w-full grid grid-cols-2 gap-3 pt-4">
            <button
              onClick={onClose}
              className="flex items-center justify-center space-x-2 rounded-xl bg-blue-50 text-[#2c6bed] py-2.5 text-xs font-bold hover:bg-blue-100 dark:bg-blue-950/20 dark:text-blue-400 dark:hover:bg-blue-900/20 transition cursor-pointer"
            >
              <MessageSquare className="h-4 w-4" />
              <span>Send Message</span>
            </button>
            <button
              onClick={() => {
                alert('Block contact - Coming Soon');
              }}
              className="flex items-center justify-center space-x-2 rounded-xl bg-red-50 text-red-600 py-2.5 text-xs font-bold hover:bg-red-100 dark:bg-red-950/20 dark:text-red-400 dark:hover:bg-red-900/20 transition cursor-pointer"
            >
              <Ban className="h-4 w-4" />
              <span>Block Contact</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
