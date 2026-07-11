'use client';

import React, { useState, useEffect } from 'react';
import { X, UserMinus, UserPlus, Save, LogOut } from 'lucide-react';
import { Conversation, ConversationMember } from '../../types';
import { useAuthStore } from '../../store/useAuthStore';
import { useChatStore } from '../../store/useChatStore';
import api from '../../services/api';

interface GroupDetailsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  conversation: Conversation;
}

export default function GroupDetailsDialog({ isOpen, onClose, conversation }: GroupDetailsDialogProps) {
  const { user: currentUser } = useAuthStore();
  const { setConversations, setActiveConversationId, renameConversation, contacts } = useChatStore();
  
  const [groupName, setGroupName] = useState(conversation.name || '');
  const [members, setMembers] = useState<ConversationMember[]>(conversation.members || []);
  const [isEditingName, setIsEditingName] = useState(false);
  const [isSavingName, setIsSavingName] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Add member dropdown states
  const [isAddingMember, setIsAddingMember] = useState(false);
  
  const currentMember = members.find((m) => m.user_id === currentUser?.id);
  const isAdmin = currentMember?.is_admin || false;

  useEffect(() => {
    setGroupName(conversation.name || '');
    setMembers(conversation.members || []);
  }, [conversation]);

  if (!isOpen) return null;

  const handleRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim() || groupName.trim() === conversation.name) {
      setIsEditingName(false);
      return;
    }

    setIsSavingName(true);
    setError(null);
    setSuccess(null);

    try {
      await api.put(`/conversations/${conversation.id}/rename?name=${encodeURIComponent(groupName.trim())}`);
      renameConversation(conversation.id, groupName.trim());
      setIsEditingName(false);
      setSuccess('Group renamed successfully!');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to rename group');
    } finally {
      setIsSavingName(false);
    }
  };

  const handleAddMember = async (contactId: number) => {
    setError(null);
    setSuccess(null);
    try {
      await api.post(`/conversations/${conversation.id}/members/add?user_id=${contactId}`);
      
      // Refresh conversation members
      const detailRes = await api.get<Conversation>(`/conversations/${conversation.id}`);
      setMembers(detailRes.data.members);
      
      // Update global conversations list
      const listRes = await api.get<Conversation[]>('/conversations');
      setConversations(listRes.data);

      setSuccess('Member added successfully!');
      setIsAddingMember(false);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to add member');
    }
  };

  const handleRemoveMember = async (memberId: number) => {
    setError(null);
    setSuccess(null);
    try {
      await api.post(`/conversations/${conversation.id}/members/remove?user_id=${memberId}`);
      
      // Refresh members
      const detailRes = await api.get<Conversation>(`/conversations/${conversation.id}`);
      setMembers(detailRes.data.members);

      // Update global conversations list
      const listRes = await api.get<Conversation[]>('/conversations');
      setConversations(listRes.data);
      
      setSuccess('Member removed successfully!');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to remove member');
    }
  };

  const handleLeaveGroup = async () => {
    if (!window.confirm('Are you sure you want to leave this group?')) return;
    setError(null);
    try {
      await api.post(`/conversations/${conversation.id}/leave`);
      
      // Clear active conversation
      setActiveConversationId(null);
      
      // Refresh conversations list
      const listRes = await api.get<Conversation[]>('/conversations');
      setConversations(listRes.data);
      
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to leave group');
    }
  };

  // Filter contacts who are not already in the group
  const nonGroupContacts = contacts.filter(
    (contact) => !members.some((m) => m.user_id === contact.id)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-[#1d1f23] border border-gray-100 dark:border-zinc-800 flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between border-b border-gray-100 pb-4 dark:border-zinc-800 flex-shrink-0">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">Group Details</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:text-gray-500 dark:hover:bg-zinc-800 dark:hover:text-gray-300 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable details */}
        <div className="flex-1 overflow-y-auto mt-4 space-y-5 pr-1">
          {success && (
            <div className="rounded-lg bg-green-50 p-3 text-sm text-green-600 dark:bg-green-950/20 dark:text-green-400 border border-green-200 dark:border-green-900/30">
              {success}
            </div>
          )}

          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950/20 dark:text-red-400 border border-red-200 dark:border-red-900/30">
              {error}
            </div>
          )}

          {/* Group Header Info */}
          <div className="flex flex-col items-center text-center space-y-3">
            <img
              src={conversation.avatar_url || `https://api.dicebear.com/7.x/identicon/svg?seed=${conversation.name}`}
              alt={conversation.name || ''}
              className="h-20 w-20 rounded-full border-2 border-gray-100 dark:border-zinc-800 object-cover"
            />
            
            {/* Group Name editing */}
            {isEditingName && isAdmin ? (
              <form onSubmit={handleRename} className="flex items-center space-x-2 w-full max-w-xs">
                <input
                  type="text"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  className="flex-1 rounded-xl border border-gray-300 bg-white py-2 px-3 text-black placeholder-gray-500 focus:border-[#2c6bed] focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:placeholder-gray-400 text-sm font-semibold"
                  disabled={isSavingName}
                  autoFocus
                />
                <button
                  type="submit"
                  disabled={isSavingName}
                  className="rounded-lg bg-[#2c6bed] p-2 text-white hover:bg-[#1b52c5] cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <div className="flex items-center space-x-2">
                <h4 className="text-xl font-extrabold text-gray-900 dark:text-white">
                  {conversation.name}
                </h4>
                {isAdmin && (
                  <button
                    onClick={() => setIsEditingName(true)}
                    className="text-xs text-[#2c6bed] font-bold hover:underline cursor-pointer"
                  >
                    Rename
                  </button>
                )}
              </div>
            )}
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Created on {new Date(conversation.created_at).toLocaleDateString()}
            </p>
          </div>

          {/* Group Members List Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h5 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Members ({members.length})
              </h5>
              {isAdmin && (
                <button
                  onClick={() => setIsAddingMember(!isAddingMember)}
                  className="flex items-center space-x-1 text-xs font-bold text-[#2c6bed] hover:underline cursor-pointer"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Add Member</span>
                </button>
              )}
            </div>

            {/* Add Member list selection dropdown overlay */}
            {isAddingMember && isAdmin && (
              <div className="rounded-xl border border-gray-200 dark:border-zinc-800 p-2 space-y-1 bg-gray-50 dark:bg-zinc-900/40">
                <p className="text-[10px] font-bold text-gray-400 px-2 py-1 uppercase">Select Contact to Add</p>
                <div className="max-h-40 overflow-y-auto space-y-1">
                  {nonGroupContacts.length === 0 ? (
                    <p className="text-xs text-gray-500 text-center py-4">No additional contacts available</p>
                  ) : (
                    nonGroupContacts.map((contact) => (
                      <button
                        key={contact.id}
                        onClick={() => handleAddMember(contact.id)}
                        className="flex w-full items-center justify-between rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-zinc-800 text-left transition cursor-pointer"
                      >
                        <div className="flex items-center space-x-2">
                          <img
                            src={contact.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${contact.display_name}`}
                            alt={contact.display_name}
                            className="h-7 w-7 rounded-full"
                          />
                          <span className="text-xs font-bold text-gray-800 dark:text-gray-200">{contact.display_name}</span>
                        </div>
                        <span className="text-[10px] text-[#2c6bed] font-bold">Add</span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Members view list */}
            <ul className="space-y-2">
              {members.map((member) => (
                <li
                  key={member.user_id}
                  className="flex items-center justify-between rounded-xl border border-gray-50 p-2.5 dark:border-zinc-900/50 bg-gray-50/50 dark:bg-zinc-900/20"
                >
                  <div className="flex items-center space-x-3">
                    <img
                      src={member.user.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${member.user.display_name}`}
                      alt={member.user.display_name}
                      className="h-8 w-8 rounded-full"
                    />
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm font-bold text-gray-900 dark:text-white">
                          {member.user.display_name}
                        </span>
                        {member.user_id === currentUser?.id && (
                          <span className="text-[9px] font-bold bg-gray-200 dark:bg-zinc-800 text-gray-600 dark:text-gray-400 px-1.5 py-0.5 rounded-full">
                            You
                          </span>
                        )}
                        {member.is_admin && (
                          <span className="text-[9px] font-bold bg-blue-100 dark:bg-blue-950/50 text-[#2c6bed] dark:text-blue-400 px-1.5 py-0.5 rounded-full border border-blue-200/50 dark:border-blue-900/30">
                            Admin
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-gray-500 dark:text-gray-400">
                        {member.user.phone_number}
                      </p>
                    </div>
                  </div>

                  {/* Remove button: show only if current user is admin, member is not current user, and conversation is group */}
                  {isAdmin && member.user_id !== currentUser?.id && (
                    <button
                      onClick={() => handleRemoveMember(member.user_id)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-50 text-red-500 hover:bg-red-100 dark:bg-red-950/20 dark:text-red-400 cursor-pointer"
                      title="Remove from group"
                    >
                      <UserMinus className="h-4 w-4" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Footer actions */}
        <div className="mt-5 border-t border-gray-100 pt-4 dark:border-zinc-800 flex-shrink-0">
          <button
            onClick={handleLeaveGroup}
            className="flex w-full items-center justify-center space-x-2 rounded-xl bg-red-50 text-red-600 py-3 text-sm font-bold hover:bg-red-100 dark:bg-red-950/20 dark:text-red-400 dark:hover:bg-red-900/20 transition cursor-pointer"
          >
            <LogOut className="h-4.5 w-4.5" />
            <span>Leave Group</span>
          </button>
        </div>
      </div>
    </div>
  );
}
