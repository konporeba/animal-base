// src/app/dashboard/page.tsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { FileText, Home, PlusCircle, RotateCcw } from 'lucide-react';
import { authorizedFetch } from '@/lib/api';
import { useDebounce } from '@/hooks/useDebounce';
import { Animal } from '@/types';
import { statusOptions, originOptions } from '@/types/enums';

type Filters = {
  status: string;
  origin: string;
  location: string;
};

export default function DashboardPage() {
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const [filters, setFilters] = useState<Filters>({
    status: '',
    origin: '',
    location: '',
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'tile'>('tile');
  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  const fetchAnimals = useCallback(async () => {
    setIsLoading(true);
    const params = new URLSearchParams();
    if (filters.status) params.append('status', filters.status);
    if (filters.origin) params.append('origin', filters.origin);
    if (filters.location) params.append('location', filters.location);
    if (debouncedSearchTerm) params.append('search', debouncedSearchTerm);

    try {
      const res = await authorizedFetch(`/api/animals?${params.toString()}`);
      if (!res.ok) throw new Error('Nie udało się pobrać danych');
      const data = await res.json();
      setAnimals(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [filters, debouncedSearchTerm]);

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (!token) router.push('/login');
    else fetchAnimals();
  }, [router, fetchAnimals]);

  const handleFilterChange = (
    e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>,
  ) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const clearFilters = () => {
    setFilters({ status: '', origin: '', location: '' });
    setSearchTerm('');
  };

  return (
    <div className='page-shell'>
      <Header />
      <main className='max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 animate-fade-up'>
        <FilterControls
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          filters={filters}
          handleFilterChange={handleFilterChange}
          viewMode={viewMode}
          setViewMode={setViewMode}
          clearFilters={clearFilters}
        />
        {isLoading ? (
          <div className='text-center py-10'>Ładowanie...</div>
        ) : error ? (
          <div className='text-center py-10 text-red-600'>Błąd: {error}</div>
        ) : (
          <div className='mt-6'>
            {animals.length === 0 ? (
              <div className='text-center py-10 muted'>
                Brak zwierząt pasujących do kryteriów.
              </div>
            ) : viewMode === 'list' ? (
              <AnimalListView animals={animals} />
            ) : (
              <AnimalTileView animals={animals} />
            )}
          </div>
        )}
      </main>
    </div>
  );
}

const Header = () => (
  <header className='header-bar'>
    <div className='max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8 flex flex-wrap gap-3 justify-between items-center'>
      <div>
        <h1 className='text-2xl font-semibold'>Panel Użytkownika</h1>
        <p className='text-sm muted'>
          Zarządzaj kartotekami, dokumentami i adopcjami.
        </p>
      </div>
      <div className='flex items-center gap-3'>
        <Link
          href='/'
          aria-label='Strona główna'
          className='btn-outline btn-compact inline-flex items-center text-sm gap-2 justify-center'
        >
          <Home className='h-4 w-4' aria-hidden='true' />
          <span className='sm:hidden'>Strona</span>
          <span className='hidden sm:inline'>Strona główna</span>
        </Link>
        <Link
          href='/reporting'
          aria-label='Raporty'
          className='btn-outline btn-compact inline-flex items-center text-sm gap-2 justify-center'
        >
          <FileText className='h-4 w-4' aria-hidden='true' />
          <span className='sm:hidden'>Raporty</span>
          <span className='hidden sm:inline'>Raporty</span>
        </Link>
        <Link
          href='/animals/new'
          aria-label='Dodaj nowe zwierzę'
          className='btn-primary btn-compact inline-flex items-center text-sm gap-2 justify-center'
        >
          <PlusCircle className='h-4 w-4' aria-hidden='true' />
          <span className='sm:hidden'>Dodaj</span>
          <span className='hidden sm:inline'>Dodaj nowe zwierzę</span>
        </Link>
      </div>
    </div>
  </header>
);

const FilterControls = ({
  searchTerm,
  setSearchTerm,
  filters,
  handleFilterChange,
  viewMode,
  setViewMode,
  clearFilters,
}: any) => (
  <div className='panel p-8'>
    <div className='grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 items-end'>
      <div className='md:col-span-3 lg:col-span-2'>
        <label className='block text-sm font-medium muted'>
          Szukaj (imię, cechy, notatki)
        </label>
        <input
          type='text'
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className='mt-1 input-field'
        />
      </div>
      <div>
        <label className='block text-sm font-medium muted'>Status</label>
        <select
          name='status'
          value={filters.status}
          onChange={handleFilterChange}
          className='mt-1 input-field input-select'
        >
          <option value=''>Wszystkie</option>
          {statusOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className='block text-sm font-medium muted'>Pochodzenie</label>
        <select
          name='origin'
          value={filters.origin}
          onChange={handleFilterChange}
          className='mt-1 input-field input-select'
        >
          <option value=''>Wszystkie</option>
          {originOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className='block text-sm font-medium muted'>Lokalizacja</label>
        <input
          type='text'
          name='location'
          value={filters.location}
          onChange={handleFilterChange}
          className='mt-1 input-field'
          placeholder='Miasto / dzielnica'
        />
      </div>
      <div className='flex items-center justify-between gap-3 md:col-span-3 lg:col-span-5 flex-wrap'>
        <div className='flex items-center rounded-[10px] border border-[rgba(17,45,78,0.2)] bg-[rgba(249,247,247,0.85)]'>
          <button
            onClick={() => setViewMode('tile')}
            className={`btn-padding text-sm rounded-l-[10px] transition-colors ${
              viewMode === 'tile'
                ? 'bg-[var(--color-primary)] text-white'
                : 'text-[var(--color-ink)]'
            }`}
          >
            Kafelki
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`btn-padding text-sm rounded-r-[10px] transition-colors ${
              viewMode === 'list'
                ? 'bg-[var(--color-primary)] text-white'
                : 'text-[var(--color-ink)]'
            }`}
          >
            Lista
          </button>
        </div>
        <button
          onClick={clearFilters}
          className='btn-outline btn-compact text-sm inline-flex items-center gap-2'
        >
          <RotateCcw className='h-4 w-4' aria-hidden='true' />
          Wyczyść
        </button>
      </div>
    </div>
  </div>
);

const AnimalListView = ({ animals }: { animals: Animal[] }) => (
  <div className='table-shell overflow-x-auto'>
    <table className='min-w-full divide-y divide-[rgba(17,45,78,0.12)]'>
      <thead className='table-head'>
        <tr>
          <th className='px-6 py-3 text-left text-xs font-semibold uppercase tracking-widest text-[rgba(17,45,78,0.7)]'>
            Imię
          </th>
          <th className='px-6 py-3 text-left text-xs font-semibold uppercase tracking-widest text-[rgba(17,45,78,0.7)]'>
            Gatunek
          </th>
          <th className='px-6 py-3 text-left text-xs font-semibold uppercase tracking-widest text-[rgba(17,45,78,0.7)]'>
            Wiek
          </th>
          <th className='px-6 py-3 text-left text-xs font-semibold uppercase tracking-widest text-[rgba(17,45,78,0.7)]'>
            Status
          </th>
          <th className='relative px-6 py-3'>
            <span className='sr-only'></span>
          </th>
        </tr>
      </thead>
      <tbody className='divide-y divide-[rgba(17,45,78,0.08)]'>
        {animals.map((animal) => (
          <tr key={animal.id} className='table-row'>
            <td className='px-6 py-4 font-semibold text-[var(--color-ink)]'>
              {animal.name}
            </td>
            <td className='px-6 py-4 muted'>
              {animal.species === 'DOG' ? 'Pies' : 'Kot'}
            </td>
            <td className='px-6 py-4 muted'>{animal.age}</td>
            <td className='px-6 py-4 muted'>
              {statusOptions.find((s) => s.value === animal.status)?.label}
            </td>
            <td className='px-6 py-4 text-right'>
              <Link
                href={`/animals/${animal.id}`}
                className='btn-outline inline-flex items-center text-sm gap-2'
              >
                Szczegóły
                <span aria-hidden='true'>&rarr;</span>
              </Link>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const AnimalTileView = ({ animals }: { animals: Animal[] }) => (
  <div className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6'>
    {animals.map((animal) => (
      <Link key={animal.id} href={`/animals/${animal.id}`}>
        <div className='card overflow-hidden transform transition-transform duration-200 hover:-translate-y-1 cursor-pointer hover:shadow-[0_18px_35px_rgba(17,45,78,0.18)]'>
          <div className='relative h-48 w-full'>
            {animal.photos.length > 0 ? (
              <Image
                src={animal.photos[0].url}
                alt={animal.name}
                fill
                sizes='(max-width: 1024px) 100vw, 25vw'
                className='object-cover bg-[rgba(17,45,78,0.08)]'
              />
            ) : (
              <div className='w-full h-full bg-[rgba(17,45,78,0.08)] flex items-center justify-center text-[rgba(17,45,78,0.5)]'>
                Brak zdjęcia
              </div>
            )}
          </div>
          <div className='p-4'>
            <h3 className='text-lg font-semibold text-[var(--color-ink)] truncate'>
              {animal.name}
            </h3>
            <p className='text-sm muted'>
              {animal.species === 'DOG' ? 'Pies' : 'Kot'}, {animal.age}
            </p>
            <p className='text-sm muted mt-1'>
              {statusOptions.find((s) => s.value === animal.status)?.label}
            </p>
          </div>
        </div>
      </Link>
    ))}
  </div>
);
