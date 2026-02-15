'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Save, X, MapPin } from 'lucide-react';
import { authorizedFetch } from '@/lib/api';
import { Location, UserProfile } from '@/types';
import { locationTypeOptions } from '@/types/enums';
import Navigation from '@/components/Navigation';
import LocationTypeBadge from '@/components/LocationTypeBadge';

export default function SettingsPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [allLocations, setAllLocations] = useState<Location[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const router = useRouter();

  const [profileData, setProfileData] = useState({
    name: '',
    email: '',
  });

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (!token) {
      router.push('/login');
      return;
    }

    Promise.all([fetchProfile(), fetchAllLocations()]);
  }, [router]);

  const fetchProfile = async () => {
    try {
      const res = await authorizedFetch('/api/user/profile');
      if (!res.ok) throw new Error('Nie udało się pobrać profilu');
      const data: UserProfile = await res.json();
      setProfile(data);
      setProfileData({
        name: data.name || '',
        email: data.email,
      });
      // Cache user role to prevent navigation flash
      localStorage.setItem('userRole', data.role);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAllLocations = async () => {
    try {
      const res = await authorizedFetch('/api/locations');
      if (!res.ok) throw new Error('Nie udało się pobrać lokalizacji');
      const data: Location[] = await res.json();
      setAllLocations(data);
    } catch (err: any) {
      console.error('Error fetching locations:', err);
    }
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await authorizedFetch('/api/user/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileData),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Nie udało się zaktualizować profilu');
      }

      const updatedProfile: UserProfile = await res.json();
      setProfile(updatedProfile);
      setSuccess('Profil został zaktualizowany');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddLocation = async (locationId: number) => {
    setError(null);
    setSuccess(null);

    try {
      const res = await authorizedFetch('/api/user/locations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locationId }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Nie udało się dodać lokalizacji');
      }

      await fetchProfile();
      setSuccess('Lokalizacja została dodana');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleRemoveLocation = async (locationId: number) => {
    setError(null);
    setSuccess(null);

    try {
      const res = await authorizedFetch('/api/user/locations', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locationId }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Nie udało się usunąć lokalizacji');
      }

      await fetchProfile();
      setSuccess('Lokalizacja została usunięta');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const getLocationDisplay = (type: string) => {
    const option = locationTypeOptions.find((opt) => opt.value === type);
    return option ? `[${option.abbr}] ${option.label}` : type;
  };

  const unassignedLocations = allLocations.filter(
    (loc) => loc.type !== 'ADOPTION' && !profile?.locations.some((userLoc) => userLoc.id === loc.id)
  );

  if (isLoading) {
    return (
      <div className="page-shell">
        <div className="text-center py-10">Ładowanie...</div>
      </div>
    );
  }

  return (
    <div className="page-shell">
      <Navigation userProfile={profile} />
      <main className="max-w-4xl mx-auto py-6 px-4 sm:px-6 lg:px-8 animate-fade-up">
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md text-red-700">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-md text-green-700">
            {success}
          </div>
        )}

        {/* Profile Information Section */}
        <div className="panel p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Informacje o profilu</h2>
          <form onSubmit={handleProfileUpdate}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium muted mb-1">
                  Imię i nazwisko
                </label>
                <input
                  type="text"
                  value={profileData.name}
                  onChange={(e) =>
                    setProfileData({ ...profileData, name: e.target.value })
                  }
                  className="input-field"
                  placeholder="Wprowadź imię i nazwisko"
                />
              </div>
              <div>
                <label className="block text-sm font-medium muted mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={profileData.email}
                  onChange={(e) =>
                    setProfileData({ ...profileData, email: e.target.value })
                  }
                  className="input-field"
                  required
                />
              </div>
            </div>
            <div className="mt-4">
              <button
                type="submit"
                disabled={isSaving}
                className="btn-outline inline-flex items-center gap-2"
              >
                <Save className="h-4 w-4" />
                {isSaving ? 'Zapisywanie...' : 'Zapisz zmiany'}
              </button>
            </div>
          </form>
        </div>

        {/* Locations Assignment Section */}
        <div className="panel p-6">
          <h2 className="text-xl font-semibold mb-4">Moje lokalizacje</h2>
          <p className="text-sm muted mb-4">
            Przypisz się do lokalizacji, aby domyślnie widzieć tylko zwierzęta z tych miejsc.
          </p>

          {/* Assigned Locations */}
          {profile && profile.locations.length > 0 ? (
            <div className="mb-6">
              <h3 className="text-sm font-medium muted mb-2">Przypisane lokalizacje:</h3>
              <div className="flex flex-wrap gap-2">
                {profile.locations.map((location) => (
                  <div
                    key={location.id}
                    className="inline-flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-full px-3 py-1.5 text-sm"
                  >
                    <LocationTypeBadge type={location.type} size="sm" />
                    <span className="font-medium">{location.name}</span>
                    <button
                      onClick={() => handleRemoveLocation(location.id)}
                      className="text-red-600 hover:text-red-800 transition-colors"
                      aria-label="Usuń lokalizację"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-md text-sm">
              Nie masz przypisanych lokalizacji. Dodaj lokalizacje, aby zobaczyć określone zwierzęta.
            </div>
          )}

          {/* Add Location */}
          {unassignedLocations.length > 0 ? (
            <div>
              <h3 className="text-sm font-medium muted mb-2">Dodaj lokalizację:</h3>
              <select
                onChange={(e) => {
                  const locationId = parseInt(e.target.value);
                  if (locationId) {
                    handleAddLocation(locationId);
                    e.target.value = '';
                  }
                }}
                className="input-field input-select max-w-md"
                defaultValue=""
              >
                <option value="">Wybierz lokalizację...</option>
                {unassignedLocations.map((location) => {
                  const locType = locationTypeOptions.find(opt => opt.value === location.type);
                  return (
                    <option key={location.id} value={location.id}>
                      {location.name} [{locType?.abbr}]
                    </option>
                  );
                })}
              </select>
            </div>
          ) : (
            <p className="text-sm muted">Jesteś przypisany do wszystkich dostępnych lokalizacji.</p>
          )}
        </div>

        {/* Role Display */}
        {profile && (
          <div className="mt-6 text-center text-sm muted">
            Rola: <span className="font-medium">{profile.role === 'ADMIN' ? 'Administrator' : 'Użytkownik'}</span>
          </div>
        )}
      </main>
    </div>
  );
}
