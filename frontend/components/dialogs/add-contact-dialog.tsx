'use client';

import React, { useState } from 'react';
import { X, Search, UserPlus } from 'lucide-react';
import api from '../../services/api';
import { User } from '../../types';
import { useChatStore } from '../../store/useChatStore';

interface AddContactDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AddContactDialog({ isOpen, onClose }: AddContactDialogProps) {
  const { setContacts } = useChatStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsLoading(true);
    setError(null);
    setSearchResults([]);

    try {
      const res = await api.get<User[]>(`/contacts/search?q=${encodeURIComponent(searchQuery)}`);
      setSearchResults(res.data);
      if (res.data.length === 0) {
        setError('No users found matching query');
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to search users');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddContact = async (user: User) => {
    setError(null);
    setSuccessMessage(null);
    try {
      await api.post('/contacts/add', {
        phone_number: user.phone_number,
      });
      setSuccessMessage(`Successfully added ${user.display_name} to contacts!`);
      // Refresh contacts list
      const contactsRes = await api.get<User[]>('/contacts');
      setContacts(contactsRes.data);
      
      // Remove from search results
      setSearchResults(searchResults.filter((u) => u.id !== user.id));
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to add contact');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-[#1d1f23] border border-gray-100 dark:border-zinc-800">
        <div className="flex items-center justify-between border-b border-gray-100 pb-4 dark:border-zinc-800">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">Add New Contact</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:text-gray-500 dark:hover:bg-zinc-800 dark:hover:text-gray-300 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSearch} className="mt-4">
          <div className="relative">
            <input
              type="text"
              placeholder="Search by name, phone or username..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-gray-300 bg-white py-3 pl-10 pr-4 text-black placeholder-gray-500 focus:border-[#2c6bed] focus:outline-none focus:ring-2 focus:ring-blue-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:placeholder-gray-400 dark:focus:border-[#2c6bed] dark:focus:ring-blue-900/30 text-sm"
            />
            <Search className="absolute top-3.5 left-3.5 h-4 w-4 text-gray-400 dark:text-gray-500" />
          </div>
          <button
            type="submit"
            className="mt-3 flex w-full justify-center rounded-xl bg-[#2c6bed] py-2.5 text-sm font-semibold text-white hover:bg-[#1b52c5] cursor-pointer"
          >
            Search
          </button>
        </form>

        {successMessage && (
          <div className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-600 dark:bg-green-950/20 dark:text-green-400 border border-green-200 dark:border-green-900/30">
            {successMessage}
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950/20 dark:text-red-400 border border-red-200 dark:border-red-900/30">
            {error}
          </div>
        )}

        <div className="mt-6 max-h-60 overflow-y-auto">
          {isLoading ? (
            <div className="flex py-6 justify-center">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-solid border-[#2c6bed] border-t-transparent"></div>
            </div>
          ) : (
            <ul className="space-y-3">
              {searchResults.map((user) => (
                <li
                  key={user.id}
                  className="flex items-center justify-between rounded-xl border border-gray-100 p-3 hover:bg-gray-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50"
                >
                  <div className="flex items-center space-x-3">
                    <img
                      src={user.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${user.display_name}`}
                      alt={user.display_name}
                      className="h-10 w-10 rounded-full"
                    />
                    <div>
                      <p className="text-sm font-bold text-gray-900 dark:text-white">
                        {user.display_name}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {user.phone_number} {user.username && `@${user.username}`}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleAddContact(user)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-[#2c6bed] hover:bg-blue-100 dark:bg-blue-950/50 dark:text-blue-400 dark:hover:bg-blue-900/50 cursor-pointer"
                    title="Add Contact"
                  >
                    <UserPlus className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
