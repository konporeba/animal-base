'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { Home, PlusCircle, FileText, Settings, MapPin, Menu, X, LogOut } from 'lucide-react';
import { UserProfile } from '@/types';

interface NavigationProps {
  userProfile: UserProfile | null;
}

export default function Navigation({ userProfile }: NavigationProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  // Detect when we're on the client
  useEffect(() => {
    setIsClient(true);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('userRole');
    router.push('/login');
  };

  // Check both userProfile and cached role to prevent navigation flash
  const isAdmin = useMemo(() => {
    if (!isClient) return false; // Don't check localStorage during SSR
    const cachedRole = localStorage.getItem('userRole');
    return userProfile?.role === 'ADMIN' || cachedRole === 'ADMIN';
  }, [userProfile, isClient]);

  const navItems = useMemo(() => {
    const items = [
      { href: '/dashboard', label: 'Panel główny', icon: Home },
      { href: '/reporting', label: 'Raporty', icon: FileText },
      { href: '/settings', label: 'Ustawienia', icon: Settings },
    ];

    // Add admin-only navigation
    if (isAdmin) {
      items.push({ href: '/locations', label: 'Lokalizacje', icon: MapPin });
    }

    return items;
  }, [isAdmin]);

  const isActive = (href: string) => {
    if (href === '/dashboard') {
      return pathname === '/dashboard' || pathname === '/';
    }
    return pathname.startsWith(href);
  };

  return (
    <nav className="landing-nav">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center py-3">
          {/* Logo/Brand */}
          <div className="flex items-center">
            <Link href="/dashboard" className="brand-mark">
              <span className="brand-logo" aria-hidden="true">
                <Image
                  src="/animal-base-sygnet-rounded.png"
                  alt="Logo AnimalBase"
                  width={40}
                  height={40}
                  className="brand-logo-image"
                  priority
                />
              </span>
              <span className="flex items-baseline">
                <span className="brand-word brand-word--accent">Animal</span>
                <span className="brand-word">Base</span>
              </span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[rgba(255,107,74,0.12)] text-[var(--color-primary)]'
                      : 'text-[var(--color-ink-soft)] hover:bg-[rgba(28,42,50,0.06)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>

          {/* Right Side - Add Animal & User Menu */}
          <div className="flex items-center gap-3">
            {/* Add Animal Button */}
            <Link
              href="/animals/new"
              className="hidden sm:inline-flex btn-primary btn-compact items-center gap-2 text-sm"
            >
              <PlusCircle className="h-4 w-4" />
              <span className="hidden lg:inline">Dodaj zwierzę</span>
              <span className="lg:hidden">Dodaj</span>
            </Link>

            {/* User Menu - Desktop */}
            <div className="hidden md:flex items-center gap-3 pl-3 border-l border-[var(--color-border)]">
              <div className="text-right">
                <div className="text-sm font-medium text-[var(--color-ink)]">
                  {userProfile?.name || userProfile?.email}
                </div>
                <div className="text-xs muted">
                  {userProfile?.role === 'ADMIN' ? 'Administrator' : 'Użytkownik'}
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-2 px-3 py-2 text-sm text-[var(--color-ink-soft)] hover:text-[var(--color-primary)] transition-colors"
                title="Wyloguj"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden inline-flex items-center justify-center p-2 rounded-lg text-[var(--color-ink)] hover:bg-[rgba(28,42,50,0.06)] transition-colors"
            >
              {isMobileMenuOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-[var(--color-border)] bg-white">
          <div className="px-4 py-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[rgba(255,107,74,0.12)] text-[var(--color-primary)]'
                      : 'text-[var(--color-ink-soft)] hover:bg-[rgba(28,42,50,0.06)]'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {item.label}
                </Link>
              );
            })}

            {/* Add Animal - Mobile */}
            <Link
              href="/animals/new"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-3 px-4 py-3 btn-primary text-sm font-medium"
            >
              <PlusCircle className="h-5 w-5" />
              Dodaj zwierzę
            </Link>

            {/* User Info & Logout - Mobile */}
            <div className="pt-3 mt-3 border-t border-[var(--color-border)]">
              <div className="px-4 py-2">
                <div className="text-sm font-medium text-[var(--color-ink)]">
                  {userProfile?.name || userProfile?.email}
                </div>
                <div className="text-xs muted">
                  {userProfile?.role === 'ADMIN' ? 'Administrator' : 'Użytkownik'}
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-[var(--color-primary)] hover:bg-[rgba(255,107,74,0.08)] rounded-lg transition-colors"
              >
                <LogOut className="h-5 w-5" />
                Wyloguj
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
