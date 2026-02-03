// src/app/login/page.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        const { error } = await res.json();
        throw new Error(error || 'Logowanie nie powiodło się');
      }

      const { token } = await res.json();
      // In a real app, you'd store the token securely, e.g., in localStorage or a cookie
      localStorage.setItem('authToken', token);

      router.push('/dashboard'); // Redirect to dashboard on successful login
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className='page-shell flex items-center justify-center px-4 sm:px-6 py-8'>
      <div className='w-full max-w-md p-8 space-y-6 auth-card animate-fade-up'>
        <h1 className='text-2xl font-semibold text-center'>
          Logowanie do AnimalBase
        </h1>
        <form className='space-y-6' onSubmit={handleSubmit}>
          <div>
            <label htmlFor='email' className='block text-sm font-medium muted'>
              Email
            </label>
            <input
              id='email'
              name='email'
              type='email'
              autoComplete='email'
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className='mt-1 input-field'
            />
          </div>
          <div>
            <label
              htmlFor='password'
              className='block text-sm font-medium muted'
            >
              Hasło
            </label>
            <input
              id='password'
              name='password'
              type='password'
              autoComplete='current-password'
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className='mt-1 input-field'
            />
          </div>
          {error && <p className='text-sm text-red-600'>{error}</p>}
          <div>
            <button
              type='submit'
              disabled={isLoading}
              className='btn-primary btn-compact inline-flex items-center text-sm gap-2 w-full disabled:opacity-60 disabled:cursor-not-allowed'
            >
              {isLoading ? 'Logowanie...' : 'Zaloguj się'}
            </button>
          </div>
        </form>
        <p className='text-sm text-center muted'>
          Nie masz konta?{' '}
          <Link href='/register' className='btn-ghost'>
            Zarejestruj się
          </Link>
        </p>
      </div>
    </div>
  );
}
