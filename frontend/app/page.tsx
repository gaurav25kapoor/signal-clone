'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '../store/useAuthStore';
import Sidebar from '../components/sidebar';
import ChatList from '../components/chat-list';
import ChatWindow from '../components/chat-window';
import { useChatStore } from '../store/useChatStore';
import { useToastStore } from '../store/useToastStore';
import LoginPage from './login/page';

export default function DashboardPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuthStore();
  const { setActiveConversationId } = useChatStore();
  const { pushToast } = useToastStore();

  useEffect(() => {
    if (!isLoading && !isAuthenticated && window.location.pathname !== '/') {
      router.replace('/login');
    }
  }, [isAuthenticated, isLoading, router]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';
      if (event.key === '/' && !isTyping) {
        event.preventDefault();
        document.getElementById('conversation-search')?.focus();
      }
      if (event.key === 'Escape') {
        setActiveConversationId(null);
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        document.getElementById('conversation-search')?.focus();
        pushToast({ kind: 'info', title: 'Search focused', description: 'Type to filter chats and contacts.' });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pushToast, setActiveConversationId]);

  if (isLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-white text-black dark:bg-[#121212] dark:text-white">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-solid border-[#2c6bed] border-t-transparent"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return (
    <main className="flex h-screen w-screen overflow-hidden bg-white dark:bg-[#121212]">
      {/* 1. Navigation Sidebar */}
      <Sidebar />

      {/* 2. Active Conversations List */}
      <ChatList />

      {/* 3. Messaging Chat Pane */}
      <ChatWindow />
    </main>
  );
}
