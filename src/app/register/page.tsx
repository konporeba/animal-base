// src/app/register/page.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function RegisterPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    if (password !== confirmPassword) {
      setError('Hasla nie sa zgodne');
      setIsLoading(false);
      return;
    }

    try {
      const registerRes = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      if (!registerRes.ok) {
        const { error } = await registerRes.json();
        throw new Error(error || 'Rejestracja nie powiodla sie');
      }

      const loginRes = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      if (!loginRes.ok) {
        const { error } = await loginRes.json();
        throw new Error(
          error || 'Rejestracja zakończona, ale logowanie nie powiodło się',
        );
      }

      const { token } = await loginRes.json();
      localStorage.setItem('authToken', token);
      router.push('/dashboard');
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
          Rejestracja AnimalBase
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
              autoComplete='new-password'
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className='mt-1 input-field'
            />
          </div>
          <div>
            <label
              htmlFor='confirmPassword'
              className='block text-sm font-medium muted'
            >
              Potwierdź hasło
            </label>
            <input
              id='confirmPassword'
              name='confirmPassword'
              type='password'
              autoComplete='new-password'
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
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
              {isLoading ? 'Rejestracja...' : 'Zarejestruj się'}
            </button>
          </div>
        </form>
        <p className='text-sm text-center muted'>
          Masz już konto?{' '}
          <Link href='/login' className='btn-ghost'>
            Zaloguj się
          </Link>
        </p>
      </div>
    </div>
  );
}
