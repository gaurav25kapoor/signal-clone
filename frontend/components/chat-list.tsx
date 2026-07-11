'use client';

import React, { useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import { useChatStore } from '../store/useChatStore';
import { useAuthStore } from '../store/useAuthStore';
import { formatMessageTime } from '../utils/date';
import { Conversation, User } from '../types';
import api from '../services/api';
import { useToastStore } from '../store/useToastStore';

export default function ChatList() {
  const { user } = useAuthStore();
  const {
    conversations,
    setConversations,
    activeConversationId,
    setActiveConversationId,
    contacts,
    setContacts
  } = useChatStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const { pushToast } = useToastStore();

  // 1. Fetch conversations and contacts on mount
  useEffect(() => {
    const loadChats = async () => {
      try {
        setIsLoading(true);
        // Fetch conversations
        const chatsRes = await api.get<Conversation[]>('/conversations');
        setConversations(chatsRes.data);
        
        // Fetch contacts
        const contactsRes = await api.get<User[]>('/contacts');
        setContacts(contactsRes.data);
      } catch {
        pushToast({
          kind: 'error',
          title: 'Could not load chats',
          description: 'Check that the backend is running, then refresh.',
        });
      } finally {
        setIsLoading(false);
      }
    };
    loadChats();
  }, [pushToast, setConversations, setContacts]);

  // Helper to get other member details for 1-to-1 chats
  const getOtherMember = (conv: Conversation) => {
    if (conv.is_group) return null;
    return conv.members.find((m) => m.user_id !== user?.id)?.user || null;
  };

  // Filter conversations based on search query
  const filteredConversations = conversations.filter((conv) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    
    if (conv.is_group) {
      return conv.name?.toLowerCase().includes(query);
    } else {
      const other = getOtherMember(conv);
      return other?.display_name.toLowerCase().includes(query) || 
             other?.username?.toLowerCase().includes(query) ||
             other?.phone_number.includes(query);
    }
  });

  // Filter contacts to start a new chat if search doesn't match active chats
  const filteredContacts = contacts.filter((contact) => {
    if (!searchQuery.trim()) return false;
    const query = searchQuery.toLowerCase();
    
    // Check if we already have a conversation with this contact
    const hasActiveConv = conversations.some(
      (conv) => !conv.is_group && conv.members.some((m) => m.user_id === contact.id)
    );
    if (hasActiveConv) return false;

    return contact.display_name.toLowerCase().includes(query) || 
           contact.username?.toLowerCase().includes(query);
  });

  const handleStartChatWithContact = async (contactId: number) => {
    try {
      const res = await api.post<Conversation>(`/conversations/direct/${contactId}`);
      // Refresh list
      const chatsRes = await api.get<Conversation[]>('/conversations');
      setConversations(chatsRes.data);
      // Select the new conversation
      setActiveConversationId(res.data.id);
      setSearchQuery('');
    } catch {
      pushToast({
        kind: 'error',
        title: 'Could not start chat',
        description: 'Please try again in a moment.',
      });
    }
  };

  return (
    <div className="flex h-full w-[300px] flex-col border-r border-[#e0e0e0] bg-white dark:border-[#2d3139] dark:bg-[#1d1f23]">
      {/* Search Header */}
      <div className="p-4">
        <div className="relative">
          <input
            id="conversation-search"
            type="text"
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-gray-300 bg-[#eef1f6] py-2 pl-9 pr-4 text-black placeholder-gray-500 focus:border-[#2c6bed] focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:placeholder-gray-400 text-sm font-medium"
          />
          <Search className="absolute top-2.5 left-3 h-4 w-4 text-gray-400 dark:text-gray-500" />
        </div>
      </div>

      {/* Conversations Scroll Area */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="space-y-3 p-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center space-x-3 animate-pulse">
                <div className="h-11 w-11 rounded-full bg-gray-200 dark:bg-zinc-800"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-2/3 rounded bg-gray-200 dark:bg-zinc-800"></div>
                  <div className="h-3 w-1/2 rounded bg-gray-200 dark:bg-zinc-800"></div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-1 px-2">
            {/* Conversation List */}
            {filteredConversations.length > 0 && (
              <div>
                <p className="px-2 py-1 text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                  Chats
                </p>
                {filteredConversations.map((conv) => {
                  const isActive = conv.id === activeConversationId;
                  const other = getOtherMember(conv);
                  const title = conv.is_group ? conv.name : other?.display_name;
                  const avatar = conv.is_group
                    ? conv.avatar_url || `https://api.dicebear.com/7.x/identicon/svg?seed=${conv.name}`
                    : other?.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${other?.display_name}`;
                  const isOnline = !conv.is_group && other?.is_online;
                  
                  return (
                    <button
                      key={conv.id}
                      onClick={() => setActiveConversationId(conv.id)}
                      className={`flex w-full items-center justify-between rounded-xl p-3 transition text-left cursor-pointer ${
                        isActive
                          ? 'bg-blue-50 dark:bg-blue-950/30 text-gray-900 dark:text-white border-l-4 border-[#2c6bed]'
                          : 'hover:bg-gray-50 dark:hover:bg-zinc-800/40 text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      <div className="flex items-center space-x-3 min-w-0">
                        {/* Avatar Wrapper */}
                        <div className="relative flex-shrink-0">
                          <img
                            src={avatar}
                            alt={title || ''}
                            className="h-11 w-11 rounded-full object-cover"
                          />
                          {isOnline && (
                            <span className="absolute right-0 bottom-0 block h-3 w-3 rounded-full border-2 border-white bg-green-500 dark:border-[#1d1f23]"></span>
                          )}
                        </div>

                        {/* Title and last message preview */}
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold truncate text-gray-900 dark:text-white">
                            {title}
                          </p>
                          <p className="text-xs truncate text-gray-400 dark:text-gray-500 font-medium">
                            {conv.last_message ? conv.last_message.content : 'Start a conversation'}
                          </p>
                        </div>
                      </div>

                      {/* Right metadata (timestamp, unread badge) */}
                      <div className="flex flex-col items-end space-y-1.5 flex-shrink-0 ml-2">
                        <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500">
                          {conv.last_message ? formatMessageTime(conv.last_message.created_at) : ''}
                        </span>
                        {conv.unread_count > 0 && (
                          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#2c6bed] px-1 text-[10px] font-extrabold text-white">
                            {conv.unread_count}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Contacts Matches for New Conversations */}
            {filteredContacts.length > 0 && (
              <div className="mt-4">
                <p className="px-2 py-1 text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                  Contacts (Start chat)
                </p>
                {filteredContacts.map((contact) => (
                  <button
                    key={contact.id}
                    onClick={() => handleStartChatWithContact(contact.id)}
                    className="flex w-full items-center space-x-3 rounded-xl p-3 hover:bg-gray-50 dark:hover:bg-zinc-800/40 text-left transition cursor-pointer"
                  >
                    <div className="relative">
                      <img
                        src={contact.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${contact.display_name}`}
                        alt={contact.display_name}
                        className="h-10 w-10 rounded-full object-cover"
                      />
                      {contact.is_online && (
                        <span className="absolute right-0 bottom-0 block h-2.5 w-2.5 rounded-full border-2 border-white bg-green-500 dark:border-[#1d1f23]"></span>
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900 dark:text-white">
                        {contact.display_name}
                      </p>
                      <p className="text-xs text-gray-400 dark:text-gray-500 font-medium">
                        {contact.username ? `@${contact.username}` : contact.phone_number}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Empty state when searches yield no matches */}
            {filteredConversations.length === 0 && filteredContacts.length === 0 && (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <p className="text-sm text-gray-400 dark:text-gray-500">No chats found</p>
                {searchQuery.trim() && (
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Try another search query</p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
