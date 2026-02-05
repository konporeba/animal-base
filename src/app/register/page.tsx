// src/app/register/page.tsx
'use client';

import { useState, type SVGProps } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function RegisterPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isConfirmPasswordVisible, setIsConfirmPasswordVisible] =
    useState(false);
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
            <div className='relative'>
              <input
                id='password'
                name='password'
                type={isPasswordVisible ? 'text' : 'password'}
                autoComplete='new-password'
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className='mt-1 input-field pr-10'
              />
              <button
                type='button'
                onClick={() => setIsPasswordVisible((prev) => !prev)}
                aria-label={isPasswordVisible ? 'Ukryj hasło' : 'Pokaż hasło'}
                aria-pressed={isPasswordVisible}
                className='absolute inset-y-0 right-0 flex items-center pr-3 text-[color:var(--color-ink-soft)] hover:text-[color:var(--color-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[color:var(--color-surface)]'
              >
                {isPasswordVisible ? (
                  <EyeOpenIcon className='h-5 w-5' aria-hidden='true' />
                ) : (
                  <EyeClosedIcon className='h-5 w-5' aria-hidden='true' />
                )}
              </button>
            </div>
          </div>
          <div>
            <label
              htmlFor='confirmPassword'
              className='block text-sm font-medium muted'
            >
              Potwierdź hasło
            </label>
            <div className='relative'>
              <input
                id='confirmPassword'
                name='confirmPassword'
                type={isConfirmPasswordVisible ? 'text' : 'password'}
                autoComplete='new-password'
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className='mt-1 input-field pr-10'
              />
              <button
                type='button'
                onClick={() => setIsConfirmPasswordVisible((prev) => !prev)}
                aria-label={
                  isConfirmPasswordVisible ? 'Ukryj hasło' : 'Pokaż hasło'
                }
                aria-pressed={isConfirmPasswordVisible}
                className='absolute inset-y-0 right-0 flex items-center pr-3 text-[color:var(--color-ink-soft)] hover:text-[color:var(--color-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[color:var(--color-surface)]'
              >
                {isConfirmPasswordVisible ? (
                  <EyeOpenIcon className='h-5 w-5' aria-hidden='true' />
                ) : (
                  <EyeClosedIcon className='h-5 w-5' aria-hidden='true' />
                )}
              </button>
            </div>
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

function EyeOpenIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' {...props}>
      <path
        d='M1.5 12s4-7.5 10.5-7.5S22.5 12 22.5 12s-4 7.5-10.5 7.5S1.5 12 1.5 12Z'
        strokeWidth='1.6'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <circle cx='12' cy='12' r='3.5' strokeWidth='1.6' />
    </svg>
  );
}

function EyeClosedIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' {...props}>
      <path
        d='M2.5 12s3.8 6 9.5 6 9.5-6 9.5-6'
        strokeWidth='1.6'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <path
        d='M7 14.5l-1.5 2.5'
        strokeWidth='1.6'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <path
        d='M12 15.5v2.8'
        strokeWidth='1.6'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <path
        d='M17 14.5l1.5 2.5'
        strokeWidth='1.6'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
    </svg>
  );
}


function EyeOffIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' {...props}>
      <path
        d='M3.5 5.5l17 13'
        strokeWidth='1.6'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <path
        d='M4.5 8.5C2.7 10.5 1.5 12 1.5 12s4 7.5 10.5 7.5c2.3 0 4.3-.6 6-1.5'
        strokeWidth='1.6'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <path
        d='M9.2 9.4A3.5 3.5 0 0 1 14.6 14.8'
        strokeWidth='1.6'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <path
        d='M14.8 9.2A3.5 3.5 0 0 0 9.4 14.6'
        strokeWidth='1.6'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
    </svg>
  );
}
