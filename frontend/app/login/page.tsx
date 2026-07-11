'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import api from '../../services/api';
import { useAuthStore } from '../../store/useAuthStore';
import { Lock, Phone } from 'lucide-react';

const loginSchema = z.object({
  phone_number: z.string().min(3, 'Enter a phone number or username'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormValues) => {
    setIsLoading(true);
    setError(null);

    try {
      // 1. Post to login
      const res = await api.post(
        `/auth/login?phone_number=${encodeURIComponent(data.phone_number)}&password=${encodeURIComponent(data.password)}`
      );

      // 2. Zustand store handles login, token save, and me fetch
      await login(res.data.access_token);
      router.push('/');
    } catch (err: any) {
      setError(
                err.response?.data?.detail || 'Invalid phone number, username, or password. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f0f2f5] p-4 dark:bg-[#0a0a0a]">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl dark:bg-[#1d1f23] border border-gray-100 dark:border-zinc-800">
        <div className="mb-8 flex flex-col items-center">
          {/* Signal Logo Emblem */}
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#2c6bed] text-white shadow-lg shadow-blue-500/20">
            <svg viewBox="0 0 24 24" className="h-10 w-10 fill-current">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 .76v2.33c2.93.42 5.15 2.64 5.57 5.57h2.33c-.45-4.16-3.74-7.45-7.9-7.9zM11 2.76C6.84 3.21 3.55 6.5 3.1 10.66h2.33c.42-2.93 2.64-5.15 5.57-5.57V2.76zM3.1 13.34c.45 4.16 3.74 7.45 7.9 7.9v-2.33c-2.93-.42-5.15-2.64-5.57-5.57H3.1zm9.9 5.57v2.33c4.16-.45 7.45-3.74 7.9-7.9h-2.33c-.42 2.93-2.64 5.15-5.57 5.57zM8 12c0-2.21 1.79-4 4-4s4 1.79 4 4-1.79 4-4 4-4-1.79-4-4zm4-2.5c-1.38 0-2.5 1.12-2.5 2.5s1.12 2.5 2.5 2.5 2.5-1.12 2.5-2.5-1.12-2.5-2.5-2.5z"/>
            </svg>
          </div>
          <h2 className="mt-6 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            Log in to Signal
          </h2>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Welcome back! Verify your details to connect
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-lg bg-red-50 p-4 text-sm text-red-600 dark:bg-red-950/30 dark:text-red-400 border border-red-200 dark:border-red-900/50">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Phone Number or Username
            </label>
            <div className="relative mt-1">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <Phone className="h-5 w-5 text-gray-400 dark:text-gray-500" />
              </div>
              <input
                type="tel"
                placeholder="+1234567890 or alice"
                className="block w-full rounded-xl border border-gray-300 bg-white py-3 pl-10 pr-3 text-black placeholder-gray-500 focus:border-[#2c6bed] focus:outline-none focus:ring-2 focus:ring-blue-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:placeholder-gray-400 dark:focus:border-[#2c6bed] dark:focus:ring-blue-900/30 text-sm font-medium"
                {...register('phone_number')}
              />
            </div>
            {errors.phone_number && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.phone_number.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Password
            </label>
            <div className="relative mt-1">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <Lock className="h-5 w-5 text-gray-400 dark:text-gray-500" />
              </div>
              <input
                type="password"
                placeholder="••••••••"
                className="block w-full rounded-xl border border-gray-300 bg-white py-3 pl-10 pr-3 text-black placeholder-gray-500 focus:border-[#2c6bed] focus:outline-none focus:ring-2 focus:ring-blue-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:placeholder-gray-400 dark:focus:border-[#2c6bed] dark:focus:ring-blue-900/30 text-sm font-medium"
                {...register('password')}
              />
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="flex w-full justify-center rounded-xl bg-[#2c6bed] py-3 text-sm font-semibold text-white transition hover:bg-[#1b52c5] focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 active:scale-95 disabled:opacity-50 cursor-pointer shadow-md shadow-blue-500/10"
          >
            {isLoading ? 'Logging in...' : 'Log in'}
          </button>
        </form>

        <div className="mt-8 text-center text-sm text-gray-500 dark:text-gray-400">
          New to Signal?{' '}
          <Link href="/register" className="font-semibold text-[#2c6bed] hover:underline">
            Register a new account
          </Link>
        </div>
      </div>
    </div>
  );
}
