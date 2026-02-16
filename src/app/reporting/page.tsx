// src/app/reporting/page.tsx
'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  Building,
  Download,
  Heart,
  Home,
  PawPrint,
  RotateCcw,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { authorizedFetch } from '@/lib/api';
import { UserProfile } from '@/types';
import Navigation from '@/components/Navigation';

interface MonthlySeriesRow {
  month: string;
  intakes: number;
  adoptions: number;
  returns: number;
}

interface BreakdownRow {
  status?: string;
  origin?: string;
  species?: string;
  gender?: string;
  count: number;
}

interface DashboardData {
  updatedAt: string;
  kpis: {
    totalAnimals: number;
    inAdoption: number;
    inFoster: number;
    inFoundation: number;
    inVet: number;
    intakesTotal: number;
    returnsTotal: number;
    adoptionRate: number;
    sterilizedRate: number;
    avgDaysToAdoption: number | null;
  };
  monthlySeries: MonthlySeriesRow[];
  statusBreakdown: BreakdownRow[];
  originBreakdown: BreakdownRow[];
  speciesBreakdown: BreakdownRow[];
  genderBreakdown: BreakdownRow[];
}

const statusOrder = ['ADOPTION', 'FOSTER_HOME', 'FOUNDATION', 'VETERINARY_CLINIC'];
const originOrder = ['FOUND', 'INTERVENTION', 'VET', 'RETURN'];
const speciesOrder = ['DOG', 'CAT'];
const genderOrder = ['FEMALE', 'MALE'];

const statusLabels: Record<string, string> = {
  ADOPTION: 'W adopcji',
  FOSTER_HOME: 'Dom tymczasowy',
  FOUNDATION: 'Fundacja',
  VETERINARY_CLINIC: 'Klinika',
};

const originLabels: Record<string, string> = {
  FOUND: 'Zgłoszenie',
  INTERVENTION: 'Interwencja',
  VET: 'Przekazanie z weterynarii',
  RETURN: 'Zwrot',
};

const speciesLabels: Record<string, string> = {
  DOG: 'Psy',
  CAT: 'Koty',
};

const genderLabels: Record<string, string> = {
  FEMALE: 'Samice',
  MALE: 'Samce',
};

const chartColors = {
  primary: '#f28a7a',
  primarySoft: 'rgba(242, 138, 122, 0.18)',
  accent: '#8bb3c7',
  accentSoft: 'rgba(139, 179, 199, 0.2)',
  ink: '#3d4a52',
  inkSoft: 'rgba(28, 42, 50, 0.15)',
  clay: '#e6c39a',
  claySoft: 'rgba(230, 195, 154, 0.2)',
};

const formatMonthLabel = (value: string) =>
  new Intl.DateTimeFormat('pl-PL', {
    month: 'short',
    year: '2-digit',
  }).format(new Date(value));

const tooltipStyle = {
  background: 'rgba(255, 255, 255, 0.96)',
  border: '1px solid rgba(28, 42, 50, 0.12)',
  borderRadius: 14,
  boxShadow: '0 14px 28px rgba(28, 42, 50, 0.12)',
};

const tooltipValueFormatter = (
  value?: number | string,
  name?: string,
  item?: { payload?: { name?: string } },
) => {
  const label =
    item?.payload?.name ?? name ?? '';
  const safeValue = value ?? 0;
  return [`${safeValue} szt.`, label] as [string, string];
};

const buildOrderedData = (
  order: string[],
  rows: BreakdownRow[],
  labelMap: Record<string, string>,
  colorMap: Record<string, string>,
  key: keyof BreakdownRow,
) => {
  const map = new Map(rows.map((row) => [row[key], row.count]));
  return order.map((item) => ({
    name: labelMap[item] ?? item,
    value: map.get(item) ?? 0,
    color: colorMap[item] ?? chartColors.ink,
  }));
};

