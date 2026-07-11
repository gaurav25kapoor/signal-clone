'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Send, Smile, Phone, Video, Info, Check, CheckCheck, Paperclip, Reply as ReplyIcon, X, Timer } from 'lucide-react';
import { useChatStore } from '../store/useChatStore';
import { useAuthStore } from '../store/useAuthStore';
import { formatLastSeen } from '../utils/date';
import { Message } from '../types';
import api from '../services/api';
import { getApiErrorMessage } from '../services/api';
import { socketService } from '../services/socket';
import GroupDetailsDialog from './dialogs/group-details-dialog';
import ContactProfileDialog from './dialogs/contact-profile-dialog';
import { useToastStore } from '../store/useToastStore';

export default function ChatWindow() {
  const { user } = useAuthStore();
  const {
    activeConversationId,
    conversations,
    messages,
    setMessages,
    typingStates,
    updateConversationReadReceipts
  } = useChatStore();

  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [replyToMessageId, setReplyToMessageId] = useState<number | null>(null);
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [attachmentMeta, setAttachmentMeta] = useState<{
    file_url: string;
    file_name: string;
    mime_type: string;
    file_size: number;
  } | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [disappearingEnabled, setDisappearingEnabled] = useState(false);
  const { pushToast } = useToastStore();
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeConv = conversations.find((c) => c.id === activeConversationId);

  // 1. Fetch message history when active conversation changes
  useEffect(() => {
    if (!activeConversationId) return;

    const loadMessages = async () => {
      try {
        const res = await api.get<Message[]>(`/messages/${activeConversationId}`);
        setMessages(res.data);

        // Notify server that conversation has been read (only if read receipts are enabled)
        const readReceiptsEnabled = localStorage.getItem('readReceipts') !== 'false';
        if (readReceiptsEnabled) {
          socketService.sendRead(activeConversationId);
        }
        if (user?.id) {
          updateConversationReadReceipts(activeConversationId, user.id);
        }
        
        // Scroll to bottom instantly on load
        setTimeout(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: 'instant' });
        }, 50);
      } catch {
        pushToast({
          kind: 'error',
          title: 'Could not load messages',
          description: 'Please reselect the conversation or refresh.',
        });
      }
    };

    loadMessages();
  }, [activeConversationId, pushToast, setMessages, user?.id, updateConversationReadReceipts]);

  // 2. Scroll to bottom smoothly when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!activeConv) {
    return (
      <div className="flex h-full flex-1 flex-col items-center justify-center bg-[#f0f2f5] p-6 text-center dark:bg-[#121212]">
        <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-[#2c6bed] text-white shadow-xl shadow-blue-500/10">
          <svg viewBox="0 0 24 24" className="h-12 w-12 fill-current">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 .76v2.33c2.93.42 5.15 2.64 5.57 5.57h2.33c-.45-4.16-3.74-7.45-7.9-7.9zM11 2.76C6.84 3.21 3.55 6.5 3.1 10.66h2.33c.42-2.93 2.64-5.15 5.57-5.57V2.76zM3.1 13.34c.45 4.16 3.74 7.45 7.9 7.9v-2.33c-2.93-.42-5.15-2.64-5.57-5.57H3.1zm9.9 5.57v2.33c4.16-.45 7.45-3.74 7.9-7.9h-2.33c-.42 2.93-2.64 5.15-5.57 5.57zM8 12c0-2.21 1.79-4 4-4s4 1.79 4 4-1.79 4-4 4-4-1.79-4-4zm4-2.5c-1.38 0-2.5 1.12-2.5 2.5s1.12 2.5 2.5 2.5 2.5-1.12 2.5-2.5-1.12-2.5-2.5-2.5z"/>
          </svg>
        </div>
        <h3 className="mt-6 text-xl font-bold text-gray-900 dark:text-white">Signal Desktop</h3>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400 max-w-sm">
          Select a contact or group to begin chatting. Your messages are protected using secure protocols.
        </p>
      </div>
    );
  }

  const otherMemberUser = activeConv.is_group 
    ? null 
    : activeConv.members.find((m) => m.user_id !== user?.id)?.user || null;

  const title = activeConv.is_group ? activeConv.name : otherMemberUser?.display_name;
  const avatar = activeConv.is_group
    ? activeConv.avatar_url || `https://api.dicebear.com/7.x/identicon/svg?seed=${activeConv.name}`
    : otherMemberUser?.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${otherMemberUser?.display_name}`;

  const headerStatusText = () => {
    if (activeConv.is_group) {
      return `${activeConv.members.length} members`;
    }
    if (otherMemberUser?.is_online) {
      return 'Online';
    }
    return formatLastSeen(otherMemberUser?.last_seen || null);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim() && !attachmentMeta && !attachmentUrl.trim()) return;

    // Send via websocket
    const trimmedAttachmentUrl = attachmentUrl.trim();
    const uploadedAttachment = attachmentMeta;
    socketService.sendMessage(activeConv.id, inputMessage.trim() || uploadedAttachment?.file_name || 'Attachment', {
      reply_to_message_id: replyToMessageId || undefined,
      attachment_url: uploadedAttachment?.file_url || trimmedAttachmentUrl || undefined,
      attachment_name: uploadedAttachment?.file_name || (trimmedAttachmentUrl ? trimmedAttachmentUrl.split('/').pop() || 'Attachment' : undefined),
      attachment_mime_type: uploadedAttachment?.mime_type || (trimmedAttachmentUrl ? 'application/octet-stream' : undefined),
      attachment_size: uploadedAttachment?.file_size ?? (trimmedAttachmentUrl ? 0 : undefined),
      disappears_in_seconds: disappearingEnabled ? 86400 : undefined,
    });
    setInputMessage('');
    setReplyToMessageId(null);
    setAttachmentUrl('');
    setAttachmentMeta(null);

    // Stop typing immediately
    if (isTyping) {
      socketService.sendTyping(activeConv.id, false);
      setIsTyping(false);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    }
  };

  const handleAttachmentUpload = async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    setIsUploading(true);
    try {
      const res = await api.post('/messages/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const origin = apiBase.replace(/\/api\/?$/, '');
      setAttachmentMeta({
        ...res.data,
        file_url: `${origin}${res.data.file_url}`,
      });
      setAttachmentUrl('');
    } catch (error) {
      pushToast({
        kind: 'error',
        title: 'Upload failed',
        description: getApiErrorMessage(error, 'Could not upload attachment.'),
      });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputMessage(e.target.value);

    // Typing trigger
    if (!isTyping && e.target.value.trim().length > 0) {
      setIsTyping(true);
      socketService.sendTyping(activeConv.id, true);
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      socketService.sendTyping(activeConv.id, false);
    }, 2000);
  };

  // Check typing state of others in this conversation
  const getTypingUsers = () => {
    const convTyping = typingStates[activeConv.id] || {};
    return Object.entries(convTyping)
      .filter(([userId, typing]) => typing && parseInt(userId) !== user?.id)
      .map(([userId]) => {
        const member = activeConv.members.find((m) => m.user_id === parseInt(userId));
        return member?.user.display_name || 'Someone';
      });
  };

  const typingUsers = getTypingUsers();
  const replyToMessage = replyToMessageId ? messages.find((message) => message.id === replyToMessageId) : null;

  // Helper to determine message delivery status
  const getMessageReceipt = (msg: Message) => {
    if (msg.sender_id !== user?.id) return null;
    
    // In a 1-to-1 conversation, check the other user's status
    if (!activeConv.is_group) {
      const recipientStatusObj = msg.statuses.find((s) => s.user_id !== user?.id);
      return recipientStatusObj?.status || 'sent';
    }
    
    // For groups:
    const otherStatuses = msg.statuses.filter((s) => s.user_id !== user?.id);
    if (otherStatuses.length === 0) return 'sent';

    const allRead = otherStatuses.every((s) => s.status === 'read');
    if (allRead) return 'read';

    const anyDelivered = otherStatuses.some((s) => s.status === 'delivered' || s.status === 'read');
    if (anyDelivered) return 'delivered';

    return 'sent';
  };

  return (
    <div className="flex h-full flex-1 flex-col bg-[#eef1f6] dark:bg-[#121212]">
      {/* Top Header Bar */}
      <div className="flex h-[60px] items-center justify-between border-b border-[#e0e0e0] bg-white px-6 dark:border-[#2d3139] dark:bg-[#1d1f23]">
        <div 
          onClick={() => { if (!activeConv.is_group) setIsProfileOpen(true); }}
          className={`flex items-center space-x-3 ${!activeConv.is_group ? 'cursor-pointer hover:opacity-80' : ''}`}
        >
          <img src={avatar} alt={title || ''} className="h-10 w-10 rounded-full object-cover" />
          <div>
            <h4 className="text-sm font-bold text-gray-900 dark:text-white">{title}</h4>
            <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">
              {headerStatusText()}
            </p>
          </div>
        </div>

        {/* Action icons */}
        <div className="flex items-center space-x-4 text-gray-500 dark:text-gray-400">
          <button className="hover:text-[#2c6bed] cursor-pointer" title="Voice call (Coming Soon)">
            <Phone className="h-5 w-5" />
          </button>
          <button className="hover:text-[#2c6bed] cursor-pointer" title="Video call (Coming Soon)">
            <Video className="h-5 w-5" />
          </button>
          <button 
            onClick={() => setIsDetailsOpen(true)}
            className="hover:text-[#2c6bed] cursor-pointer" 
            title="Chat details"
            disabled={!activeConv.is_group}
          >
            <Info className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Messages Scroll Port */}
      <div ref={containerRef} className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-center">
            <p className="text-sm text-gray-400 dark:text-gray-500 font-medium">No messages yet. Send a greeting!</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.sender_id === user?.id;
            const receipt = getMessageReceipt(msg);
            
            // Format time
            const time = new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

            return (
              <div
                key={msg.id}
                className={`flex w-full ${isMe ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`flex max-w-[70%] items-end space-x-2 ${isMe ? 'flex-row-reverse space-x-reverse' : 'flex-row'}`}>
                  {/* Sender Avatar for Group chats (only show for others) */}
                  {!isMe && activeConv.is_group && (
                    <img
                      src={msg.sender.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${msg.sender.display_name}`}
                      alt={msg.sender.display_name}
                      className="h-7 w-7 rounded-full object-cover mb-1"
                      title={msg.sender.display_name}
                    />
                  )}
                  
                  {/* Message Bubble wrapper */}
                  <div className="flex flex-col">
                    {!isMe && activeConv.is_group && (
                      <span className="text-[10px] font-bold text-gray-500 dark:text-gray-400 ml-2 mb-0.5">
                        {msg.sender.display_name}
                      </span>
                    )}
                    <div
                      className={`rounded-2xl px-4 py-2.5 text-sm shadow-sm relative ${
                        isMe
                          ? 'bg-[#2c6bed] text-white rounded-br-none'
                          : 'bg-white text-black rounded-bl-none dark:bg-[#2a2d31] dark:text-[#f5f5f5]'
                      }`}
                    >
                      {msg.reply && (
                        <div className={`mb-2 rounded-lg border-l-2 px-2 py-1 text-xs ${isMe ? 'border-white/70 bg-white/10 text-blue-50' : 'border-[#2c6bed] bg-[#eef1f6] text-gray-600 dark:bg-zinc-800 dark:text-gray-300'}`}>
                          <span className="block font-bold">
                            {msg.reply_to_message ? msg.reply_to_message.sender.display_name : 'Reply'}
                          </span>
                          <span className="line-clamp-2">
                            {msg.reply_to_message?.content || `Message #${msg.reply.reply_to_message_id}`}
                          </span>
                        </div>
                      )}
                      <p className="break-words pr-8">{msg.content}</p>
                      {msg.attachments?.length > 0 && (
                        <div className="mt-2 space-y-1 pr-8">
                          {msg.attachments.map((attachment) => (
                            <a
                              key={attachment.id}
                              href={attachment.file_url}
                              target="_blank"
                              rel="noreferrer"
                              className={`flex items-center gap-2 rounded-lg px-2 py-1 text-xs font-semibold underline-offset-2 hover:underline ${isMe ? 'bg-white/10 text-white' : 'bg-[#eef1f6] text-[#2c6bed] dark:bg-zinc-800'}`}
                            >
                              <Paperclip className="h-3.5 w-3.5" />
                              {attachment.file_name}
                            </a>
                          ))}
                        </div>
                      )}
                      {msg.disappears_at && (
                        <div className={`mt-2 flex items-center gap-1 text-[10px] ${isMe ? 'text-blue-100' : 'text-gray-400'}`}>
                          <Timer className="h-3 w-3" />
                          Disappears {new Date(msg.disappears_at).toLocaleDateString()}
                        </div>
                      )}
                      {msg.reactions?.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1 pr-8">
                          {msg.reactions.map((reaction) => (
                            <span key={reaction.id} className={`rounded-full px-2 py-0.5 text-[11px] ${isMe ? 'bg-white/15' : 'bg-[#eef1f6] dark:bg-zinc-800'}`}>
                              {reaction.emoji}
                            </span>
                          ))}
                        </div>
                      )}
                      
                      {/* Meta status panel (timestamp & receipts inside bubble) */}
                      <div className="absolute right-2.5 bottom-1 flex items-center space-x-1 select-none">
                        <span className={`text-[9px] font-medium leading-none ${isMe ? 'text-blue-100' : 'text-gray-400 dark:text-gray-500'}`}>
                          {time}
                        </span>
                        
                        {/* Receipt checks (for sender only) */}
                        {isMe && receipt && (
                          <span className="text-blue-100">
                            {receipt === 'sent' && <Check className="h-3 w-3 stroke-[2.5]" />}
                            {receipt === 'delivered' && <CheckCheck className="h-3 w-3 text-blue-200 stroke-[2.5]" />}
                            {receipt === 'read' && <CheckCheck className="h-3 w-3 text-cyan-200 stroke-[3]" />}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className={`mt-1 flex gap-1 ${isMe ? 'justify-end' : 'justify-start'}`}>
                      <button
                        type="button"
                        onClick={() => setReplyToMessageId(msg.id)}
                        className="rounded-full p-1 text-gray-400 hover:bg-black/5 hover:text-[#2c6bed] dark:hover:bg-white/10"
                        title="Reply"
                      >
                        <ReplyIcon className="h-3.5 w-3.5" />
                      </button>
                      {['👍', '❤️', '✅'].map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => socketService.sendReaction(msg.id, emoji)}
                          className="rounded-full px-1 text-xs hover:bg-black/5 dark:hover:bg-white/10"
                          title={`React ${emoji}`}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}

        {/* Real-time Typing indicators */}
        {typingUsers.length > 0 && (
          <div className="flex items-center space-x-2">
            <div className="flex space-x-1 rounded-2xl bg-white px-4 py-3 dark:bg-[#2a2d31]">
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-400 dark:bg-gray-500 [animation-delay:-0.3s]"></span>
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-400 dark:bg-gray-500 [animation-delay:-0.15s]"></span>
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-400 dark:bg-gray-500"></span>
            </div>
            <span className="text-xs font-bold text-gray-400 dark:text-gray-500">
              {typingUsers.join(', ')} {typingUsers.length > 1 ? 'are typing...' : 'is typing...'}
            </span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Composer Input Bar */}
      <form onSubmit={handleSend} className="border-t border-[#e0e0e0] bg-white p-4 dark:border-[#2d3139] dark:bg-[#1d1f23]">
        {(replyToMessage || attachmentUrl || attachmentMeta) && (
          <div className="mb-3 flex items-center justify-between rounded-lg bg-[#eef1f6] px-3 py-2 text-xs text-gray-600 dark:bg-zinc-800 dark:text-gray-300">
            <span className="truncate">
              {replyToMessage ? `Replying to ${replyToMessage.sender.display_name}: ${replyToMessage.content}` : `Attachment: ${attachmentMeta?.file_name || attachmentUrl}`}
            </span>
            <button
              type="button"
              onClick={() => { setReplyToMessageId(null); setAttachmentUrl(''); setAttachmentMeta(null); }}
              className="ml-3 rounded-full p-1 hover:bg-black/10 dark:hover:bg-white/10"
              title="Clear composer context"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        {attachmentMeta?.mime_type.startsWith('image/') && (
          <div className="mb-3 w-40 overflow-hidden rounded-lg border border-gray-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <img src={attachmentMeta.file_url} alt={attachmentMeta.file_name} className="h-24 w-full object-cover" />
            <p className="truncate px-2 py-1 text-[11px] font-semibold text-gray-600 dark:text-gray-300">{attachmentMeta.file_name}</p>
          </div>
        )}
        <div className="flex items-center space-x-3">
        <button
          type="button"
          className="text-gray-400 hover:text-[#2c6bed] dark:text-gray-500 cursor-pointer"
          title="Add emoji"
        >
          <Smile className="h-6 w-6" />
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="text-gray-400 hover:text-[#2c6bed] dark:text-gray-500 cursor-pointer"
          title={isUploading ? 'Uploading attachment' : 'Attach file'}
        >
          <Paperclip className="h-5 w-5" />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) handleAttachmentUpload(file);
          }}
        />

        <button
          type="button"
          onClick={() => setDisappearingEnabled((value) => !value)}
          className={`${disappearingEnabled ? 'text-[#2c6bed]' : 'text-gray-400 dark:text-gray-500'} hover:text-[#2c6bed] cursor-pointer`}
          title="Toggle disappearing message"
        >
          <Timer className="h-5 w-5" />
        </button>

        <input
          type="text"
          placeholder="New Message"
          value={inputMessage}
          onChange={handleInputChange}
          className="flex-1 rounded-xl border border-gray-300 bg-[#eef1f6] py-3 px-4 text-black placeholder-gray-500 focus:border-[#2c6bed] focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:placeholder-gray-400 text-sm font-medium"
        />

        <button
          type="submit"
          disabled={(!inputMessage.trim() && !attachmentMeta && !attachmentUrl.trim()) || isUploading}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-[#2c6bed] text-white hover:bg-[#1b52c5] disabled:opacity-50 active:scale-95 transition cursor-pointer shadow-md shadow-blue-500/15"
        >
          <Send className="h-5 w-5" />
        </button>
        </div>
      </form>

      {activeConv.is_group && (
        <GroupDetailsDialog
          isOpen={isDetailsOpen}
          onClose={() => setIsDetailsOpen(false)}
          conversation={activeConv}
        />
      )}

      {!activeConv.is_group && otherMemberUser && (
        <ContactProfileDialog
          isOpen={isProfileOpen}
          onClose={() => setIsProfileOpen(false)}
          user={otherMemberUser}
        />
      )}
    </div>
  );
}
