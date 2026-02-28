'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createPortal } from 'react-dom';
import {
  MapPin, Edit, XCircle, Check, Plus, SlidersHorizontal, X, RotateCcw,
  Users, ShieldCheck, UserCircle, Trash2,
} from 'lucide-react';
import { authorizedFetch } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { Location, UserProfile } from '@/types';
import { locationTypeOptions } from '@/types/enums';
import Navigation from '@/components/Navigation';
import LocationTypeBadge from '@/components/LocationTypeBadge';

type Tab = 'locations' | 'users';

interface AdminUser {
  id: number;
  email: string;
  name?: string | null;
  role: 'ADMIN' | 'USER';
  isActive: boolean;
  createdAt: string;
}

export default function KonfiguracjaPage() {
  const [activeTab, setActiveTab] = useState<Tab>('locations');

  // — locations state —
  const [locations, setLocations] = useState<Location[]>([]);
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);
  const [locationFormData, setLocationFormData] = useState({
    name: '',
    type: 'FOUNDATION' as any,
    address: '',
    city: '',
    phone: '',
    email: '',
    notes: '',
  });

  // — users state —
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [newUserForm, setNewUserForm] = useState({
    email: '',
    password: '',
    name: '',
    role: 'USER',
  });
  const [showEditUserModal, setShowEditUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [editUserForm, setEditUserForm] = useState({ name: '', email: '' });

  // — shared state —
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const { showToast } = useToast();

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (!token) {
      router.push('/login');
      return;
    }
    Promise.all([fetchUserProfile(), fetchLocations(), fetchUsers()]);
  }, [router]);

  const fetchUserProfile = async () => {
    try {
      const res = await authorizedFetch('/api/user/profile');
      if (!res.ok) throw new Error('Nie udało się pobrać profilu');
      const data: UserProfile = await res.json();
      setUserProfile(data);
      localStorage.setItem('userRole', data.role);
      if (data.role !== 'ADMIN') {
        router.push('/dashboard');
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const fetchLocations = async () => {
    try {
      const res = await authorizedFetch('/api/locations?isActive=');
      if (!res.ok) throw new Error('Nie udało się pobrać lokalizacji');
      const data: Location[] = await res.json();
      setLocations(data);
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await authorizedFetch('/api/admin/users');
      if (!res.ok) return;
      const data: AdminUser[] = await res.json();
      setUsers(data);
    } catch {
      // silently fail — will surface when tab is opened
    }
  };

  // — location handlers —
  const handleCreateLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await authorizedFetch('/api/locations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(locationFormData),
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Nie udało się utworzyć lokalizacji');
      }
      showToast('Lokalizacja została utworzona', 'success');
      setShowCreateModal(false);
      resetLocationForm();
      await fetchLocations();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleUpdateLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLocation) return;
    try {
      const res = await authorizedFetch(`/api/locations/${editingLocation.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(locationFormData),
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Nie udało się zaktualizować lokalizacji');
      }
      showToast('Lokalizacja została zaktualizowana', 'success');
      setShowEditModal(false);
      setEditingLocation(null);
      await fetchLocations();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDeactivateLocation = async (locationId: number) => {
    if (!confirm('Czy na pewno chcesz dezaktywować tę lokalizację?')) return;
    try {
      const res = await authorizedFetch(`/api/locations/${locationId}`, { method: 'DELETE' });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Nie udało się dezaktywować lokalizacji');
      }
      showToast('Lokalizacja została dezaktywowana', 'success');
      await fetchLocations();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const resetLocationForm = () => {
    setLocationFormData({ name: '', type: 'FOUNDATION', address: '', city: '', phone: '', email: '', notes: '' });
  };

  const openCreateModal = () => {
    resetLocationForm();
    setShowCreateModal(true);
  };

  const openEditModal = (location: Location) => {
    setEditingLocation(location);
    setLocationFormData({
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

  const clearTypeFilter = () => setTypeFilter('');

  const filteredLocations = typeFilter
    ? locations.filter((loc) => loc.type === typeFilter && loc.type !== 'ADOPTION')
    : locations.filter((loc) => loc.type !== 'ADOPTION');

  // — user handlers —
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await authorizedFetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: newUserForm.email,
          password: newUserForm.password,
          name: newUserForm.name || undefined,
          role: newUserForm.role,
        }),
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Nie udało się utworzyć użytkownika');
      }
      showToast('Użytkownik został utworzony', 'success');
      setShowCreateUserModal(false);
      setNewUserForm({ email: '', password: '', name: '', role: 'USER' });
      await fetchUsers();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleChangeRole = async (userId: number, currentRole: 'ADMIN' | 'USER') => {
    const newRole = currentRole === 'ADMIN' ? 'USER' : 'ADMIN';
    try {
      const res = await authorizedFetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Nie udało się zmienić roli');
      }
      showToast('Rola użytkownika została zmieniona', 'success');
      await fetchUsers();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleActive = async (userId: number, currentActive: boolean) => {
    const action = currentActive ? 'dezaktywować' : 'aktywować';
    if (!confirm(`Czy na pewno chcesz ${action} to konto?`)) return;
    try {
      const res = await authorizedFetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !currentActive }),
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Nie udało się zmienić statusu konta');
      }
      showToast(currentActive ? 'Konto zostało dezaktywowane' : 'Konto zostało aktywowane', 'success');
      await fetchUsers();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const openEditUserModal = (u: AdminUser) => {
    setEditingUser(u);
    setEditUserForm({ name: u.name || '', email: u.email });
    setShowEditUserModal(true);
  };

  const handleEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    try {
      const res = await authorizedFetch(`/api/admin/users/${editingUser.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editUserForm.name, email: editUserForm.email }),
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Nie udało się zaktualizować użytkownika');
      }
      showToast('Dane użytkownika zostały zaktualizowane', 'success');
      setShowEditUserModal(false);
      setEditingUser(null);
      await fetchUsers();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteUser = async (userId: number, userEmail: string) => {
    if (!confirm(`Czy na pewno chcesz usunąć konto użytkownika ${userEmail}? Tej operacji nie można cofnąć.`)) return;
    try {
      const res = await authorizedFetch(`/api/admin/users/${userId}`, { method: 'DELETE' });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Nie udało się usunąć użytkownika');
      }
      showToast('Użytkownik został usunięty', 'success');
      await fetchUsers();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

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

  const isSelf = (userId: number) => userId === userProfile?.id;

  return (
    <div className="page-shell">
      <Navigation userProfile={userProfile} />

      {/* Mobile Filter Drawer — only for locations tab */}
      {activeTab === 'locations' && isMobileFilterOpen && (
        <div className="fixed inset-0 bg-white z-[9999] md:hidden overflow-y-auto">
          <div className="sticky top-0 bg-white border-b border-[rgba(17,45,78,0.1)] px-4 py-3 flex items-center justify-between shadow-sm z-10">
            <h2 className="text-lg font-semibold text-[var(--color-ink)]">Filtry</h2>
            <button
              onClick={() => setIsMobileFilterOpen(false)}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              aria-label="Zamknij filtry"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="p-4 space-y-6">
            <div>
              <h3 className="text-sm font-semibold text-[var(--color-ink)] mb-3">Typ lokalizacji</h3>
              <div className="space-y-2">
                {locationTypeOptions
                  .filter(type => type.value !== 'ADOPTION')
                  .map((type) => (
                    <button
                      key={type.value}
                      onClick={() => {
                        setTypeFilter(typeFilter === type.value ? '' : type.value);
                        setIsMobileFilterOpen(false);
                      }}
                      className={`w-full px-4 py-3 rounded-md text-sm font-medium transition-colors text-left ${
                        typeFilter === type.value
                          ? 'bg-blue-50 text-blue-700 border-2 border-blue-300'
                          : 'bg-gray-50 text-gray-700 border-2 border-gray-200 hover:bg-gray-100'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <LocationTypeBadge type={type.value as any} size="sm" />
                        <span>{type.label}</span>
                      </div>
                    </button>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 animate-fade-up">
        {/* Tab switcher */}
        <div className="mb-6 flex gap-2 border-b border-[var(--color-border)] pb-0">
          <button
            onClick={() => setActiveTab('locations')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
              activeTab === 'locations'
                ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                : 'border-transparent text-[var(--color-ink-soft)] hover:text-[var(--color-ink)]'
            }`}
          >
            <MapPin className="h-4 w-4" />
            Lokalizacje
          </button>
          <button
            onClick={() => setActiveTab('users')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
              activeTab === 'users'
                ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                : 'border-transparent text-[var(--color-ink-soft)] hover:text-[var(--color-ink)]'
            }`}
          >
            <Users className="h-4 w-4" />
            Użytkownicy
          </button>
        </div>

        {/* ─── LOCATIONS TAB ─── */}
        {activeTab === 'locations' && (
          <>
            {/* Create Button - Desktop Only */}
            <div className="mb-6 hidden md:flex justify-end">
              <button
                onClick={openCreateModal}
                className="btn-outline inline-flex items-center gap-2"
              >
                <MapPin className="h-4 w-4" />
                Utwórz nową lokalizację
              </button>
            </div>

            {/* Mobile Filter Button */}
            <div className="mb-6 md:hidden flex items-center justify-between">
              <div className="text-sm muted">
                Wyświetlono <span className="font-semibold text-[var(--color-ink)]">{filteredLocations.length}</span> lokalizacji
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsMobileFilterOpen(true)}
                  className="relative p-2 text-[var(--color-ink)] hover:text-[var(--color-primary)] transition-colors"
                  aria-label="Otwórz filtry"
                >
                  <SlidersHorizontal className="h-5 w-5" />
                  {typeFilter && (
                    <span className="absolute -top-1 -right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-xs font-bold text-white bg-orange-500 rounded-full">
                      1
                    </span>
                  )}
                </button>
                {typeFilter && (
                  <button
                    onClick={clearTypeFilter}
                    className="p-2 text-[var(--color-ink)] hover:text-orange-600 transition-colors"
                    aria-label="Wyczyść filtry"
                  >
                    <RotateCcw className="h-5 w-5" />
                  </button>
                )}
              </div>
            </div>

            {/* Desktop Type Tabs */}
            <div className="mb-6 hidden md:flex flex-wrap gap-2">
              {locationTypeOptions
                .filter(type => type.value !== 'ADOPTION')
                .map((type) => (
                  <button
                    key={type.value}
                    onClick={() => setTypeFilter(typeFilter === type.value ? '' : type.value)}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                      typeFilter === type.value
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {type.label}
                  </button>
                ))}
            </div>

            {filteredLocations.length === 0 ? (
              <div className="panel p-8 text-center text-sm muted">
                Brak lokalizacji tego typu.
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden md:block panel overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nazwa</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Miasto</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Liczba zwierząt</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Akcje</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {filteredLocations.map((location) => (
                          <tr key={location.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <LocationTypeBadge type={location.type} size="sm" />
                                <span className="text-sm font-medium text-gray-900">{location.name}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{location.city || '-'}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{location._count?.animals || 0}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm">
                              {location.isActive ? (
                                <span className="inline-flex items-center gap-1 text-green-600">
                                  <Check className="h-4 w-4" />Aktywna
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-red-600">
                                  <XCircle className="h-4 w-4" />Nieaktywna
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                              <div className="flex items-center justify-end gap-2">
                                <button onClick={() => openEditModal(location)} className="text-blue-600 hover:text-blue-900">
                                  <Edit className="h-4 w-4" />
                                </button>
                                {location.isActive && (
                                  <button onClick={() => handleDeactivateLocation(location.id)} className="text-red-600 hover:text-red-900">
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
                </div>

                {/* Mobile Cards */}
                <div className="md:hidden space-y-3">
                  {filteredLocations.map((location) => (
                    <div key={location.id} className="panel p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <LocationTypeBadge type={location.type} size="sm" />
                          <h3 className="text-sm font-semibold text-gray-900 truncate">{location.name}</h3>
                        </div>
                        {location.isActive ? (
                          <span className="inline-flex items-center gap-1 text-xs text-green-600 flex-shrink-0 ml-2">
                            <Check className="h-3 w-3" />Aktywna
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-red-600 flex-shrink-0 ml-2">
                            <XCircle className="h-3 w-3" />Nieaktywna
                          </span>
                        )}
                      </div>
                      <div className="space-y-2 text-sm mb-4">
                        <div className="flex justify-between">
                          <span className="text-gray-500">Miasto:</span>
                          <span className="text-gray-900 font-medium">{location.city || '-'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Liczba zwierząt:</span>
                          <span className="text-gray-900 font-medium">{location._count?.animals || 0}</span>
                        </div>
                      </div>
                      <div className="flex gap-2 pt-3 border-t border-gray-100">
                        <button
                          onClick={() => openEditModal(location)}
                          className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
                        >
                          <Edit className="h-4 w-4" />Edytuj
                        </button>
                        {location.isActive && (
                          <button
                            onClick={() => handleDeactivateLocation(location.id)}
                            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors"
                          >
                            <XCircle className="h-4 w-4" />Dezaktywuj
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {/* Location Modals */}
            {showCreateModal && (
              <Modal title="Utwórz nową lokalizację" onClose={() => setShowCreateModal(false)}>
                <form onSubmit={handleCreateLocation}>
                  <LocationForm formData={locationFormData} setFormData={setLocationFormData} />
                  <div className="mt-6 flex justify-end gap-3">
                    <button type="button" onClick={() => setShowCreateModal(false)} className="btn-outline">Anuluj</button>
                    <button type="submit" className="btn-primary">Utwórz</button>
                  </div>
                </form>
              </Modal>
            )}
            {showEditModal && editingLocation && (
              <Modal title="Edytuj lokalizację" onClose={() => { setShowEditModal(false); setEditingLocation(null); }}>
                <form onSubmit={handleUpdateLocation}>
                  <LocationForm formData={locationFormData} setFormData={setLocationFormData} />
                  <div className="mt-6 flex justify-end gap-3">
                    <button type="button" onClick={() => { setShowEditModal(false); setEditingLocation(null); }} className="btn-outline">Anuluj</button>
                    <button type="submit" className="btn-primary">Zapisz zmiany</button>
                  </div>
                </form>
              </Modal>
            )}
          </>
        )}

        {/* ─── USERS TAB ─── */}
        {activeTab === 'users' && (
          <>
            {/* Create Button - Desktop Only */}
            <div className="mb-6 hidden md:flex justify-end">
              <button
                onClick={() => setShowCreateUserModal(true)}
                className="btn-outline inline-flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Dodaj użytkownika
              </button>
            </div>

            {users.length === 0 ? (
              <div className="panel p-8 text-center text-sm muted">
                Brak użytkowników.
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden md:block panel overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Użytkownik</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rola</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Akcje</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {users.map((u) => (
                          <tr key={u.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <UserCircle className="h-5 w-5 text-gray-400 flex-shrink-0" />
                                <div>
                                  {u.name && <div className="text-sm font-medium text-gray-900">{u.name}</div>}
                                  <div className={`text-sm ${u.name ? 'text-gray-500' : 'font-medium text-gray-900'}`}>{u.email}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              {u.role === 'ADMIN' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-700">
                                  <ShieldCheck className="h-3 w-3" />Administrator
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                                  <UserCircle className="h-3 w-3" />Użytkownik
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm">
                              {u.isActive ? (
                                <span className="inline-flex items-center gap-1 text-green-600">
                                  <Check className="h-4 w-4" />Aktywny
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-red-600">
                                  <XCircle className="h-4 w-4" />Nieaktywny
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                              <div className="flex items-center justify-end gap-3">
                                <button
                                  onClick={() => openEditUserModal(u)}
                                  className="text-blue-600 hover:text-blue-900"
                                  title="Edytuj dane użytkownika"
                                >
                                  <Edit className="h-4 w-4" />
                                </button>
                                <button
                                  onClick={() => handleChangeRole(u.id, u.role)}
                                  disabled={isSelf(u.id)}
                                  className="text-blue-600 hover:text-blue-900 disabled:opacity-30 disabled:cursor-not-allowed text-xs font-medium"
                                  title={u.role === 'ADMIN' ? 'Zdegraduj do użytkownika' : 'Awansuj do administratora'}
                                >
                                  {u.role === 'ADMIN' ? 'Zdegraduj' : 'Awansuj'}
                                </button>
                                <button
                                  onClick={() => handleToggleActive(u.id, u.isActive)}
                                  disabled={isSelf(u.id)}
                                  className={`text-xs font-medium disabled:opacity-30 disabled:cursor-not-allowed ${u.isActive ? 'text-yellow-600 hover:text-yellow-800' : 'text-green-600 hover:text-green-800'}`}
                                >
                                  {u.isActive ? 'Dezaktywuj' : 'Aktywuj'}
                                </button>
                                <button
                                  onClick={() => handleDeleteUser(u.id, u.email)}
                                  disabled={isSelf(u.id)}
                                  className="text-red-600 hover:text-red-900 disabled:opacity-30 disabled:cursor-not-allowed"
                                  title="Usuń użytkownika"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Mobile Cards */}
                <div className="md:hidden space-y-3">
                  {users.map((u) => (
                    <div key={u.id} className="panel p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1 min-w-0">
                          {u.name && <div className="text-sm font-semibold text-gray-900">{u.name}</div>}
                          <div className="text-sm text-gray-500 truncate">{u.email}</div>
                        </div>
                        {u.isActive ? (
                          <span className="inline-flex items-center gap-1 text-xs text-green-600 flex-shrink-0 ml-2">
                            <Check className="h-3 w-3" />Aktywny
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-red-600 flex-shrink-0 ml-2">
                            <XCircle className="h-3 w-3" />Nieaktywny
                          </span>
                        )}
                      </div>
                      <div className="mb-4">
                        {u.role === 'ADMIN' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-700">
                            <ShieldCheck className="h-3 w-3" />Administrator
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                            <UserCircle className="h-3 w-3" />Użytkownik
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2 pt-3 border-t border-gray-100">
                        <button
                          onClick={() => openEditUserModal(u)}
                          className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 text-sm font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
                        >
                          <Edit className="h-4 w-4" />Edytuj
                        </button>
                        {!isSelf(u.id) && (
                          <>
                            <button
                              onClick={() => handleChangeRole(u.id, u.role)}
                              className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 text-sm font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
                            >
                              {u.role === 'ADMIN' ? 'Zdegraduj' : 'Awansuj'}
                            </button>
                            <button
                              onClick={() => handleToggleActive(u.id, u.isActive)}
                              className={`flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 text-sm font-medium rounded-lg border transition-colors ${
                                u.isActive
                                  ? 'text-yellow-700 bg-yellow-50 border-yellow-200 hover:bg-yellow-100'
                                  : 'text-green-700 bg-green-50 border-green-200 hover:bg-green-100'
                              }`}
                            >
                              {u.isActive ? 'Dezaktywuj' : 'Aktywuj'}
                            </button>
                            <button
                              onClick={() => handleDeleteUser(u.id, u.email)}
                              className="inline-flex items-center justify-center px-3 py-2 text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {/* Create User Modal */}
            {showCreateUserModal && (
              <Modal title="Dodaj użytkownika" onClose={() => setShowCreateUserModal(false)}>
                <form onSubmit={handleCreateUser}>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium muted mb-1">Email *</label>
                      <input
                        type="email"
                        value={newUserForm.email}
                        onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                        className="input-field"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium muted mb-1">Hasło * (min. 6 znaków)</label>
                      <input
                        type="password"
                        value={newUserForm.password}
                        onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                        className="input-field"
                        minLength={6}
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium muted mb-1">Imię i nazwisko *</label>
                      <input
                        type="text"
                        value={newUserForm.name}
                        onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                        className="input-field"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium muted mb-1">Rola</label>
                      <select
                        value={newUserForm.role}
                        onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}
                        className="input-field input-select"
                      >
                        <option value="USER">Użytkownik</option>
                        <option value="ADMIN">Administrator</option>
                      </select>
                    </div>
                  </div>
                  <div className="mt-6 flex justify-end gap-3">
                    <button type="button" onClick={() => setShowCreateUserModal(false)} className="btn-outline">Anuluj</button>
                    <button type="submit" className="btn-primary">Dodaj użytkownika</button>
                  </div>
                </form>
              </Modal>
            )}

            {/* Edit User Modal */}
            {showEditUserModal && editingUser && (
              <Modal
                title="Edytuj dane użytkownika"
                onClose={() => { setShowEditUserModal(false); setEditingUser(null); }}
              >
                <form onSubmit={handleEditUser}>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium muted mb-1">Imię i nazwisko *</label>
                      <input
                        type="text"
                        value={editUserForm.name}
                        onChange={(e) => setEditUserForm({ ...editUserForm, name: e.target.value })}
                        className="input-field"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium muted mb-1">Email *</label>
                      <input
                        type="email"
                        value={editUserForm.email}
                        onChange={(e) => setEditUserForm({ ...editUserForm, email: e.target.value })}
                        className="input-field"
                        required
                      />
                    </div>
                  </div>
                  <div className="mt-6 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => { setShowEditUserModal(false); setEditingUser(null); }}
                      className="btn-outline"
                    >
                      Anuluj
                    </button>
                    <button type="submit" className="btn-primary">Zapisz zmiany</button>
                  </div>
                </form>
              </Modal>
            )}
          </>
        )}
      </main>

      {/* FAB - Mobile only */}
      {activeTab === 'locations' && !showCreateModal && !showEditModal && (
        <button
          onClick={openCreateModal}
          className="md:hidden fixed bottom-6 right-6 z-[9998] w-14 h-14 bg-[var(--color-primary)] text-white rounded-full shadow-lg hover:shadow-xl flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 border-2 border-white"
          aria-label="Utwórz nową lokalizację"
        >
          <Plus className="h-6 w-6" strokeWidth={2.5} />
        </button>
      )}
      {activeTab === 'users' && !showCreateUserModal && (
        <button
          onClick={() => setShowCreateUserModal(true)}
          className="md:hidden fixed bottom-6 right-6 z-[9998] w-14 h-14 bg-[var(--color-primary)] text-white rounded-full shadow-lg hover:shadow-xl flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 border-2 border-white"
          aria-label="Dodaj użytkownika"
        >
          <Plus className="h-6 w-6" strokeWidth={2.5} />
        </button>
      )}
    </div>
  );
}

// ─── Shared Modal component ───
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

// ─── Location Form component ───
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
