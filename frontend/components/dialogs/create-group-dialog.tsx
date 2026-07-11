'use client';

import React, { useState } from 'react';
import { X, Check } from 'lucide-react';
import api from '../../services/api';
import { Conversation } from '../../types';
import { useChatStore } from '../../store/useChatStore';

interface CreateGroupDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CreateGroupDialog({ isOpen, onClose }: CreateGroupDialogProps) {
  const { contacts, addConversation, setActiveConversationId } = useChatStore();
  const [groupName, setGroupName] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const toggleSelectMember = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((mid) => mid !== id) : [...prev, id]
    );
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) {
      setError('Group name is required');
      return;
    }
    if (selectedIds.length === 0) {
      setError('Select at least one member to join the group');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await api.post<Conversation>('/conversations/group', {
        name: groupName.trim(),
        member_ids: selectedIds,
        avatar_url: `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(groupName)}`,
        is_group: true,
      });

      addConversation(res.data);
      setActiveConversationId(res.data.id);
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to create group');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-[#1d1f23] border border-gray-100 dark:border-zinc-800">
        <div className="flex items-center justify-between border-b border-gray-100 pb-4 dark:border-zinc-800">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">Create Group</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:text-gray-500 dark:hover:bg-zinc-800 dark:hover:text-gray-300 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950/20 dark:text-red-400 border border-red-200 dark:border-red-900/30">
            {error}
          </div>
        )}

        <form onSubmit={handleCreateGroup} className="mt-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Group Name
            </label>
            <input
              type="text"
              placeholder="e.g. Signal Dev Team"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-gray-300 bg-white py-3 px-4 text-black placeholder-gray-500 focus:border-[#2c6bed] focus:outline-none focus:ring-2 focus:ring-blue-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:placeholder-gray-400 dark:focus:border-[#2c6bed] dark:focus:ring-blue-900/30 text-sm font-medium"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Select Group Members ({selectedIds.length} selected)
            </label>
            <div className="max-h-60 overflow-y-auto rounded-xl border border-gray-200 dark:border-zinc-800 p-2 space-y-1">
              {contacts.length === 0 ? (
                <div className="text-center py-6 text-sm text-gray-500">
                  No contacts available to add.
                </div>
              ) : (
                contacts.map((contact) => {
                  const isSelected = selectedIds.includes(contact.id);
                  return (
                    <button
                      type="button"
                      key={contact.id}
                      onClick={() => toggleSelectMember(contact.id)}
                      className={`flex w-full items-center justify-between rounded-lg p-2.5 transition text-left cursor-pointer ${
                        isSelected 
                          ? 'bg-blue-50 dark:bg-blue-950/30' 
                          : 'hover:bg-gray-50 dark:hover:bg-zinc-800/40'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <img
                          src={contact.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${contact.display_name}`}
                          alt={contact.display_name}
                          className="h-9 w-9 rounded-full"
                        />
                        <div>
                          <p className="text-sm font-bold text-gray-900 dark:text-white">
                            {contact.display_name}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {contact.phone_number}
                          </p>
                        </div>
                      </div>
                      <div className={`flex h-5 w-5 items-center justify-center rounded border transition ${
                        isSelected 
                          ? 'border-[#2c6bed] bg-[#2c6bed] text-white' 
                          : 'border-gray-300 dark:border-zinc-700 bg-transparent'
                      }`}>
                        {isSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading || contacts.length === 0}
            className="flex w-full justify-center rounded-xl bg-[#2c6bed] py-3 text-sm font-semibold text-white hover:bg-[#1b52c5] focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 active:scale-95 disabled:opacity-50 cursor-pointer shadow-md shadow-blue-500/10"
          >
            {isLoading ? 'Creating Group...' : 'Create Group'}
          </button>
        </form>
      </div>
    </div>
  );
}
