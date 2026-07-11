import { create } from 'zustand';
import { Conversation, Message, User, MessageStatusType } from '../types';

interface ChatState {
  conversations: Conversation[];
  activeConversationId: number | null;
  messages: Message[];
  contacts: User[];
  typingStates: Record<number, Record<number, boolean>>; // convId -> { userId -> isTyping }
  
  setConversations: (conversations: Conversation[]) => void;
  addConversation: (conversation: Conversation) => void;
  setActiveConversationId: (id: number | null) => void;
  setMessages: (messages: Message[]) => void;
  addMessage: (message: Message) => void;
  setContacts: (contacts: User[]) => void;
  setTyping: (conversationId: number, userId: number, isTyping: boolean) => void;
  updateMessageReceipt: (messageId: number, conversationId: number, userId: number, status: MessageStatusType) => void;
  updateConversationReadReceipts: (conversationId: number, userId: number) => void;
  updateUserOnlineStatus: (userId: number, isOnline: boolean, lastSeen: string | null) => void;
  renameConversation: (conversationId: number, name: string) => void;
  purgeExpiredMessages: () => void;
}

export const useChatStore = create<ChatState>((set) => ({
  conversations: [],
  activeConversationId: null,
  messages: [],
  contacts: [],
  typingStates: {},

  setConversations: (conversations) => set({ conversations: conversations.map(removeExpiredPreview) }),

  renameConversation: (conversationId, name) => set((state) => {
    const updatedConversations = state.conversations.map((conv) => {
      if (conv.id === conversationId) {
        return { ...conv, name };
      }
      return conv;
    });
    return { conversations: updatedConversations };
  }),

  
  addConversation: (conversation) => set((state) => {
    // Avoid duplicates
    if (state.conversations.some((c) => c.id === conversation.id)) {
      return {};
    }
    return { conversations: [conversation, ...state.conversations] };
  }),

  setActiveConversationId: (id) => set({ activeConversationId: id, messages: [] }),

  setMessages: (messages) => set({ messages: messages.filter(isMessageActive) }),

  addMessage: (message) => set((state) => {
    // Append to messages if it matches active conversation
    if (!isMessageActive(message)) {
      return {};
    }

    const isForActive = state.activeConversationId === message.conversation_id;
    const newMessages = isForActive 
      ? [...state.messages.filter(m => m.id !== message.id), message].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
      : state.messages;

    // Update the conversation's last message and move it to top
    const updatedConversations = state.conversations.map((conv) => {
      if (conv.id === message.conversation_id) {
        return {
          ...conv,
          last_message: message,
          unread_count: isForActive ? 0 : conv.unread_count + 1
        };
      }
      return conv;
    }).sort((a, b) => {
      const aTime = a.last_message ? new Date(a.last_message.created_at).getTime() : new Date(a.created_at).getTime();
      const bTime = b.last_message ? new Date(b.last_message.created_at).getTime() : new Date(b.created_at).getTime();
      return bTime - aTime;
    });

    return {
      messages: newMessages,
      conversations: updatedConversations
    };
  }),

  setContacts: (contacts) => set({ contacts }),

  setTyping: (conversationId, userId, isTyping) => set((state) => {
    const convTyping = state.typingStates[conversationId] || {};
    return {
      typingStates: {
        ...state.typingStates,
        [conversationId]: {
          ...convTyping,
          [userId]: isTyping
        }
      }
    };
  }),

  updateMessageReceipt: (messageId, conversationId, userId, status) => set((state) => {
    // 1. Update the receipt status inside the current messages log
    const updatedMessages = state.messages.map((msg) => {
      if (msg.id === messageId) {
        const statuses = msg.statuses.filter((s) => s.user_id !== userId);
        statuses.push({
          user_id: userId,
          status,
          updated_at: new Date().toISOString()
        });
        return { ...msg, statuses };
      }
      return msg;
    });

    // 2. Update status inside the last message of the conversation
    const updatedConversations = state.conversations.map((conv) => {
      if (conv.id === conversationId && conv.last_message && conv.last_message.id === messageId) {
        const statuses = conv.last_message.statuses.filter((s) => s.user_id !== userId);
        statuses.push({
          user_id: userId,
          status,
          updated_at: new Date().toISOString()
        });
        return {
          ...conv,
          last_message: {
            ...conv.last_message,
            statuses
          }
        };
      }
      return conv;
    });

    return {
      messages: updatedMessages,
      conversations: updatedConversations
    };
  }),

  updateConversationReadReceipts: (conversationId, userId) => set((state) => {
    // 1. Mark all messages from other senders as read in messages log
    const updatedMessages = state.messages.map((msg) => {
      if (msg.conversation_id === conversationId && msg.sender_id !== userId) {
        const statuses = msg.statuses.map((s) => {
          if (s.user_id === userId) {
            return { ...s, status: 'read' as MessageStatusType, updated_at: new Date().toISOString() };
          }
          return s;
        });
        // Ensure user status is added if not present
        if (!statuses.some((s) => s.user_id === userId)) {
          statuses.push({
            user_id: userId,
            status: 'read',
            updated_at: new Date().toISOString()
          });
        }
        return { ...msg, statuses };
      }
      return msg;
    });

    // 2. Also update last_message status in the conversations list
    const updatedConversations = state.conversations.map((conv) => {
      if (conv.id === conversationId) {
        let updatedLastMessage = conv.last_message;
        if (updatedLastMessage && updatedLastMessage.sender_id !== userId) {
          const statuses = updatedLastMessage.statuses.map((s) => {
            if (s.user_id === userId) {
              return { ...s, status: 'read' as MessageStatusType, updated_at: new Date().toISOString() };
            }
            return s;
          });
          if (!statuses.some((s) => s.user_id === userId)) {
            statuses.push({
              user_id: userId,
              status: 'read',
              updated_at: new Date().toISOString()
            });
          }
          updatedLastMessage = { ...updatedLastMessage, statuses };
        }
        return {
          ...conv,
          unread_count: conv.id === state.activeConversationId ? 0 : conv.unread_count,
          last_message: updatedLastMessage
        };
      }
      return conv;
    });

    return {
      messages: updatedMessages,
      conversations: updatedConversations
    };
  }),

  updateUserOnlineStatus: (userId, isOnline, lastSeen) => set((state) => {
    // Update online indicators inside:
    // 1. Contacts list
    const updatedContacts = state.contacts.map((contact) => {
      if (contact.id === userId) {
        return { ...contact, is_online: isOnline, last_seen: lastSeen };
      }
      return contact;
    });

    // 2. Conversation members
    const updatedConversations = state.conversations.map((conv) => {
      const updatedMembers = conv.members.map((member) => {
        if (member.user_id === userId) {
          return {
            ...member,
            user: { ...member.user, is_online: isOnline, last_seen: lastSeen }
          };
        }
        return member;
      });
      return { ...conv, members: updatedMembers };
    });

    return {
      contacts: updatedContacts,
      conversations: updatedConversations
    };
  }),

  purgeExpiredMessages: () => set((state) => ({
    messages: state.messages.filter(isMessageActive),
    conversations: state.conversations.map(removeExpiredPreview),
  })),
}));

function isMessageActive(message: Message) {
  return !message.disappears_at || new Date(message.disappears_at).getTime() > Date.now();
}

function removeExpiredPreview(conversation: Conversation) {
  if (!conversation.last_message || isMessageActive(conversation.last_message)) {
    return conversation;
  }
  return {
    ...conversation,
    last_message: null,
    unread_count: 0,
  };
}
