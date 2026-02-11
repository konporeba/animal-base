// src/app/reporting/page.tsx
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Download } from 'lucide-react';
import { authorizedFetch } from '@/lib/api';

interface SummaryStats {
  intakes: number;
  adoptions: number;
  returns: number;
}
interface SummaryData {
  yearly: SummaryStats & { year: number };
  monthly: SummaryStats & { year: number; month: number };
}

export default function ReportingPage() {
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const res = await authorizedFetch('/api/reporting/summary');
        if (!res.ok) throw new Error('Nie udało się pobrać podsumowania');
        const data = await res.json();
        setSummary(data);
      } catch (err: any) {
        setSummaryError(err.message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchSummary();
  }, []);

  const downloadReport = async (url: string, fallbackName: string) => {
    setDownloadError(null);
    try {
      const res = await authorizedFetch(url);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Nie udało się pobrać raportu');
      }

      const blob = await res.blob();
      const disposition = res.headers.get('content-disposition') || '';
      const match = disposition.match(/filename="([^"]+)"/);
      const filename = match?.[1] || fallbackName;

      const link = document.createElement('a');
      const objectUrl = URL.createObjectURL(blob);
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (err: any) {
      setDownloadError(err.message);
    }
  };

  return (
    <div className='page-shell'>
      <header className='header-bar'>
        <div className='max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8 flex justify-between items-center'>
          <h1 className='text-2xl font-semibold'>Raporty i Statystyki</h1>
          <Link
            href='/dashboard'
            className='btn-outline btn-compact text-sm inline-flex items-center gap-2'
          >
            <span aria-hidden='true'>&larr;</span>
            <span className='sm:hidden'>Wróć</span>
            <span className='hidden sm:inline'>Wróć do listy</span>
          </Link>
        </div>
      </header>

      <main className='max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 animate-fade-up'>
        {isLoading ? (
          <div className='text-center'>Ładowanie statystyk...</div>
        ) : summaryError ? (
          <div className='text-center text-red-600'>Błąd: {summaryError}</div>
        ) : (
          summary && (
            <div className='space-y-8'>
              {/* --- Dashboard Section --- */}
              <div>
                <h2 className='text-xl font-semibold mb-4'>Podsumowanie</h2>
                <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
                  {/* Monthly */}
                  <div className='panel p-6'>
                    <h3 className='font-bold text-lg'>
                      Bieżący miesiąc ({summary.monthly.month}/
                      {summary.monthly.year})
                    </h3>
                    <div className='mt-4 grid grid-cols-3 gap-4 text-center'>
                      <div>
                        <p className='text-3xl font-bold text-[#3F72AF]'>
                          {summary.monthly.intakes}
                        </p>
                        <p className='text-sm muted'>Przyjęcia</p>
                      </div>
                      <div>
                        <p className='text-3xl font-bold text-[#112D4E]'>
                          {summary.monthly.adoptions}
                        </p>
                        <p className='text-sm muted'>W adopcji (obecnie)</p>
                      </div>
                      <div>
                        <p className='text-3xl font-bold text-[rgba(17,45,78,0.65)]'>
                          {summary.monthly.returns}
                        </p>
                        <p className='text-sm muted'>Zwroty</p>
                      </div>
                    </div>
                  </div>
                  {/* Yearly */}
                  <div className='panel p-6'>
                    <h3 className='font-bold text-lg'>
                      Bieżący rok ({summary.yearly.year})
                    </h3>
                    <div className='mt-4 grid grid-cols-3 gap-4 text-center'>
                      <div>
                        <p className='text-3xl font-bold text-[#3F72AF]'>
                          {summary.yearly.intakes}
                        </p>
                        <p className='text-sm muted'>Przyjęcia</p>
                      </div>
                      <div>
                        <p className='text-3xl font-bold text-[#112D4E]'>
                          {summary.yearly.adoptions}
                        </p>
                        <p className='text-sm muted'>W adopcji (obecnie)</p>
                      </div>
                      <div>
                        <p className='text-3xl font-bold text-[rgba(17,45,78,0.65)]'>
                          {summary.yearly.returns}
                        </p>
                        <p className='text-sm muted'>Zwroty</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* --- Export Section --- */}
              <div>
                <h2 className='text-xl font-semibold mb-4'>Eksport danych</h2>
                <div className='panel p-6'>
                  <p className='muted mb-4'>
                    Pobierz wszystkie informacje na temat zwierząt.
                  </p>
                  <div className='flex flex-wrap gap-4'>
                    <button
                      type='button'
                      onClick={() =>
                        downloadReport(
                          '/api/reporting/export/excel',
                          'raport-zwierzeta.xlsx',
                        )
                      }
                      className='btn-primary btn-compact text-sm inline-flex items-center gap-2'
                    >
                      <Download className='h-4 w-4' aria-hidden='true' />
                      Eksportuj do Excel
                    </button>
                  </div>
                  {downloadError && (
                    <p className='mt-4 text-sm text-red-600'>
                      Błąd: {downloadError}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )
        )}
      </main>
    </div>
  );
}
