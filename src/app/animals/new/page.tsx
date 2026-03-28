// src/app/animals/new/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Bookmark, Sparkles, Loader2 } from 'lucide-react';

import { authorizedFetch } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { Location, UserProfile } from '@/types';
import { locationTypeOptions } from '@/types/enums';
import { monthInputToDate } from '@/lib/age';
import Navigation from '@/components/Navigation';

// Re-using the enums from the schema would be ideal, but for now, we define them here.
const speciesOptions = [
  { value: 'DOG', label: 'Pies' },
  { value: 'CAT', label: 'Kot' },
];

const genderOptions = [
  { value: 'MALE', label: 'Samiec' },
  { value: 'FEMALE', label: 'Samica' },
];

const originOptions = [
  { value: 'FOUND', label: 'Znaleziony' },
  { value: 'INTERVENTION', label: 'Interwencja' },
  { value: 'VET', label: 'Od weterynarza' },
  { value: 'RETURN', label: 'Zwrot z adopcji' },
];

const emptyAdoptionForm = {
  adopterName: '',
  adopterAddress: '',
  adopterPhone: '',
  adopterEmail: '',
  adoptionNotes: '',
};

export default function NewAnimalPage() {
  const router = useRouter();
  const [locations, setLocations] = useState<Location[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    species: 'DOG',
    age: '', // Legacy field - kept for backward compatibility
    estimatedBirthMonth: new Date().toISOString().slice(0, 7), // Format: YYYY-MM
    gender: 'MALE',
    color: '',
    distinguishingFeatures: '',
    chipNumber: '',
    sterilized: false,
    healthHistory: '',
    locationFound: '',
    origin: 'FOUND',
    status: 'FOUNDATION',
    currentLocationId: 0,
    notes: '',
  });
  const [adoptionForm, setAdoptionForm] = useState(emptyAdoptionForm);
  const [isAdoptionLocation, setIsAdoptionLocation] = useState(false);
  const [selectedPhotos, setSelectedPhotos] = useState<File[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [autoFilledFields, setAutoFilledFields] = useState<Set<string>>(new Set());
  const { showToast } = useToast();

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch user profile
        const profileRes = await authorizedFetch('/api/user/profile');
        if (profileRes.ok) {
          const profileData: UserProfile = await profileRes.json();
          setUserProfile(profileData);
          // Cache user role to prevent navigation flash
          localStorage.setItem('userRole', profileData.role);
        }

        // Fetch locations
        const locRes = await authorizedFetch('/api/locations');
        if (!locRes.ok) throw new Error('Nie udało się pobrać lokalizacji');
        const data: Location[] = await locRes.json();
        setLocations(data);
        // Set default location to first foundation or first location
        const defaultLocation = data.find(l => l.type === 'FOUNDATION') || data[0];
        if (defaultLocation) {
          setFormData(prev => ({ ...prev, currentLocationId: defaultLocation.id }));
        }
      } catch (err) {
        console.error('Error fetching data:', err);
      }
    };

    fetchData();
  }, []);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) => {
    const { name, value, type } = e.target;

    if (autoFilledFields.has(name)) {
      setAutoFilledFields((prev) => {
        const next = new Set(prev);
        next.delete(name);
        return next;
      });
    }

    if (type === 'checkbox') {
      const { checked } = e.target as HTMLInputElement;
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleAnalyzePhotos = async () => {
    if (selectedPhotos.length === 0) return;
    setIsAnalyzing(true);

    try {
      const resizeForAnalysis = (file: File): Promise<{ base64: string; mimeType: string }> =>
        new Promise((resolve, reject) => {
          const img = new Image();
          const url = URL.createObjectURL(file);
          img.onload = () => {
            URL.revokeObjectURL(url);
            const MAX_DIM = 1024;
            let { width, height } = img;
            if (width > MAX_DIM || height > MAX_DIM) {
              if (width >= height) {
                height = Math.round((height * MAX_DIM) / width);
                width = MAX_DIM;
              } else {
                width = Math.round((width * MAX_DIM) / height);
                height = MAX_DIM;
              }
            }
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            canvas.getContext('2d')!.drawImage(img, 0, 0, width, height);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
            resolve({ base64: dataUrl.split(',')[1], mimeType: 'image/jpeg' });
          };
          img.onerror = reject;
          img.src = url;
        });

      const images = await Promise.all(selectedPhotos.map(resizeForAnalysis));

      const res = await authorizedFetch('/api/animals/analyze-photo', {
        method: 'POST',
        body: JSON.stringify({ images }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Nie udało się przeanalizować zdjęcia');

      const updates: Partial<typeof formData> = {};
      const newAutoFields = new Set<string>();

      if (data.species && ['DOG', 'CAT'].includes(data.species)) {
        updates.species = data.species;
        newAutoFields.add('species');
      }
      if (data.suggestedName) {
        updates.name = data.suggestedName;
        newAutoFields.add('name');
      }
      if (data.color) {
        updates.color = data.color;
        newAutoFields.add('color');
      }
      if (data.distinguishingFeatures) {
        updates.distinguishingFeatures = data.distinguishingFeatures;
        newAutoFields.add('distinguishingFeatures');
      }

      setFormData((prev) => ({ ...prev, ...updates }));
      setAutoFilledFields(newAutoFields);
      showToast('Analiza zakończona. Sprawdź i uzupełnij wypełnione pola.', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Nie udało się przeanalizować zdjęcia', 'error');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setSelectedPhotos((prev) => {
      const combined = [...prev, ...files];
      if (combined.length > 5) {
        showToast('Można dodać maksymalnie 5 zdjęć.', 'error');
      }
      return combined.slice(0, 5);
    });

    e.target.value = '';
  };

  const removePhoto = (index: number) => {
    setSelectedPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleLocationChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const locationId = parseInt(e.target.value);
    const selectedLocation = locations.find(loc => loc.id === locationId);
    const isNewLocationAdoption = selectedLocation?.type === 'ADOPTION';

    setFormData(prev => ({ ...prev, currentLocationId: locationId }));
    setIsAdoptionLocation(isNewLocationAdoption);

    // Clear adoption form if moving away from adoption location
    if (!isNewLocationAdoption) {
      setAdoptionForm(emptyAdoptionForm);
    }
  };

  const handleAdoptionChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setAdoptionForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    let createdAnimalId: number | null = null;

    // Basic validation
    if (
      !formData.name ||
      !formData.estimatedBirthMonth ||
      !formData.locationFound ||
      !formData.color ||
      !formData.healthHistory
    ) {
      showToast(
        'Pola Imię, Data urodzenia, Maść, Historia zdrowia i Miejsce znalezienia są wymagane.',
        'error',
      );
      setIsLoading(false);
      return;
    }
    if (selectedPhotos.length < 1) {
      showToast('Dodaj co najmniej jedno zdjęcie.', 'error');
      setIsLoading(false);
      return;
    }
    // Validate adoption fields if ADOPTION location is selected
    if (isAdoptionLocation) {
      if (!adoptionForm.adopterName || !adoptionForm.adopterPhone || !adoptionForm.adopterAddress) {
        showToast('Wypełnij wszystkie wymagane pola adopcyjne (Imię i nazwisko, Telefon, Adres)', 'error');
        setIsLoading(false);
        return;
      }
    }

    try {
      // Convert month input to Date object
      const estimatedBirthDate = formData.estimatedBirthMonth
        ? monthInputToDate(formData.estimatedBirthMonth)
        : null;

      const submissionData = {
        ...formData,
        estimatedBirthDate,
        sterilized: Boolean(formData.sterilized),
        currentLocationId: formData.currentLocationId || null,
      };

      const res = await authorizedFetch('/api/animals', {
        method: 'POST',
        body: JSON.stringify(submissionData),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(
          data.error?.message || 'Nie udało się dodać zwierzęcia',
        );
      }

      const createdAnimal = await res.json();
      const animalId = createdAnimal.id as number;
      createdAnimalId = animalId;

      for (const file of selectedPhotos) {
        showToast(`Wysyłanie zdjęcia: ${file.name}`, 'info');

        const urlRes = await authorizedFetch(
          `/api/animals/${animalId}/upload-url`,
          {
            method: 'POST',
            body: JSON.stringify({
              fileName: file.name,
              fileType: file.type,
              uploadType: 'photo',
            }),
          },
        );

        if (!urlRes.ok) {
          const data = await urlRes.json();
          throw new Error(
            data.error || 'Nie udało się uzyskać adresu do wysłania zdjęcia.',
          );
        }

        const { uploadUrl } = await urlRes.json();
        const uploadRes = await fetch(uploadUrl, {
          method: 'PUT',
          body: file,
          headers: { 'Content-Type': file.type },
        });

        if (!uploadRes.ok) {
          throw new Error(`Wysyłanie zdjęcia ${file.name} nie powiodło się.`);
        }
      }

      // If ADOPTION location is selected, save adoption data
      if (isAdoptionLocation) {
        const adoptionRes = await authorizedFetch(`/api/animals/${animalId}/adopt`, {
          method: 'POST',
          body: JSON.stringify(adoptionForm),
        });
        if (!adoptionRes.ok) {
          const data = await adoptionRes.json();
          throw new Error(data.error || 'Nie udało się zapisać danych adopcyjnych');
        }
      }

      router.push(`/animals/${animalId}`);
    } catch (err: any) {
      showToast(err.message, 'error');
      if (createdAnimalId) {
        try {
          await authorizedFetch(`/api/animals/${createdAnimalId}`, {
            method: 'DELETE',
          });
        } catch {
          // Ignore cleanup errors, user will see the upload error
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className='page-shell'>
      <Navigation userProfile={userProfile} />
      <div className='max-w-3xl mx-auto p-4 sm:p-6 lg:p-8'>
        <header className='mb-6'>
          <h1 className='text-2xl font-semibold'>Dodaj Nowe Zwierzę</h1>
        </header>

        <form
          onSubmit={handleSubmit}
          className='panel p-8 space-y-6 animate-fade-up'
        >
          {/* Photos */}
          <div>
            <label className='block text-sm font-medium muted'>Zdjęcia *</label>
            <div className='mt-2 flex items-center gap-3 flex-wrap'>
              <label className='btn-outline inline-flex items-center text-sm cursor-pointer'>
                Dodaj zdjęcia
                <input
                  type='file'
                  accept='image/jpeg,image/png,image/webp'
                  multiple
                  onChange={handlePhotoChange}
                  className='hidden'
                />
              </label>
              <span className='text-sm muted'>{selectedPhotos.length} / 5</span>
            </div>
            {selectedPhotos.length > 0 && (
              <>
                <ul className='mt-3 space-y-2'>
                  {selectedPhotos.map((file, index) => (
                    <li
                      key={`${file.name}-${index}`}
                      className='flex items-center justify-between p-2 rounded-md border border-[rgba(17,45,78,0.08)] bg-[rgba(249,247,247,0.85)]'
                    >
                      <span className='text-sm muted truncate'>{file.name}</span>
                      <button
                        type='button'
                        onClick={() => removePhoto(index)}
                        className='btn-padding text-sm text-red-600 hover:underline'
                      >
                        Usuń
                      </button>
                    </li>
                  ))}
                </ul>
                <div className='mt-3'>
                  <button
                    type='button'
                    onClick={handleAnalyzePhotos}
                    disabled={isAnalyzing}
                    className='inline-flex items-center gap-2 text-sm font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-[10px] px-4 py-2 hover:bg-emerald-100 hover:border-emerald-300 transition-colors disabled:opacity-60 disabled:cursor-not-allowed'
                  >
                    {isAnalyzing ? (
                      <Loader2 aria-hidden='true' className='h-4 w-4 animate-spin' />
                    ) : (
                      <Sparkles aria-hidden='true' className='h-4 w-4' />
                    )}
                    {isAnalyzing ? 'Analizowanie...' : 'Analizuj zdjęcia'}
                  </button>
                  {isAnalyzing && (
                    <p className='mt-1.5 text-xs muted'>
                      Analiza może potrwać kilka sekund...
                    </p>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Simple grid layout */}
          <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
            {/* Required Fields */}
            <div>
              <label className='block text-sm font-medium muted'>
                Imię *
                {autoFilledFields.has('name') && (
                  <span className='ml-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-1.5 py-0.5'>Auto</span>
                )}
              </label>
              <input
                type='text'
                name='name'
                value={formData.name}
                onChange={handleChange}
                required
                className='mt-1 input-field'
              />
            </div>
            <div>
              <label className='block text-sm font-medium muted'>
                Gatunek *
                {autoFilledFields.has('species') && (
                  <span className='ml-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-1.5 py-0.5'>Auto</span>
                )}
              </label>
              <select
                name='species'
                value={formData.species}
                onChange={handleChange}
                className='mt-1 input-field input-select'
              >
                {speciesOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className='block text-sm font-medium muted'>
                Szacowana data urodzenia *
              </label>
              <input
                type='month'
                name='estimatedBirthMonth'
                value={formData.estimatedBirthMonth}
                onChange={handleChange}
                max={new Date().toISOString().slice(0, 7)}
                required
                className='mt-1 input-field'
              />
              <p className='mt-1 text-xs muted'>
                Wybierz miesiąc i rok urodzenia.
              </p>
            </div>
            <div>
              <label className='block text-sm font-medium muted'>Płeć *</label>
              <select
                name='gender'
                value={formData.gender}
                onChange={handleChange}
                className='mt-1 input-field input-select'
              >
                {genderOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className='block text-sm font-medium muted'>
                Miejsce znalezienia *
              </label>
              <input
                type='text'
                name='locationFound'
                value={formData.locationFound}
                onChange={handleChange}
                required
                className='mt-1 input-field'
              />
            </div>
            <div>
              <label className='block text-sm font-medium muted'>
                Pochodzenie *
              </label>
              <select
                name='origin'
                value={formData.origin}
                onChange={handleChange}
                className='mt-1 input-field input-select'
              >
                {originOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Optional Fields */}
            <div>
              <label className='block text-sm font-medium muted'>
                Maść *
                {autoFilledFields.has('color') && (
                  <span className='ml-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-1.5 py-0.5'>Auto</span>
                )}
              </label>
              <input
                type='text'
                name='color'
                value={formData.color}
                onChange={handleChange}
                required
                className='mt-1 input-field'
              />
            </div>
            <div>
              <label className='block text-sm font-medium muted'>
                Nr czipa
              </label>
              <input
                type='text'
                name='chipNumber'
                value={formData.chipNumber}
                onChange={handleChange}
                className='mt-1 input-field'
              />
            </div>
            <div className='flex items-center pt-6'>
              <input
                id='sterilized'
                name='sterilized'
                type='checkbox'
                checked={formData.sterilized}
                onChange={handleChange}
                className='h-4 w-4 text-[var(--color-primary)] border-[rgba(17,45,78,0.3)] rounded'
              />
              <label
                htmlFor='sterilized'
                className='ml-2 block text-sm text-[var(--color-ink)]'
              >
                Wysterylizowany / Wykastrowany
              </label>
            </div>

            {/* Text Areas */}
            <div className='md:col-span-2'>
              <label className='block text-sm font-medium muted'>
                Historia zdrowia *
              </label>
              <textarea
                name='healthHistory'
                value={formData.healthHistory}
                onChange={handleChange}
                rows={5}
                required
                className='mt-1 input-field'
              ></textarea>
            </div>
            <div className='md:col-span-2'>
              <label className='block text-sm font-medium muted'>
                Cechy szczególne
                {autoFilledFields.has('distinguishingFeatures') && (
                  <span className='ml-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-1.5 py-0.5'>Auto</span>
                )}
              </label>
              <textarea
                name='distinguishingFeatures'
                value={formData.distinguishingFeatures}
                onChange={handleChange}
                rows={3}
                className='mt-1 input-field'
              ></textarea>
            </div>
            <div className='md:col-span-2'>
              <label className='block text-sm font-medium muted'>
                Notatki ogólne
              </label>
              <textarea
                name='notes'
                value={formData.notes}
                onChange={handleChange}
                rows={3}
                className='mt-1 input-field'
              ></textarea>
            </div>

            {/* Location field - moved to bottom */}
            <div className='md:col-span-2'>
              <label className='block text-sm font-medium muted'>
                Obecna lokalizacja *
              </label>
              <select
                name='currentLocationId'
                value={formData.currentLocationId}
                onChange={handleLocationChange}
                className='mt-1 input-field input-select'
                required
              >
                <option value={0}>Wybierz lokalizację</option>
                {locations
                  .filter(loc => loc.isActive)
                  .map((loc) => {
                    const locType = locationTypeOptions.find(t => t.value === loc.type);
                    return (
                      <option key={loc.id} value={loc.id}>
                        {loc.name} [{locType?.abbr}]
                      </option>
                    );
                  })
                }
              </select>
            </div>

            {/* Adoption fields - shown only when ADOPTION location is selected */}
            {isAdoptionLocation && (
              <>
                <div className='md:col-span-2 pt-8 mt-8 border-t border-[rgba(17,45,78,0.12)]'>
                  <h2 className='text-lg font-semibold mb-6'>Dane adopcyjne</h2>
                </div>
                <div>
                  <label className='block text-sm font-medium muted'>
                    Imię i nazwisko adoptującego *
                  </label>
                  <input
                    type='text'
                    name='adopterName'
                    value={adoptionForm.adopterName}
                    onChange={handleAdoptionChange}
                    required={isAdoptionLocation}
                    className='mt-1 input-field'
                  />
                </div>
                <div>
                  <label className='block text-sm font-medium muted'>
                    Telefon *
                  </label>
                  <input
                    type='text'
                    name='adopterPhone'
                    value={adoptionForm.adopterPhone}
                    onChange={handleAdoptionChange}
                    required={isAdoptionLocation}
                    className='mt-1 input-field'
                  />
                </div>
                <div className='md:col-span-2'>
                  <label className='block text-sm font-medium muted'>Adres *</label>
                  <input
                    type='text'
                    name='adopterAddress'
                    value={adoptionForm.adopterAddress}
                    onChange={handleAdoptionChange}
                    required={isAdoptionLocation}
                    className='mt-1 input-field'
                  />
                </div>
                <div className='md:col-span-2'>
                  <label className='block text-sm font-medium muted'>Email</label>
                  <input
                    type='email'
                    name='adopterEmail'
                    value={adoptionForm.adopterEmail}
                    onChange={handleAdoptionChange}
                    className='mt-1 input-field'
                  />
                </div>
                <div className='md:col-span-2'>
                  <label className='block text-sm font-medium muted'>
                    Notatki adopcyjne
                  </label>
                  <textarea
                    name='adoptionNotes'
                    value={adoptionForm.adoptionNotes}
                    onChange={handleAdoptionChange}
                    rows={3}
                    className='mt-1 input-field'
                  ></textarea>
                </div>
              </>
            )}
          </div>

          <div className='flex justify-end pt-4'>
            <div className='flex items-center gap-3'>
              <button
                type='button'
                onClick={() => router.back()}
                className='btn-outline text-sm'
              >
                Anuluj
              </button>
              <button
                type='submit'
                disabled={isLoading}
                className='btn-primary text-sm inline-flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed'
              >
                <Bookmark aria-hidden='true' className='h-4 w-4' />
                {isLoading ? 'Zapisywanie...' : 'Zapisz'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
