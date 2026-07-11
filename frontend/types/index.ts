export interface User {
  id: number;
  phone_number: string;
  username: string | null;
  display_name: string;
  avatar_url: string | null;
  is_online: boolean;
  last_seen: string | null;
  created_at: string;
}

export interface UserSettings {
  user_id: number;
  theme: 'light' | 'dark' | 'system';
  read_receipts: boolean;
  screen_lock: boolean;
  typing_indicators: boolean;
  desktop_notifications: boolean;
  notification_sounds: boolean;
  disappearing_messages_seconds: number | null;
  created_at: string;
  updated_at: string;
}

export type MessageStatusType = 'sent' | 'delivered' | 'read';

export interface MessageStatus {
  user_id: number;
  status: MessageStatusType;
  updated_at: string;
}

export interface Attachment {
  id: number;
  file_name: string;
  file_url: string;
  mime_type: string;
  file_size: number;
  created_at: string;
}

export interface MessageReaction {
  id: number;
  user_id: number;
  emoji: string;
  created_at: string;
  user?: User;
}

export interface ReplyReference {
  id: number;
  message_id: number;
  reply_to_message_id: number;
  created_at: string;
}

export interface QuotedMessage {
  id: number;
  sender_id: number;
  content: string;
  created_at: string;
  sender: User;
}

export interface Message {
  id: number;
  conversation_id: number;
  sender_id: number;
  content: string;
  message_type: 'text' | 'attachment' | 'system';
  is_deleted: boolean;
  disappears_at: string | null;
  created_at: string;
  sender: User;
  statuses: MessageStatus[];
  attachments: Attachment[];
  reactions: MessageReaction[];
  reply: ReplyReference | null;
  reply_to_message: QuotedMessage | null;
}

export interface ConversationMember {
  conversation_id: number;
  user_id: number;
  is_admin: boolean;
  is_pinned: boolean;
  joined_at: string;
  user: User;
}

export interface Conversation {
  id: number;
  name: string | null;
  is_group: boolean;
  avatar_url: string | null;
  description: string | null;
  created_at: string;
  members: ConversationMember[];
  last_message: Message | null;
  unread_count: number;
}
