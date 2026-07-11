import { useChatStore } from '../store/useChatStore';
import { useAuthStore } from '../store/useAuthStore';
import { useToastStore } from '../store/useToastStore';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000/api';

class SocketService {
  private socket: WebSocket | null = null;
  private reconnectTimeout: any = null;
  private reconnectAttempts = 0;
  private maxReconnectDelay = 30000;
  private token: string | null = null;

  connect(token: string) {
    this.token = token;
    this.cleanup();

    try {
      this.socket = new WebSocket(`${WS_URL}/ws?token=${token}`);

      this.socket.onopen = () => {
        this.reconnectAttempts = 0;
      };

      this.socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.handleEvent(data);
        } catch {
          useToastStore.getState().pushToast({
            kind: 'error',
            title: 'Realtime update failed',
            description: 'Received an unreadable WebSocket event.',
          });
        }
      };

      this.socket.onclose = (event) => {
        if (event.code !== 1000 && useAuthStore.getState().isAuthenticated) {
          this.scheduleReconnect();
        }
      };

      this.socket.onerror = () => undefined;
    } catch {
      this.scheduleReconnect();
    }
  }

  private handleEvent(event: any) {
    const chatStore = useChatStore.getState();

    switch (event.type) {
      case 'online_status':
        chatStore.updateUserOnlineStatus(event.user_id, event.is_online, event.last_seen);
        break;

      case 'typing':
        chatStore.setTyping(event.conversation_id, event.user_id, event.is_typing);
        break;

      case 'message':
        chatStore.addMessage(event.message);
        // Play notification chime and desktop alert if message is incoming and enabled
        if (event.message.sender_id !== useAuthStore.getState().user?.id) {
          useToastStore.getState().pushToast({
            kind: 'info',
            title: event.message.sender.display_name,
            description: event.message.content,
          });
          const soundEnabled = localStorage.getItem('notificationSounds') !== 'false';
          if (soundEnabled) {
            this.playNotificationChime();
          }
          const desktopAlerts = localStorage.getItem('desktopAlerts') === 'true';
          if (desktopAlerts) {
            this.triggerDesktopAlert(event.message);
          }
        }
        break;

      case 'delivery_receipt':
        chatStore.updateMessageReceipt(
          event.message_id, 
          event.conversation_id, 
          event.user_id, 
          'delivered'
        );
        break;

      case 'read_receipt':
        chatStore.updateConversationReadReceipts(event.conversation_id, event.user_id);
        break;

      case 'message_reaction':
        chatStore.addMessage(event.message);
        break;

      case 'group_rename':
        chatStore.renameConversation(event.conversation_id, event.name);
        break;

      default:
        break;
    }

  }

  sendMessage(
    conversationId: number,
    content: string,
    options?: {
      reply_to_message_id?: number;
      attachment_url?: string;
      attachment_name?: string;
      attachment_mime_type?: string;
      attachment_size?: number;
      disappears_in_seconds?: number;
    }
  ) {
    this.send({
      type: 'message',
      conversation_id: conversationId,
      content,
      ...options,
    });
  }

  sendReaction(messageId: number, emoji: string) {
    this.send({
      type: 'reaction',
      message_id: messageId,
      emoji,
    });
  }

  sendTyping(conversationId: number, isTyping: boolean) {
    this.send({
      type: 'typing',
      conversation_id: conversationId,
      is_typing: isTyping,
    });
  }

  sendRead(conversationId: number) {
    this.send({
      type: 'read',
      conversation_id: conversationId,
    });
  }

  private send(payload: any) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(payload));
    } else {
      useToastStore.getState().pushToast({
        kind: 'error',
        title: 'Not connected',
        description: 'Realtime connection is still reconnecting.',
      });
    }
  }

  private scheduleReconnect() {
    if (this.reconnectTimeout) return;

    this.reconnectAttempts++;
    // Exponential backoff
    const delay = Math.min(
      Math.pow(2, this.reconnectAttempts) * 1000 + Math.random() * 1000,
      this.maxReconnectDelay
    );

    this.reconnectTimeout = setTimeout(() => {
      this.reconnectTimeout = null;
      if (this.token) {
        this.connect(this.token);
      }
    }, delay);
  }

  disconnect() {
    this.token = null;
    this.cleanup();
    if (this.socket) {
      this.socket.close(1000, 'Normal Closure');
      this.socket = null;
    }
  }

  private cleanup() {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
  }

  private playNotificationChime() {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5 note
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.1); // A5 note
      
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
      
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.3);
    } catch {
      return;
    }
  }

  private triggerDesktopAlert(msg: any) {
    try {
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        if (document.hidden) {
          new Notification(msg.sender.display_name, {
            body: msg.content,
            icon: msg.sender.avatar_url || undefined
          });
        }
      }
    } catch {
      return;
    }
  }
}

export const socketService = new SocketService();
export default socketService;
