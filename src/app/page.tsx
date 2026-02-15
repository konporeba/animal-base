// src/app/page.tsx
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ClipboardCheck,
  HeartHandshake,
  LogIn,
  MapPin,
  PawPrint,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserPlus,
} from 'lucide-react';

const features = [
  {
    title: 'Rejestracja Zwierząt',
    description:
      'Dodawaj nowe zgłoszenia w kilka chwil, z pełnymi danymi i historią pochodzenia.',
    icon: ClipboardCheck,
  },
  {
    title: 'Zdrowie i Leczenie',
    description:
      'Wszystkie informacje o wizytach, zabiegach i profilaktyce w jednej kartotece.',
    icon: Stethoscope,
  },
  {
    title: 'Historia i Lokalizacja',
    description:
      'Śledź miejsca pobytu, opiekunów i kluczowe notatki dostępne dla całego zespołu.',
    icon: MapPin,
  },
  {
    title: 'Proces Adopcji',
    description:
      'Prowadź adopcję od pierwszego kontaktu z pełną dokumentacją i wsparciem.',
    icon: HeartHandshake,
  },
];

const steps = [
  {
    title: 'Rejestracja Zwierzęcia',
    description:
      'Dodaj podstawowe informacje, zdjęcia i od razu utwórz kompletną kartotekę.',
  },
  {
    title: 'Opieka i Leczenie',
    description:
      'Monitoruj zdrowie, zabiegi i dokumenty w jednym, zawsze aktualnym miejscu.',
  },
  {
    title: 'Adopcja i Wsparcie',
    description:
      'Prowadź cały proces adopcyjny, notatki i dalszy kontakt z opiekunami.',
  },
];

const heroImages = [
  { src: '/1.jpg', alt: 'Zwierzęta w opiece — fotografia 1' },
  { src: '/2.jpg', alt: 'Zwierzęta w opiece — fotografia 2' },
  { src: '/3.jpg', alt: 'Zwierzęta w opiece — fotografia 3' },
  { src: '/4.jpg', alt: 'Zwierzęta w opiece — fotografia 4' },
];