export default function ReportingPage() {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [shouldAnimate, setShouldAnimate] = useState(true);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = (event?: MediaQueryListEvent) =>
      setShouldAnimate(!(event?.matches ?? media.matches));

    update();

    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', update);
      return () => media.removeEventListener('change', update);
    }

    const legacyMedia = media as MediaQueryList & {
      addListener?: (listener: (e: MediaQueryListEvent) => void) => void;
      removeListener?: (listener: (e: MediaQueryListEvent) => void) => void;
    };

    if (typeof legacyMedia.addListener === 'function') {
      legacyMedia.addListener(update);
      return () => legacyMedia.removeListener?.(update);
    }

    return () => {};
  }, []);

  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const res = await authorizedFetch('/api/user/profile');
        if (res.ok) {
          const profileData: UserProfile = await res.json();
          setUserProfile(profileData);
          // Cache user role to prevent navigation flash
          localStorage.setItem('userRole', profileData.role);
        }
      } catch (err) {
        console.error('Error fetching user profile:', err);
      }
    };

    fetchUserProfile();
  }, []);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await authorizedFetch('/api/reporting/dashboard');
        if (!res.ok) throw new Error('Nie udało się pobrać statystyk');
        const data = await res.json();
        setDashboard(data);
      } catch (err: any) {
        setDashboardError(err.message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchDashboard();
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

  const statusData = useMemo(() => {
    if (!dashboard) return [];
    return buildOrderedData(
      statusOrder,
      dashboard.statusBreakdown,
      statusLabels,
      {
        ADOPTION: chartColors.primary,
        FOSTER_HOME: chartColors.accent,
        FOUNDATION: chartColors.ink,
        VETERINARY_CLINIC: chartColors.clay,
      },
      'status',
    );
  }, [dashboard]);

  const originData = useMemo(() => {
    if (!dashboard) return [];
    return buildOrderedData(
      originOrder,
      dashboard.originBreakdown,
      originLabels,
      {
        FOUND: chartColors.primary,
        INTERVENTION: chartColors.accent,
        VET: chartColors.ink,
        RETURN: chartColors.clay,
      },
      'origin',
    );
  }, [dashboard]);

  const speciesData = useMemo(() => {
    if (!dashboard) return [];
    return buildOrderedData(
      speciesOrder,
      dashboard.speciesBreakdown,
      speciesLabels,
      {
        DOG: chartColors.primary,
        CAT: chartColors.accent,
      },
      'species',
    );
  }, [dashboard]);

  const genderData = useMemo(() => {
    if (!dashboard) return [];
    return buildOrderedData(
      genderOrder,
      dashboard.genderBreakdown,
      genderLabels,
      {
        FEMALE: chartColors.primary,
        MALE: chartColors.accent,
      },
      'gender',
    );
  }, [dashboard]);

  return (
    <div className='page-shell'>
      <Navigation userProfile={userProfile} />

      <main className='max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 animate-fade-up space-y-10'>
        {isLoading ? (
          <div className='text-center'>Ładowanie statystyk...</div>
        ) : dashboardError ? (
          <div className='text-center text-red-600'>Błąd: {dashboardError}</div>
        ) : (
          dashboard && (
            <>
              <section className='space-y-4'>
                <div className='flex items-center justify-between flex-wrap gap-3'>
                  <h2 className='text-xl font-semibold'>Kluczowe wskaźniki</h2>
                  <div className='flex flex-col items-start sm:items-end gap-1'>
                    <div className='inline-flex items-center gap-2 text-sm muted'>
                      <TrendingUp className='h-4 w-4' aria-hidden='true' />
                      12 ostatnich miesięcy
                    </div>
                    {dashboard?.updatedAt && (
                      <p className='text-xs muted'>
                        Aktualizacja: {new Date(dashboard.updatedAt).toLocaleString('pl-PL')}
                      </p>
                    )}
                  </div>
                </div>
                <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
                  <div className='panel p-5 flex flex-col gap-2'>
                    <div className='flex items-center justify-between'>
                      <span className='text-xs uppercase tracking-[0.22em] muted'>Wszystkie</span>
                      <div className='h-10 w-10 rounded-xl bg-[rgba(255,107,74,0.14)] text-[var(--color-primary)] flex items-center justify-center'>
                        <PawPrint className='h-5 w-5' aria-hidden='true' />
                      </div>
                    </div>
                    <p className='text-3xl font-semibold'>{dashboard.kpis.totalAnimals}</p>
                    <p className='text-sm muted'>Zwierzęta w systemie</p>
                  </div>

                  <div className='panel p-5 flex flex-col gap-2'>
                    <div className='flex items-center justify-between'>
                      <span className='text-xs uppercase tracking-[0.22em] muted'>W adopcji</span>
                      <div className='h-10 w-10 rounded-xl bg-[rgba(255,107,74,0.16)] text-[var(--color-primary)] flex items-center justify-center'>
                        <Heart className='h-5 w-5' aria-hidden='true' />
                      </div>
                    </div>
                    <p className='text-3xl font-semibold'>{dashboard.kpis.inAdoption}</p>
                    <p className='text-sm muted'>Aktywny proces adopcji</p>
                  </div>

                  <div className='panel p-5 flex flex-col gap-2'>
                    <div className='flex items-center justify-between'>
                      <span className='text-xs uppercase tracking-[0.22em] muted'>Domy tymczasowe</span>
                      <div className='h-10 w-10 rounded-xl bg-[rgba(76,122,146,0.18)] text-[var(--color-accent)] flex items-center justify-center'>
                        <Home className='h-5 w-5' aria-hidden='true' />
                      </div>
                    </div>
                    <p className='text-3xl font-semibold'>{dashboard.kpis.inFoster}</p>
                    <p className='text-sm muted'>Zwierzęta w domach tymczasowych</p>
                  </div>

                  <div className='panel p-5 flex flex-col gap-2'>
                    <div className='flex items-center justify-between'>
                      <span className='text-xs uppercase tracking-[0.22em] muted'>Fundacja</span>
                      <div className='h-10 w-10 rounded-xl bg-[rgba(28,42,50,0.12)] text-[var(--color-ink)] flex items-center justify-center'>
                        <Building className='h-5 w-5' aria-hidden='true' />
                      </div>
                    </div>
                    <p className='text-3xl font-semibold'>{dashboard.kpis.inFoundation}</p>
                    <p className='text-sm muted'>Zwierzęta pod opieką fundacji</p>
                  </div>

                  <div className='panel p-5 flex flex-col gap-2'>
                    <div className='flex items-center justify-between'>
                      <span className='text-xs uppercase tracking-[0.22em] muted'>Klinika</span>
                      <div className='h-10 w-10 rounded-xl bg-[rgba(240,179,106,0.2)] text-[#b86a0f] flex items-center justify-center'>
                        <Activity className='h-5 w-5' aria-hidden='true' />
                      </div>
                    </div>
                    <p className='text-3xl font-semibold'>{dashboard.kpis.inVet}</p>
                    <p className='text-sm muted'>Zwierzęta w opiece weterynaryjnej</p>
                  </div>

                  <div className='panel p-5 flex flex-col gap-2'>
                    <div className='flex items-center justify-between'>
                      <span className='text-xs uppercase tracking-[0.22em] muted'>Zwroty</span>
                      <div className='h-10 w-10 rounded-xl bg-[rgba(28,42,50,0.1)] text-[var(--color-ink)] flex items-center justify-center'>
                        <RotateCcw className='h-5 w-5' aria-hidden='true' />
                      </div>
                    </div>
                    <p className='text-3xl font-semibold'>{dashboard.kpis.returnsTotal}</p>
                    <p className='text-sm muted'>Zwroty zwierząt</p>
                  </div>

                  <div className='panel p-5 flex flex-col gap-2'>
                    <div className='flex items-center justify-between'>
                      <span className='text-xs uppercase tracking-[0.22em] muted'>Sterylizacja</span>
                      <div className='h-10 w-10 rounded-xl bg-[rgba(139,179,199,0.2)] text-[var(--color-accent)] flex items-center justify-center'>
                        <ShieldCheck className='h-5 w-5' aria-hidden='true' />
                      </div>
                    </div>
                    <p className='text-3xl font-semibold'>{dashboard.kpis.sterilizedRate}%</p>
                    <p className='text-sm muted'>Odsetek wysterylizowanych</p>
                  </div>

                  <div className='panel p-5 flex flex-col gap-2'>
                    <div className='flex items-center justify-between'>
                      <span className='text-xs uppercase tracking-[0.22em] muted'>Skuteczność</span>
                      <div className='h-10 w-10 rounded-xl bg-[rgba(255,107,74,0.12)] text-[var(--color-primary)] flex items-center justify-center'>
                        <TrendingUp className='h-5 w-5' aria-hidden='true' />
                      </div>
                    </div>
                    <p className='text-3xl font-semibold'>{dashboard.kpis.adoptionRate}%</p>
                    <p className='text-sm muted'>Adopcje / Przyjęcia</p>
                  </div>
                </div>
              </section>

              <section className='space-y-4'>
                <h2 className='text-xl font-semibold'>Trend przyjęć i adopcji</h2>
                <div className='panel p-6'>
                  <div className='h-[320px] sm:h-[380px]'>
                    <ResponsiveContainer width='100%' height='100%'>
                      <AreaChart data={dashboard.monthlySeries} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id='intakesFill' x1='0' y1='0' x2='0' y2='1'>
                            <stop offset='5%' stopColor={chartColors.primary} stopOpacity={0.4} />
                            <stop offset='95%' stopColor={chartColors.primary} stopOpacity={0.05} />
                          </linearGradient>
                          <linearGradient id='adoptionsFill' x1='0' y1='0' x2='0' y2='1'>
                            <stop offset='5%' stopColor={chartColors.accent} stopOpacity={0.35} />
                            <stop offset='95%' stopColor={chartColors.accent} stopOpacity={0.05} />
                          </linearGradient>
                          <linearGradient id='returnsFill' x1='0' y1='0' x2='0' y2='1'>
                            <stop offset='5%' stopColor={chartColors.clay} stopOpacity={0.35} />
                            <stop offset='95%' stopColor={chartColors.clay} stopOpacity={0.05} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid stroke='rgba(28, 42, 50, 0.08)' strokeDasharray='4 6' />
                        <XAxis
                          dataKey='month'
                          tickFormatter={formatMonthLabel}
                          tick={{ fill: 'rgba(28, 42, 50, 0.6)', fontSize: 12 }}
                        />
                        <YAxis tick={{ fill: 'rgba(28, 42, 50, 0.6)', fontSize: 12 }} />
                        <Tooltip
                          contentStyle={tooltipStyle}
                          labelFormatter={(label) => formatMonthLabel(label as string)}
                          formatter={tooltipValueFormatter}
                        />
                        <Legend verticalAlign='top' height={30} />
                        <Area
                          type='monotone'
                          dataKey='intakes'
                          name='Przyjęcia'
                          stroke={chartColors.primary}
                          fill='url(#intakesFill)'
                          strokeWidth={2.5}
                          isAnimationActive={shouldAnimate}
                        />
                        <Area
                          type='monotone'
                          dataKey='adoptions'
                          name='W adopcji'
                          stroke={chartColors.accent}
                          fill='url(#adoptionsFill)'
                          strokeWidth={2.5}
                          isAnimationActive={shouldAnimate}
                        />
                        <Area
                          type='monotone'
                          dataKey='returns'
                          name='Zwroty'
                          stroke={chartColors.clay}
                          fill='url(#returnsFill)'
                          strokeWidth={2.5}
                          isAnimationActive={shouldAnimate}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </section>

              <section className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
                <div className='panel p-6'>
                  <h3 className='text-lg font-semibold mb-4'>Aktualny rozkład statusów</h3>
                  <div className='h-[280px]'>
                    <ResponsiveContainer width='100%' height='100%'>
                      <BarChart data={statusData} layout='vertical' margin={{ top: 0, right: 10, left: 10, bottom: 0 }}>
                        <CartesianGrid stroke='rgba(28, 42, 50, 0.08)' strokeDasharray='4 6' />
                        <XAxis type='number' tick={{ fill: 'rgba(28, 42, 50, 0.6)', fontSize: 12 }} />
                        <YAxis
                          dataKey='name'
                          type='category'
                          tick={{ fill: 'rgba(28, 42, 50, 0.65)', fontSize: 12 }}
                          width={140}
                        />
                        <Tooltip contentStyle={tooltipStyle} formatter={tooltipValueFormatter} />
                        <Bar dataKey='value' radius={[8, 8, 8, 8]} isAnimationActive={shouldAnimate}>
                          {statusData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className='panel p-6'>
                  <h3 className='text-lg font-semibold mb-4'>Źródła przyjęć</h3>
                  <div className='h-[280px]'>
                    <ResponsiveContainer width='100%' height='100%'>
                      <BarChart data={originData} layout='vertical' margin={{ top: 0, right: 10, left: 10, bottom: 0 }}>
                        <CartesianGrid stroke='rgba(28, 42, 50, 0.08)' strokeDasharray='4 6' />
                        <XAxis type='number' tick={{ fill: 'rgba(28, 42, 50, 0.6)', fontSize: 12 }} />
                        <YAxis
                          dataKey='name'
                          type='category'
                          tick={{ fill: 'rgba(28, 42, 50, 0.65)', fontSize: 12 }}
                          width={120}
                        />
                        <Tooltip contentStyle={tooltipStyle} formatter={tooltipValueFormatter} />
                        <Bar dataKey='value' radius={[8, 8, 8, 8]} isAnimationActive={shouldAnimate}>
                          {originData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </section>

              <section className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
                <div className='panel p-6'>
                  <h3 className='text-lg font-semibold mb-4'>Struktura gatunków</h3>
                  <div className='h-[240px]'>
                    <ResponsiveContainer width='100%' height='100%'>
                      <PieChart>
                        <Pie
                          data={speciesData}
                          dataKey='value'
                          nameKey='name'
                          innerRadius='55%'
                          outerRadius='80%'
                          paddingAngle={3}
                          stroke='transparent'
                          isAnimationActive={shouldAnimate}
                        >
                          {speciesData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={tooltipStyle} formatter={tooltipValueFormatter} />
                        <Legend verticalAlign='bottom' height={36} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className='panel p-6'>
                  <h3 className='text-lg font-semibold mb-4'>Struktura płci</h3>
                  <div className='h-[240px]'>
                    <ResponsiveContainer width='100%' height='100%'>
                      <PieChart>
                        <Pie
                          data={genderData}
                          dataKey='value'
                          nameKey='name'
                          innerRadius='55%'
                          outerRadius='80%'
                          paddingAngle={3}
                          stroke='transparent'
                          isAnimationActive={shouldAnimate}
                        >
                          {genderData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={tooltipStyle} formatter={tooltipValueFormatter} />
                        <Legend verticalAlign='bottom' height={36} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </section>

              <section>
                <h2 className='text-xl font-semibold mb-4'>Eksport danych</h2>
                <div className='panel p-6'>
                  <p className='muted mb-4'>
                    Pobierz wszystkie informacje na temat zwierząt w formie arkusza kalkulacyjnego.
                  </p>
                  <div className='flex flex-wrap gap-4'>
                    <button
                      type='button'
                      onClick={() =>
                        downloadReport('/api/reporting/export/excel', 'raport-zwierzeta.xlsx')
                      }
                      className='btn-outline inline-flex items-center gap-2'
                    >
                      <Download className='h-4 w-4' aria-hidden='true' />
                      Eksportuj do Excel
                    </button>
                  </div>
                  {downloadError && (
                    <p className='mt-4 text-sm text-red-600'>Błąd: {downloadError}</p>
                  )}
                </div>
              </section>
            </>
          )
        )}
      </main>
    </div>
  );
}
