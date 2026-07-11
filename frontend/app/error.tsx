'use client';

import React, { useEffect } from 'react';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorBoundary({ error, reset }: ErrorProps) {
  useEffect(() => {
    console.error('Next.js Client Runtime Error:', error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f0f2f5] p-6 text-center dark:bg-[#0a0a0a]">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-100 dark:bg-red-950/30 text-red-600 dark:text-red-400 mb-6 shadow-md border border-red-200 dark:border-red-900/50">
        <span className="text-xl font-bold font-mono">!</span>
      </div>
      <h2 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
        Something went wrong!
      </h2>
      <p className="mt-2 text-sm text-gray-500 dark:text-gray-400 max-w-sm">
        An unexpected application error occurred. You can attempt to retry the failed action or refresh the session.
      </p>
      <div className="mt-6 flex space-x-4">
        <button
          onClick={() => reset()}
          className="rounded-xl bg-[#2c6bed] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-500/10 hover:bg-[#1b52c5] transition cursor-pointer"
        >
          Try again
        </button>
        <button
          onClick={() => window.location.reload()}
          className="rounded-xl border border-gray-300 dark:border-zinc-700 bg-transparent px-5 py-2.5 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-800 transition cursor-pointer"
        >
          Refresh Page
        </button>
      </div>
    </div>
  );
}