export default function HomePage() {
  const [heroIndex, setHeroIndex] = useState(0);

  useEffect(() => {
    heroImages.forEach((image) => {
      const preload = new window.Image();
      preload.src = image.src;
    });

    const interval = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroImages.length);
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className='landing-shell'>
      <header className='landing-nav'>
        <div className='max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3'>
          <Link href='/' className='brand-mark'>
            <span className='brand-logo' aria-hidden='true'>
              <Image
                src='/animal-base-sygnet.png'
                alt='Logo AnimalBase'
                width={40}
                height={40}
                className='brand-logo-image'
                priority
              />
            </span>
            <span className='flex items-baseline'>
              <span className='brand-word brand-word--accent'>Animal</span>
              <span className='brand-word'>Base</span>
            </span>
          </Link>
          <div className='flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-4 w-full sm:w-auto'>
            <Link
              href='/login'
              className='btn-primary btn-compact inline-flex items-center text-sm gap-2 w-full sm:w-auto justify-center'
            >
              <LogIn className='h-4 w-4' aria-hidden='true' />
              Zaloguj się
            </Link>
            <Link
              href='/register'
              className='btn-outline btn-compact inline-flex items-center text-sm gap-2 w-full sm:w-auto justify-center'
            >
              <UserPlus className='h-4 w-4' aria-hidden='true' />
              Załóż konto
            </Link>
          </div>
        </div>
      </header>

      <main className='landing-main'>
        <section className='hero-section' id='top'>
          <div className='max-w-6xl mx-auto px-4 sm:px-6 grid lg:grid-cols-[1.1fr_0.9fr] gap-10 items-center'>
            <div className='space-y-6'>
              <div className='chip' suppressHydrationWarning>
                <span aria-hidden='true'>🐾</span>
                Nowoczesny panel dla fundacji i domów tymczasowych
              </div>
              <h1 className='hero-title'>
                Wszystko o zwierzętach w jednym systemie.
              </h1>
              <p className='hero-subtitle'>
                Koniec z chaosem w dokumentach i rozproszonymi informacjami.
                AnimalBase porządkuje kartoteki zwierząt, dzięki czemu cały
                zespół pracuje na tych samych, aktualnych danych i może szybciej
                zapewnić zwierzętom właściwą opiekę.
              </p>
              <div className='hero-highlights'>
                <div className='hero-pill'>
                  <ShieldCheck className='h-4 w-4' aria-hidden='true' />
                  Bezpieczeństwo
                </div>
                <div className='hero-pill'>
                  <Sparkles className='h-4 w-4' aria-hidden='true' />
                  Automatyzacja
                </div>
                <div className='hero-pill'>
                  <PawPrint className='h-4 w-4' aria-hidden='true' />
                  Centralizacja
                </div>
                <div className='hero-pill'>
                  <ClipboardCheck className='h-4 w-4' aria-hidden='true' />
                  Kartoteka
                </div>
              </div>

            </div>

            <div className='hero-media'>
              {heroImages.map((image, index) => (
                <div
                  key={image.src}
                  className={`hero-slide ${index === heroIndex ? 'is-active' : ''}`}
                >
                  <Image
                    src={image.src}
                    alt={image.alt}
                    fill
                    sizes='(max-width: 1024px) 100vw, 50vw'
                    className='hero-slide-image'
                    priority={index === 0}
                  />
                </div>
              ))}
              <div className='hero-overlay'>
                <p>Rejestracja • Opieka • Adopcja</p>
                <span>
                  Każdy etap pod kontrolą. Każde zwierzę zaopiekowane.
                </span>
              </div>
              <div className='floating-tag tag-one' suppressHydrationWarning>
                🐶 Zwierzak trafia pod opiekę!
              </div>
              <div className='floating-tag tag-two' suppressHydrationWarning>
                🐱 Nowy dom znaleziony!
              </div>
              <div className='floating-orb orb-two'></div>
            </div>
          </div>
        </section>

        <section className='section-shell' id='about'>
          <div className='max-w-6xl mx-auto px-4 sm:px-6 space-y-10'>
            <div className='grid lg:grid-cols-[1.1fr_0.9fr] gap-10 items-start'>
              <div className='space-y-4'>
                <p className='section-kicker'>O nas</p>
                <h2 className='section-title'>
                  Ułatwiamy codzienną opiekę nad zwierzętami.
                </h2>
                <p className='section-text'>
                  AnimalBase wspiera fundacje, wolontariuszy i domy tymczasowe w
                  codziennej pracy. Zamiast arkuszy, notatek i rozproszonych
                  informacji otrzymujesz jeden, przejrzysty system do zarządzania
                  danymi, dokumentami, zdjęciami i historią zdrowia każdego
                  zwierzęcia. To ułatwia współpracę zespołu, przyspiesza decyzje i
                  pozwala skupić się na tym, co najważniejsze — realnej pomocy.
                </p>
              </div>
              <div className='glass-panel glass-panel-offset'>
                <h3>Dlaczego to działa?</h3>
                <ul>
                  <li>✅ Jedna, spójna historia każdego zwierzęcia.</li>
                  <li>✅ Natychmiastowy dostęp do potrzebnych informacji</li>
                  <li>✅ Mniej papierologii, więcej czasu na opiekę.</li>
                </ul>
                <div className='mini-banner' suppressHydrationWarning>
                  <span>💛</span>
                  Technologia w służbie zwierzętom.
                </div>
              </div>
            </div>
            <div className='steps-grid'>
              {steps.map((step) => (
                <div key={step.title} className='step-card'>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className='section-shell section-accent section-flush' id='features'>
          <div className='max-w-6xl mx-auto px-4 sm:px-6'>
            <p className='section-kicker'>Serwis</p>
            <h2 className='section-title'>
              Najważniejsze moduły w jednym, spójnym systemie.
            </h2>
            <div className='feature-grid'>
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div key={feature.title} className='feature-card'>
                    <span className='icon-ring'>
                      <Icon className='h-5 w-5' aria-hidden='true' />
                    </span>
                    <h3>{feature.title}</h3>
                    <p>{feature.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className='landing-footer'>
        <div className='max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-3 text-center sm:text-left'>
          <div className='footer-brand order-1 sm:order-none'>
            <span className='brand-logo' aria-hidden='true'>
              <Image
                src='/animal-base-sygnet.png'
                alt='Logo AnimalBase'
                width={32}
                height={32}
                className='brand-logo-image'
              />
            </span>
            <span className='flex items-baseline'>
              <span className='brand-word brand-word--accent'>Animal</span>
              <span className='brand-word'>Base</span>
            </span>
          </div>
          <p className='footer-center order-2 sm:order-none' suppressHydrationWarning>
            © 2026 Konrad Poreba
          </p>
          <p className='text-sm muted text-center sm:text-right order-3 sm:order-none'>
            Tworzone z myślą o zwierzętach i ich opiekunach.
          </p>
        </div>
      </footer>
    </div>
  );
}
