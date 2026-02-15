'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createPortal } from 'react-dom';
import { MapPin, Edit, XCircle, Check } from 'lucide-react';
import { authorizedFetch } from '@/lib/api';
import { Location, UserProfile } from '@/types';
import { locationTypeOptions } from '@/types/enums';
import Navigation from '@/components/Navigation';
import LocationTypeBadge from '@/components/LocationTypeBadge';

export default function LocationsPage() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>('FOUNDATION');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);
  const router = useRouter();

  const [formData, setFormData] = useState({
    name: '',
    type: 'FOUNDATION' as any,
    address: '',
    city: '',
    phone: '',
    email: '',
    notes: '',
  });

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (!token) {
      router.push('/login');
      return;
    }

    Promise.all([fetchUserProfile(), fetchLocations()]);
  }, [router]);

  const fetchUserProfile = async () => {
    try {
      const res = await authorizedFetch('/api/user/profile');
      if (!res.ok) throw new Error('Nie udało się pobrać profilu');
      const data: UserProfile = await res.json();
      setUserProfile(data);
      // Cache user role to prevent navigation flash
      localStorage.setItem('userRole', data.role);

      // Check if user is admin
      if (data.role !== 'ADMIN') {
        router.push('/dashboard');
      }
    } catch (err: any) {
      setError(err.message);
    }
  };

  const fetchLocations = async () => {
    try {
      const res = await authorizedFetch('/api/locations?isActive=');
      if (!res.ok) throw new Error('Nie udało się pobrać lokalizacji');
      const data: Location[] = await res.json();
      setLocations(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    try {
      const res = await authorizedFetch('/api/locations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Nie udało się utworzyć lokalizacji');
      }

      setSuccess('Lokalizacja została utworzona');
      setShowCreateModal(false);
      setFormData({
        name: '',
        type: 'FOUNDATION',
        address: '',
        city: '',
        phone: '',
        email: '',
        notes: '',
      });
      await fetchLocations();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleUpdateLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLocation) return;

    setError(null);
    setSuccess(null);

    try {
      const res = await authorizedFetch(`/api/locations/${editingLocation.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Nie udało się zaktualizować lokalizacji');
      }

      setSuccess('Lokalizacja została zaktualizowana');
      setShowEditModal(false);
      setEditingLocation(null);
      await fetchLocations();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDeactivateLocation = async (locationId: number) => {
    if (!confirm('Czy na pewno chcesz dezaktywować tę lokalizację?')) return;

    setError(null);
    setSuccess(null);

    try {
      const res = await authorizedFetch(`/api/locations/${locationId}`, {
        method: 'DELETE',
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Nie udało się dezaktywować lokalizacji');
      }

      setSuccess('Lokalizacja została dezaktywowana');
      await fetchLocations();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const openCreateModal = () => {
    setFormData({
      name: '',
      type: activeTab as any,
      address: '',
      city: '',
      phone: '',
      email: '',
      notes: '',
    });
    setShowCreateModal(true);
  };

  const openEditModal = (location: Location) => {
    setEditingLocation(location);
    setFormData({
      name: location.name,
      type: location.type,
      address: location.address || '',
      city: location.city || '',
      phone: location.phone || '',
      email: location.email || '',
      notes: location.notes || '',
    });
    setShowEditModal(true);
  };

  const getLocationDisplay = (type: string) => {
    const option = locationTypeOptions.find((opt) => opt.value === type);
    return option ? `[${option.abbr}] ${option.label}` : type;
  };

  const locationsByType = locations.filter((loc) => loc.type === activeTab);

  if (isLoading) {
    return (
      <div className="page-shell">
        <div className="text-center py-10">Ładowanie...</div>
      </div>
    );
  }

  if (userProfile?.role !== 'ADMIN') {
    return null;
  }

  return (
    <div className="page-shell">
      <Navigation userProfile={userProfile} />
      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 animate-fade-up">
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

        {/* Create Button */}
        <div className="mb-6 flex justify-end">
          <button
            onClick={openCreateModal}
            className="btn-outline inline-flex items-center gap-2"
          >
            <MapPin className="h-4 w-4" />
            Utwórz nową lokalizację
          </button>
        </div>

        {/* Tabs */}
        <div className="mb-6 flex flex-wrap gap-2">
          {locationTypeOptions
            .filter(type => type.value !== 'ADOPTION')
            .map((type) => (
              <button
                key={type.value}
                onClick={() => setActiveTab(type.value)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === type.value
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {type.label}
              </button>
            ))}
        </div>

        {/* Locations Table */}
        <div className="panel overflow-hidden">
          {locationsByType.length === 0 ? (
            <div className="p-8 text-center text-sm muted">
              Brak lokalizacji tego typu.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Nazwa
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Miasto
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Liczba zwierząt
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Akcje
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {locationsByType.map((location) => (
                    <tr key={location.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <LocationTypeBadge type={location.type} size="sm" />
                          <span className="text-sm font-medium text-gray-900">{location.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {location.city || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {location._count?.animals || 0}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {location.isActive ? (
                          <span className="inline-flex items-center gap-1 text-green-600">
                            <Check className="h-4 w-4" />
                            Aktywna
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-red-600">
                            <XCircle className="h-4 w-4" />
                            Nieaktywna
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openEditModal(location)}
                            className="text-blue-600 hover:text-blue-900"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          {location.isActive && (
                            <button
                              onClick={() => handleDeactivateLocation(location.id)}
                              className="text-red-600 hover:text-red-900"
                            >
                              <XCircle className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Create Modal */}
        {showCreateModal && (
          <Modal
            title="Utwórz nową lokalizację"
            onClose={() => setShowCreateModal(false)}
          >
            <form onSubmit={handleCreateLocation}>
              <LocationForm formData={formData} setFormData={setFormData} />
              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn-outline"
                >
                  Anuluj
                </button>
                <button type="submit" className="btn-primary">
                  Utwórz
                </button>
              </div>
            </form>
          </Modal>
        )}

        {/* Edit Modal */}
        {showEditModal && editingLocation && (
          <Modal
            title="Edytuj lokalizację"
            onClose={() => {
              setShowEditModal(false);
              setEditingLocation(null);
            }}
          >
            <form onSubmit={handleUpdateLocation}>
              <LocationForm formData={formData} setFormData={setFormData} />
              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    setEditingLocation(null);
                  }}
                  className="btn-outline"
                >
                  Anuluj
                </button>
                <button type="submit" className="btn-primary">
                  Zapisz zmiany
                </button>
              </div>
            </form>
          </Modal>
        )}
      </main>
    </div>
  );
}

const Modal = ({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  if (!mounted) return null;

  return createPortal(
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold">{title}</h2>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>,
    document.body
  );
};

const LocationForm = ({
  formData,
  setFormData,
}: {
  formData: any;
  setFormData: (data: any) => void;
}) => (
  <div className="space-y-4">
    <div>
      <label className="block text-sm font-medium muted mb-1">Nazwa *</label>
      <input
        type="text"
        value={formData.name}
        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
        className="input-field"
        required
      />
    </div>
    <div>
      <label className="block text-sm font-medium muted mb-1">Typ *</label>
      <select
        value={formData.type}
        onChange={(e) => setFormData({ ...formData, type: e.target.value })}
        className="input-field input-select"
        required
      >
        {locationTypeOptions
          .filter(opt => opt.value !== 'ADOPTION')
          .map((opt) => (
            <option key={opt.value} value={opt.value}>
              [{opt.abbr}] {opt.label}
            </option>
          ))}
      </select>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <label className="block text-sm font-medium muted mb-1">Adres</label>
        <input
          type="text"
          value={formData.address}
          onChange={(e) => setFormData({ ...formData, address: e.target.value })}
          className="input-field"
        />
      </div>
      <div>
        <label className="block text-sm font-medium muted mb-1">Miasto</label>
        <input
          type="text"
          value={formData.city}
          onChange={(e) => setFormData({ ...formData, city: e.target.value })}
          className="input-field"
        />
      </div>
      <div>
        <label className="block text-sm font-medium muted mb-1">Telefon</label>
        <input
          type="tel"
          value={formData.phone}
          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
          className="input-field"
        />
      </div>
      <div>
        <label className="block text-sm font-medium muted mb-1">Email</label>
        <input
          type="email"
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          className="input-field"
        />
      </div>
    </div>
    <div>
      <label className="block text-sm font-medium muted mb-1">Notatki</label>
      <textarea
        value={formData.notes}
        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
        className="input-field"
        rows={3}
      />
    </div>
  </div>
);
