// src/app/dashboard/page.tsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { RotateCcw, Settings, X, Search, Grid3x3, List, Eye, SlidersHorizontal, Plus } from 'lucide-react';
import { authorizedFetch } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { useDebounce } from '@/hooks/useDebounce';
import { calculateAge } from '@/lib/age';
import { Animal, Location, UserProfile } from '@/types';
import { statusOptions, originOptions, locationTypeOptions } from '@/types/enums';
import Navigation from '@/components/Navigation';
import LocationTypeBadge from '@/components/LocationTypeBadge';

type Filters = {
  status: string;
  origin: string;
  locationFilter: string; // 'user', 'all', or location ID
};

export default function DashboardPage() {
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [locations, setLocations] = useState<Location[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const { showToast } = useToast();

  const [filters, setFilters] = useState<Filters>({
    status: '',
    origin: '',
    locationFilter: 'user',
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'tile'>('tile');
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  const buildParams = useCallback((cursorParam?: string | null) => {
    const params = new URLSearchParams();
    if (filters.status) params.append('status', filters.status);
    if (filters.origin) params.append('origin', filters.origin);
    if (debouncedSearchTerm) params.append('search', debouncedSearchTerm);
    if (filters.locationFilter === 'user') {
      params.append('userLocations', 'true');
    } else if (filters.locationFilter === 'adopted') {
      params.append('status', 'ADOPTION');
    } else if (filters.locationFilter !== 'all' && filters.locationFilter) {
      params.append('locationId', filters.locationFilter);
    }
    params.append('limit', '8');
    if (cursorParam) params.append('cursor', cursorParam);
    return params;
  }, [filters, debouncedSearchTerm]);

  const fetchAnimals = useCallback(async () => {
    setIsLoading(true);
    setAnimals([]);
    setCursor(null);
    setHasMore(false);
    try {
      const res = await authorizedFetch(`/api/animals?${buildParams().toString()}`);
      if (!res.ok) throw new Error('Nie udało się pobrać danych');
      const data = await res.json();
      setAnimals(data.animals);
      setCursor(data.nextCursor);
      setHasMore(data.nextCursor !== null);
      setTotal(data.total);
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  }, [filters, debouncedSearchTerm, showToast, buildParams]);

  const loadMore = useCallback(async () => {
    if (!hasMore || isLoadingMore || !cursor) return;
    setIsLoadingMore(true);
    try {
      const res = await authorizedFetch(`/api/animals?${buildParams(cursor).toString()}`);
      if (!res.ok) throw new Error('Nie udało się pobrać danych');
      const data = await res.json();
      setAnimals((prev) => [...prev, ...data.animals]);
      setCursor(data.nextCursor);
      setHasMore(data.nextCursor !== null);
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setIsLoadingMore(false);
    }
  }, [cursor, hasMore, isLoadingMore, buildParams, showToast]);

  const fetchLocations = async () => {
    try {
      const res = await authorizedFetch('/api/locations');
      if (!res.ok) throw new Error('Nie udało się pobrać lokalizacji');
      const data: Location[] = await res.json();
      setLocations(data);
    } catch (err) {
      console.error('Error fetching locations:', err);
    }
  };

  const fetchUserProfile = async () => {
    try {
      const res = await authorizedFetch('/api/user/profile');
      if (!res.ok) throw new Error('Nie udało się pobrać profilu');
      const data: UserProfile = await res.json();
      setUserProfile(data);
      // Cache user role to prevent navigation flash
      localStorage.setItem('userRole', data.role);
    } catch (err) {
      console.error('Error fetching user profile:', err);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (!token) {
      router.push('/login');
      return;
    }

    // Always default to 'user' on page load (don't restore from localStorage)
    // This ensures users always see their assigned locations first

    Promise.all([fetchLocations(), fetchUserProfile()]);
  }, [router]);

  // Separate effect to fetch animals when filters or search changes
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (token) {
      fetchAnimals();
    }
  }, [filters, debouncedSearchTerm]);

  const handleFilterChange = (
    e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>,
  ) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const clearFilters = () => {
    setFilters({ status: '', origin: '', locationFilter: 'user' });
    setSearchTerm('');
  };

  return (
    <div className='page-shell'>
      <Navigation userProfile={userProfile} />

      {/* Mobile Filter Drawer - Full Screen (outside main layout) */}
      {isMobileFilterOpen && (
        <div className='fixed inset-0 bg-white z-[9999] md:hidden overflow-y-auto'>
          {/* Header */}
          <div className='sticky top-0 bg-white border-b border-[rgba(17,45,78,0.1)] px-4 py-3 flex items-center justify-between shadow-sm z-10'>
            <h2 className='text-lg font-semibold text-[var(--color-ink)]'>Filtry</h2>
            <button
              onClick={() => setIsMobileFilterOpen(false)}
              className='p-2 hover:bg-gray-100 rounded-lg transition-colors'
              aria-label='Zamknij filtry'
            >
              <X className='h-5 w-5' />
            </button>
          </div>
          {/* Filter Content */}
          <div className='p-4'>
            <FilterSidebar
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              filters={filters}
              setFilters={setFilters}
              locations={locations}
              userProfile={userProfile}
              isMobile={true}
            />
          </div>
        </div>
      )}

      <main className='max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 animate-fade-up'>
        <div className='flex gap-6'>
          {/* Desktop Sidebar - hidden on mobile */}
          <div className='hidden md:block'>
            <FilterSidebar
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              filters={filters}
              setFilters={setFilters}
              locations={locations}
              userProfile={userProfile}
              isMobile={false}
            />
          </div>

          {/* Main Content Area */}
          <div className='flex-1 min-w-0'>
            {/* Active Filters & Controls */}
            <div className='mb-6 space-y-4'>
              {/* Top Bar: Count, View Mode, Clear */}
              <div className='flex items-center justify-between gap-3'>
                <div className='text-sm muted'>
                  Wyświetlono <span className='font-semibold text-[var(--color-ink)]'>{animals.length}</span> z{' '}
                  <span className='font-semibold text-[var(--color-ink)]'>{total}</span> zwierząt
                </div>
                <div className='flex items-center gap-3'>
                  {/* Mobile Filter & Reset Icons */}
                  <div className='md:hidden flex items-center gap-2'>
                    {/* Filter Icon with Badge */}
                    <button
                      onClick={() => setIsMobileFilterOpen(true)}
                      className='relative p-2 text-[var(--color-ink)] hover:text-[var(--color-primary)] transition-colors'
                      aria-label='Otwórz filtry'
                    >
                      <SlidersHorizontal className='h-5 w-5' />
                      {(() => {
                        const activeCount = [
                          filters.status,
                          filters.origin,
                          searchTerm,
                          filters.locationFilter !== 'user' ? filters.locationFilter : null
                        ].filter(Boolean).length;
                        return activeCount > 0 ? (
                          <span className='absolute -top-1 -right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-xs font-bold text-white bg-orange-500 rounded-full'>
                            {activeCount}
                          </span>
                        ) : null;
                      })()}
                    </button>

                    {/* Reset Filters Icon */}
                    {(() => {
                      const hasActiveFilters = filters.status || filters.origin || searchTerm || filters.locationFilter !== 'user';
                      return hasActiveFilters ? (
                        <button
                          onClick={clearFilters}
                          className='p-2 text-[var(--color-ink)] hover:text-orange-600 transition-colors'
                          aria-label='Wyczyść filtry'
                        >
                          <RotateCcw className='h-5 w-5' />
                        </button>
                      ) : null;
                    })()}
                  </div>

                  {/* View Mode Toggle - Desktop only */}
                  <div className='hidden md:flex items-center gap-1 bg-[rgba(249,247,247,0.85)] rounded-lg p-1 border border-[rgba(17,45,78,0.1)]'>
                    <button
                      onClick={() => setViewMode('tile')}
                      className={`p-2 rounded transition-colors ${
                        viewMode === 'tile'
                          ? 'bg-white text-[var(--color-primary)] shadow-sm'
                          : 'text-[rgba(17,45,78,0.5)] hover:text-[var(--color-ink)]'
                      }`}
                      aria-label='Widok kafelków'
                    >
                      <Grid3x3 className='h-4 w-4' />
                    </button>
                    <button
                      onClick={() => setViewMode('list')}
                      className={`p-2 rounded transition-colors ${
                        viewMode === 'list'
                          ? 'bg-white text-[var(--color-primary)] shadow-sm'
                          : 'text-[rgba(17,45,78,0.5)] hover:text-[var(--color-ink)]'
                      }`}
                      aria-label='Widok listy'
                    >
                      <List className='h-4 w-4' />
                    </button>
                  </div>
                </div>
              </div>

              {/* Active Filter Pills - Desktop only */}
              <div className='hidden md:block'>
                <ActiveFilters
                  filters={filters}
                  searchTerm={searchTerm}
                  setFilters={setFilters}
                  setSearchTerm={setSearchTerm}
                  locations={locations}
                />
              </div>
            </div>

            {/* No Locations Prompt */}
            {userProfile && userProfile.locations.length === 0 && (
              <div className='mb-6 p-6 bg-[rgba(76,122,146,0.08)] border border-[var(--color-accent)] rounded-lg'>
                <div className='flex items-start gap-3'>
                  <Settings className='h-5 w-5 text-[var(--color-accent)] flex-shrink-0 mt-0.5' />
                  <div className='flex-1'>
                    <h3 className='text-base font-semibold text-[var(--color-ink)] mb-1'>
                      Brak przypisanych lokalizacji
                    </h3>
                    <p className='text-sm muted mb-3'>
                      Nie masz przypisanych żadnych lokalizacji. Aby zobaczyć zwierzęta z Twoich lokalizacji, przypisz się do nich w ustawieniach.
                    </p>
                    <Link
                      href='/settings'
                      className='btn-outline inline-flex items-center gap-2 text-sm'
                    >
                      <Settings className='h-4 w-4' />
                      Przejdź do ustawień
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {/* Animals List */}
            {isLoading ? (
              <div className='text-center py-10'>Ładowanie...</div>
            ) : (
              <div>
                {animals.length === 0 ? (
                  <div className='text-center py-10 muted'>
                    Brak zwierząt pasujących do kryteriów.
                  </div>
                ) : viewMode === 'list' ? (
                  <AnimalListView animals={animals} />
                ) : (
                  <AnimalTileView animals={animals} />
                )}
                {hasMore && (
                  <div className='mt-6 flex justify-center'>
                    <button
                      onClick={loadMore}
                      disabled={isLoadingMore}
                      className='btn-outline px-6 py-2 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed'
                    >
                      {isLoadingMore
                        ? 'Ładowanie...'
                        : `Załaduj więcej (Pozostało: ${total - animals.length})`}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Floating Action Button - Mobile Only */}
      <Link
        href="/animals/new"
        className="md:hidden fixed bottom-6 right-6 z-[9998] w-14 h-14 bg-[var(--color-primary)] text-white rounded-full shadow-lg hover:shadow-xl flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 border-2 border-white"
        aria-label="Dodaj zwierzę"
      >
        <Plus className="h-6 w-6" strokeWidth={2.5} />
      </Link>
    </div>
  );
}

// Filter Sidebar Component
const FilterSidebar = ({
  searchTerm,
  setSearchTerm,
  filters,
  setFilters,
  locations,
  userProfile,
  isMobile = false,
}: any) => {
  const toggleStatus = (statusValue: string) => {
    setFilters((prev: Filters) => ({
      ...prev,
      status: prev.status === statusValue ? '' : statusValue,
    }));
  };

  const toggleOrigin = (originValue: string) => {
    setFilters((prev: Filters) => ({
      ...prev,
      origin: prev.origin === originValue ? '' : originValue,
    }));
  };

  const toggleLocation = (locationValue: string) => {
    setFilters((prev: Filters) => ({
      ...prev,
      locationFilter: prev.locationFilter === locationValue ? 'all' : locationValue,
    }));
  };

  // Color classes for location badges
  const colorClasses: Record<string, { bg: string; text: string; border: string }> = {
    orange: { bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-300' },
    purple: { bg: 'bg-purple-100', text: 'text-purple-700', border: 'border-purple-300' },
    teal: { bg: 'bg-teal-100', text: 'text-teal-700', border: 'border-teal-300' },
    green: { bg: 'bg-green-100', text: 'text-green-700', border: 'border-green-300' },
    blue: { bg: 'bg-blue-100', text: 'text-blue-700', border: 'border-blue-300' },
  };

  return (
    <aside className={isMobile ? 'w-full' : 'w-64 flex-shrink-0'}>
      <div className={isMobile ? 'space-y-6' : 'panel p-5 sticky top-6 space-y-6'}>
        {/* Search */}
        <div>
          <div className='relative'>
            <input
              type='text'
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder='Szukaj'
              className='input-field w-full pr-10'
            />
            <Search className='absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[rgba(17,45,78,0.4)]' />
          </div>
        </div>

        {/* Widok */}
        <div>
          <h3 className='text-sm font-semibold text-[var(--color-ink)] mb-3'>Widok</h3>
          <div className='flex flex-wrap gap-2'>
            {userProfile && userProfile.locations.length > 0 && (
              <button
                onClick={() => toggleLocation('user')}
                className={`px-3 py-1.5 text-sm rounded-md border transition-all ${
                  filters.locationFilter === 'user'
                    ? 'bg-orange-50 text-orange-700 border-orange-300'
                    : 'bg-white text-[var(--color-ink)] border-[rgba(17,45,78,0.2)] hover:border-orange-300 hover:text-orange-700'
                }`}
              >
                Moje lokalizacje
              </button>
            )}
            <button
              onClick={() => toggleLocation('all')}
              className={`px-3 py-1.5 text-sm rounded-md border transition-all ${
                filters.locationFilter === 'all'
                  ? 'bg-orange-50 text-orange-700 border-orange-300'
                  : 'bg-white text-[var(--color-ink)] border-[rgba(17,45,78,0.2)] hover:border-orange-300 hover:text-orange-700'
              }`}
            >
              Wszystkie zwierzęta
            </button>
            <button
              onClick={() => toggleLocation('adopted')}
              className={`px-3 py-1.5 text-sm rounded-md border transition-all ${
                filters.locationFilter === 'adopted'
                  ? 'bg-orange-50 text-orange-700 border-orange-300'
                  : 'bg-white text-[var(--color-ink)] border-[rgba(17,45,78,0.2)] hover:border-orange-300 hover:text-orange-700'
              }`}
            >
              Adoptowane
            </button>
          </div>
        </div>

        {/* Status - exclude ADOPTION */}
        <div>
          <h3 className='text-sm font-semibold text-[var(--color-ink)] mb-3'>Status</h3>
          <div className='flex flex-wrap gap-2'>
            {statusOptions
              .filter((opt) => opt.value !== 'ADOPTION')
              .map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => toggleStatus(opt.value)}
                  className={`px-3 py-1.5 text-sm rounded-md border transition-all ${
                    filters.status === opt.value
                      ? 'bg-orange-50 text-orange-700 border-orange-300'
                      : 'bg-white text-[var(--color-ink)] border-[rgba(17,45,78,0.2)] hover:border-orange-300 hover:text-orange-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
          </div>
        </div>

        {/* Origin */}
        <div>
          <h3 className='text-sm font-semibold text-[var(--color-ink)] mb-3'>Pochodzenie</h3>
          <div className='flex flex-wrap gap-2'>
            {originOptions.map((opt) => (
              <button
                key={opt.value}
                onClick={() => toggleOrigin(opt.value)}
                className={`px-3 py-1.5 text-sm rounded-md border transition-all ${
                  filters.origin === opt.value
                    ? 'bg-orange-50 text-orange-700 border-orange-300'
                    : 'bg-white text-[var(--color-ink)] border-[rgba(17,45,78,0.2)] hover:border-orange-300 hover:text-orange-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Lokalizacja - only custom locations */}
        {locations.length > 0 && (
          <div>
            <h3 className='text-sm font-semibold text-[var(--color-ink)] mb-3'>Lokalizacja</h3>
            <div className='flex flex-wrap gap-2'>
              {locations
                .filter((loc: Location) => loc.type !== 'ADOPTION')
                .map((loc: Location) => {
                const locType = locationTypeOptions.find((opt) => opt.value === loc.type);
                const colors = colorClasses[locType?.color as keyof typeof colorClasses] || colorClasses.orange;
                const isActive = filters.locationFilter === String(loc.id);

                return (
                  <button
                    key={loc.id}
                    onClick={() => toggleLocation(String(loc.id))}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-sm rounded-md border transition-all ${
                      isActive
                        ? 'bg-orange-50 border-orange-300'
                        : 'bg-white border-[rgba(17,45,78,0.2)] hover:border-orange-300'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 ${colors.bg} ${colors.text} ${colors.border} border rounded flex items-center justify-center font-bold text-xs`}
                      title={locType?.label}
                    >
                      {locType?.abbr}
                    </span>
                    <span className={isActive ? 'text-orange-700' : 'text-[var(--color-ink)]'}>
                      {loc.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};

// Active Filters Component
const ActiveFilters = ({ filters, searchTerm, setFilters, setSearchTerm, locations }: any) => {
  const hasActiveFilters =
    filters.status ||
    filters.origin ||
    searchTerm ||
    filters.locationFilter;

  if (!hasActiveFilters) return null;

  const getStatusLabel = (value: string) => {
    return statusOptions.find((opt) => opt.value === value)?.label || value;
  };

  const getOriginLabel = (value: string) => {
    return originOptions.find((opt) => opt.value === value)?.label || value;
  };

  const getLocationFilterLabel = (value: string) => {
    if (value === 'user') return 'Moje lokalizacje';
    if (value === 'all') return 'Wszystkie zwierzęta';
    if (value === 'adopted') return 'Adoptowane';
    const location = locations.find((loc: Location) => loc.id === parseInt(value));
    if (location) {
      const locType = locationTypeOptions.find(opt => opt.value === location.type);
      return `${location.name} [${locType?.abbr}]`;
    }
    return value;
  };

  const removeFilter = (filterName: string) => {
    if (filterName === 'search') {
      setSearchTerm('');
    } else if (filterName === 'locationFilter') {
      setFilters((prev: Filters) => ({ ...prev, locationFilter: 'user' }));
    } else {
      setFilters((prev: Filters) => ({ ...prev, [filterName]: '' }));
    }
  };

  const clearAll = () => {
    setFilters((prev: Filters) => ({ ...prev, status: '', origin: '', locationFilter: 'user' }));
    setSearchTerm('');
  };

  return (
    <div className='flex flex-wrap items-center gap-2'>
      <span className='text-sm muted'>Aktywne filtry:</span>
      {filters.locationFilter && (
        <FilterPill
          label='Widok'
          value={getLocationFilterLabel(filters.locationFilter)}
          onRemove={() => removeFilter('locationFilter')}
        />
      )}
      {searchTerm && (
        <FilterPill label='Szukaj' value={searchTerm} onRemove={() => removeFilter('search')} />
      )}
      {filters.status && (
        <FilterPill
          label='Status'
          value={getStatusLabel(filters.status)}
          onRemove={() => removeFilter('status')}
        />
      )}
      {filters.origin && (
        <FilterPill
          label='Pochodzenie'
          value={getOriginLabel(filters.origin)}
          onRemove={() => removeFilter('origin')}
        />
      )}
      <button
        onClick={clearAll}
        className='text-sm text-[var(--color-accent)] hover:text-[var(--color-accent-dark)] font-medium inline-flex items-center gap-1'
      >
        <RotateCcw className='h-3 w-3' />
        Wyczyść
      </button>
    </div>
  );
};

// Filter Pill Component
const FilterPill = ({ label, value, onRemove }: { label: string; value: string; onRemove: () => void }) => (
  <div className='inline-flex items-center gap-2 px-3 py-1 bg-[rgba(17,45,78,0.06)] text-[var(--color-ink)] rounded-md text-sm border border-[rgba(17,45,78,0.12)]'>
    <span className='font-medium'>{label}:</span>
    <span className='max-w-[150px] truncate'>{value}</span>
    <button
      onClick={onRemove}
      className='hover:bg-[rgba(17,45,78,0.1)] rounded-full p-0.5 transition-colors'
      aria-label={`Usuń filtr ${label}`}
    >
      <X className='h-3 w-3' />
    </button>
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
            Lokalizacja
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
            <td className='px-6 py-4 muted'>
              {animal.estimatedBirthDate ? calculateAge(animal.estimatedBirthDate) : 'Nieznany'}
            </td>
            <td className='px-6 py-4'>
              {animal.status === 'ADOPTION' ? (
                <div className='inline-flex items-center gap-2'>
                  <LocationTypeBadge type="ADOPTION" size="sm" />
                  <span className='text-sm text-blue-700 font-medium'>Adoptowany</span>
                </div>
              ) : animal.currentLocation ? (
                <div className='inline-flex items-center gap-2'>
                  <LocationTypeBadge type={animal.currentLocation.type} size="sm" />
                  <span className='text-sm text-gray-700'>{animal.currentLocation.name}</span>
                </div>
              ) : (
                <span className='text-sm muted'>Brak lokalizacji</span>
              )}
            </td>
            <td className='px-6 py-4 text-right'>
              <Link
                href={`/animals/${animal.id}`}
                className='btn-outline inline-flex items-center gap-2 border-[var(--color-primary)] text-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-white text-sm'
              >
                <Eye className='h-4 w-4' aria-hidden='true' />
                Szczegóły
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
          <div className='p-4 space-y-2'>
            <h3 className='text-lg font-semibold text-[var(--color-ink)] truncate'>
              {animal.name}
            </h3>
            <p className='text-sm muted'>
              {animal.species === 'DOG' ? 'Pies' : 'Kot'}, {animal.estimatedBirthDate ? calculateAge(animal.estimatedBirthDate) : 'Wiek nieznany'}
            </p>
            {animal.status === 'ADOPTION' ? (
              <div className='inline-flex items-center gap-2'>
                <LocationTypeBadge type="ADOPTION" size="sm" />
                <span className='text-sm text-blue-700 font-medium'>Adoptowany</span>
              </div>
            ) : animal.currentLocation ? (
              <div className='inline-flex items-center gap-2 max-w-full'>
                <LocationTypeBadge type={animal.currentLocation.type} size="sm" />
                <span className='text-sm text-gray-700 truncate'>{animal.currentLocation.name}</span>
              </div>
            ) : (
              <span className='text-sm muted'>Brak lokalizacji</span>
            )}
          </div>
        </div>
      </Link>
    ))}
  </div>
);
