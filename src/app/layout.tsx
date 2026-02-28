import type { Metadata } from 'next';
import { Fraunces, Manrope, Montserrat } from 'next/font/google';
import './globals.css';
import { ToastProvider } from '@/context/ToastContext';

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  variable: '--font-sans',
});

const fraunces = Fraunces({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-display',
});

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-brand',
});

export const metadata: Metadata = {
  title: 'AnimalBase',
  description:
    'System zarządzania zwierzętami dla fundacji i domów tymczasowych',
  icons: {
    icon: '/animal-base-sygnet-rounded.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang='pl'>
      <body
        className={`${manrope.variable} ${fraunces.variable} ${montserrat.variable} antialiased`}
      >
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
