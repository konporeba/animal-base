// src/app/animals/new/page.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Bookmark } from 'lucide-react';

import { authorizedFetch } from '@/lib/api';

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

const statusOptions = [
  { value: 'FOUNDATION', label: 'W fundacji' },
  { value: 'FOSTER_HOME', label: 'Dom tymczasowy' },
  { value: 'VETERINARY_CLINIC', label: 'Klinika weterynaryjna' },
  { value: 'ADOPTION', label: 'W adopcji' },
];

export default function NewAnimalPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: '',
    species: 'DOG',
    age: '',
    gender: 'MALE',
    color: '',
    distinguishingFeatures: '',
    chipNumber: '',
    sterilized: false,
    healthHistory: '',
    locationFound: '',
    origin: 'FOUND',
    status: 'FOUNDATION',
    notes: '',
  });
  const [selectedPhotos, setSelectedPhotos] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) => {
    const { name, value, type } = e.target;

    if (type === 'checkbox') {
      const { checked } = e.target as HTMLInputElement;
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setSelectedPhotos((prev) => {
      const combined = [...prev, ...files];
      if (combined.length > 5) {
        setError('Można dodać maksymalnie 5 zdjęć.');
      }
      return combined.slice(0, 5);
    });

    e.target.value = '';
  };

  const removePhoto = (index: number) => {
    setSelectedPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setUploadStatus(null);
    let createdAnimalId: number | null = null;

    // Basic validation
    if (
      !formData.name ||
      !formData.age ||
      !formData.locationFound ||
      !formData.color ||
      !formData.healthHistory
    ) {
      setError(
        'Pola Imię, Wiek, Maść, Historia zdrowia i Miejsce znalezienia są wymagane.',
      );
      setIsLoading(false);
      return;
    }
    if (selectedPhotos.length < 1) {
      setError('Dodaj co najmniej jedno zdjęcie.');
      setIsLoading(false);
      return;
    }

    try {
      const res = await authorizedFetch('/api/animals', {
        method: 'POST',
        body: JSON.stringify({
          ...formData,
          sterilized: Boolean(formData.sterilized),
        }),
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
        setUploadStatus(`Wysyłanie zdjęcia: ${file.name}`);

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

      router.push(`/animals/${animalId}`);
    } catch (err: any) {
      setError(err.message);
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
      setUploadStatus(null);
    }
  };

  return (
    <div className='page-shell p-4 sm:p-6 lg:p-8'>
      <div className='max-w-3xl mx-auto'>
        <header className='flex justify-between items-center mb-6'>
          <h1 className='text-2xl font-semibold'>Dodaj Nowe Zwierzę</h1>
          <Link
            href='/dashboard'
            className='btn-outline text-sm inline-flex items-center gap-2'
          >
            <span aria-hidden='true'>&larr;</span>
            <span className='sm:hidden'>Wróć</span>
            <span className='hidden sm:inline'>Wróć do listy</span>
          </Link>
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
            )}
          </div>

          {/* Simple grid layout */}
          <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
            {/* Required Fields */}
            <div>
              <label className='block text-sm font-medium muted'>Imię *</label>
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
              <label className='block text-sm font-medium muted'>Wiek *</label>
              <input
                type='text'
                name='age'
                value={formData.age}
                onChange={handleChange}
                required
                className='mt-1 input-field'
              />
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
              <label className='block text-sm font-medium muted'>Maść *</label>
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
            <div>
              <label className='block text-sm font-medium muted'>
                Status *
              </label>
              <select
                name='status'
                value={formData.status}
                onChange={handleChange}
                className='mt-1 input-field input-select'
              >
                {statusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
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
          </div>

          {uploadStatus && (
            <p className='text-sm text-[var(--color-primary)]'>
              {uploadStatus}
            </p>
          )}
          {error && <p className='text-sm text-red-600'>{error}</p>}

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
