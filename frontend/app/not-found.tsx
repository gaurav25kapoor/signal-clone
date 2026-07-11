'use client';

import React from 'react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f0f2f5] p-6 text-center dark:bg-[#0a0a0a]">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-200 dark:bg-zinc-800 text-gray-500 dark:text-gray-400 mb-6 shadow-md">
        <span className="text-xl font-bold font-mono">404</span>
      </div>
      <h2 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
        Page Not Found
      </h2>
      <p className="mt-2 text-sm text-gray-500 dark:text-gray-400 max-w-xs">
        The link you followed may be broken or the page may have been removed.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-xl bg-[#2c6bed] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-500/10 hover:bg-[#1b52c5] transition"
      >
        Go back home
      </Link>
    </div>
  );
}
