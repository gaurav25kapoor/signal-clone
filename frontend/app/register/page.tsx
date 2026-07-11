'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import api from '../../services/api';
import { useAuthStore } from '../../store/useAuthStore';
import { Lock, Phone, User, Tag, KeyRound } from 'lucide-react';

const registerSchema = z.object({
  phone_number: z.string().min(10, 'Phone number must be at least 10 digits'),
  display_name: z.string().min(2, 'Display name must be at least 2 characters'),
  username: z.string().optional(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const { login } = useAuthStore();
  const [step, setStep] = useState<1 | 2>(1);
  const [formData, setFormData] = useState<RegisterFormValues | null>(null);
  const [otp, setOtp] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmitStep1 = (data: RegisterFormValues) => {
    setFormData(data);
    setError(null);
    setStep(2); // Go to mock OTP step
  };

  const handleVerifyOtpAndRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData) return;
    if (otp !== '123456') {
      setError('Invalid OTP code. Try using code: 123456');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // 1. Verify OTP via API (mock)
      await api.post('/auth/verify-otp', {
        phone_number: formData.phone_number,
        otp: otp,
      });

      // 2. Register user
      await api.post('/auth/register', {
        phone_number: formData.phone_number,
        display_name: formData.display_name,
        username: formData.username || undefined,
        password: formData.password,
        avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(formData.display_name)}`
      });

      // 3. Login to get token and load session
      const loginRes = await api.post(
        `/auth/login?phone_number=${encodeURIComponent(formData.phone_number)}&password=${encodeURIComponent(formData.password)}`
      );

      await login(loginRes.data.access_token);
      router.push('/');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Registration failed. Please check your details.');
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
            Create Signal Account
          </h2>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Set up your secure messaging profile
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-lg bg-red-50 p-4 text-sm text-red-600 dark:bg-red-950/30 dark:text-red-400 border border-red-200 dark:border-red-900/50">
            {error}
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleSubmit(onSubmitStep1)} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Phone Number
              </label>
              <div className="relative mt-1">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Phone className="h-5 w-5 text-gray-400 dark:text-gray-500" />
                </div>
                <input
                  type="tel"
                  placeholder="+1234567890"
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
                Display Name
              </label>
              <div className="relative mt-1">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <User className="h-5 w-5 text-gray-400 dark:text-gray-500" />
                </div>
                <input
                  type="text"
                  placeholder="Alice Vance"
                  className="block w-full rounded-xl border border-gray-300 bg-white py-3 pl-10 pr-3 text-black placeholder-gray-500 focus:border-[#2c6bed] focus:outline-none focus:ring-2 focus:ring-blue-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:placeholder-gray-400 dark:focus:border-[#2c6bed] dark:focus:ring-blue-900/30 text-sm font-medium"
                  {...register('display_name')}
                />
              </div>
              {errors.display_name && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.display_name.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Username <span className="text-gray-400 dark:text-gray-500">(Optional)</span>
              </label>
              <div className="relative mt-1">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Tag className="h-5 w-5 text-gray-400 dark:text-gray-500" />
                </div>
                <input
                  type="text"
                  placeholder="alice"
                  className="block w-full rounded-xl border border-gray-300 bg-white py-3 pl-10 pr-3 text-black placeholder-gray-500 focus:border-[#2c6bed] focus:outline-none focus:ring-2 focus:ring-blue-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:placeholder-gray-400 dark:focus:border-[#2c6bed] dark:focus:ring-blue-900/30 text-sm font-medium"
                  {...register('username')}
                />
              </div>
              {errors.username && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.username.message}</p>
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
              className="mt-2 flex w-full justify-center rounded-xl bg-[#2c6bed] py-3 text-sm font-semibold text-white transition hover:bg-[#1b52c5] focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 active:scale-95 cursor-pointer shadow-md shadow-blue-500/10"
            >
              Continue
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtpAndRegister} className="space-y-6">
            <div className="text-center">
              <p className="text-sm text-gray-600 dark:text-gray-300">
                We've simulated sending a verification code to
              </p>
              <p className="mt-1 text-sm font-bold text-gray-900 dark:text-white">
                {formData?.phone_number}
              </p>
              <div className="mt-2 inline-block rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950/40 dark:text-blue-400">
                Enter the mock verification code: <code className="font-bold underline">123456</code>
              </div>
            </div>

            <div>
              <label className="block text-center text-sm font-medium text-gray-700 dark:text-gray-300">
                Verification Code (OTP)
              </label>
              <div className="relative mt-2 flex justify-center">
                <div className="relative w-48">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                    <KeyRound className="h-5 w-5 text-gray-400 dark:text-gray-500" />
                  </div>
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="123456"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    className="block w-full rounded-xl border border-gray-300 bg-white py-3 pl-10 pr-3 text-center text-black placeholder-gray-500 focus:border-[#2c6bed] focus:outline-none focus:ring-2 focus:ring-blue-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:placeholder-gray-400 dark:focus:border-[#2c6bed] dark:focus:ring-blue-900/30 text-lg font-bold tracking-widest"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col space-y-3">
              <button
                type="submit"
                disabled={isLoading}
                className="flex w-full justify-center rounded-xl bg-[#2c6bed] py-3 text-sm font-semibold text-white transition hover:bg-[#1b52c5] focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 active:scale-95 disabled:opacity-50 cursor-pointer shadow-md shadow-blue-500/10"
              >
                {isLoading ? 'Registering...' : 'Verify & Register'}
              </button>

              <button
                type="button"
                onClick={() => setStep(1)}
                className="flex w-full justify-center rounded-xl border border-gray-300 bg-transparent py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 focus:outline-none dark:border-zinc-700 dark:text-gray-300 dark:hover:bg-zinc-800 cursor-pointer"
              >
                Back to details
              </button>
            </div>
          </form>
        )}

        <div className="mt-8 text-center text-sm text-gray-500 dark:text-gray-400">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-[#2c6bed] hover:underline">
            Login here
          </Link>
        </div>
      </div>
    </div>
  );
}
