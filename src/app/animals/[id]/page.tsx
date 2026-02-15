// src/app/animals/[id]/page.tsx
'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { FilePlus2, Trash2, Bookmark, FileDown, X } from 'lucide-react';
import { authorizedFetch } from '@/lib/api';
import { Location, UserProfile } from '@/types';
import { locationTypeOptions } from '@/types/enums';
import { calculateAge, monthInputToDate, dateToMonthInput } from '@/lib/age';
import Navigation from '@/components/Navigation';

// Expanded types to include relations
type Photo = { id: number; url: string; key: string };
type Document = { id: number; url: string; fileName: string; key: string };
type Adoption = {
  id: number;
  adopterName: string;
  adopterAddress: string;
  adopterPhone: string;
  adopterEmail: string;
  adoptionNotes?: string | null;
};

type AnimalData = {
  name: string;
  species: 'DOG' | 'CAT';
  age: string; // Legacy field
  estimatedBirthDate?: string | null; // ISO date string
  gender: 'MALE' | 'FEMALE';
  color: string;
  distinguishingFeatures: string;
  chipNumber: string | null;
  sterilized: boolean;
  healthHistory: string;
  locationFound: string;
  origin: 'FOUND' | 'INTERVENTION' | 'VET' | 'RETURN';
  status: 'ADOPTION' | 'FOSTER_HOME' | 'FOUNDATION' | 'VETERINARY_CLINIC';
  currentLocationId: number | null;
  currentLocation?: Location | null;
  notes: string | null;
  photos: Photo[];
  documents: Document[];
  adoption: Adoption | null;
};

// Options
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

const emptyAdoptionForm = {
  adopterName: '',
  adopterAddress: '',
  adopterPhone: '',
  adopterEmail: '',
  adoptionNotes: '',
};

export default function AnimalDetailsPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const { id } = params;

  const [animal, setAnimal] = useState<AnimalData | null>(null);
  const [locations, setLocations] = useState<Location[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [formData, setFormData] = useState<
    Partial<Omit<AnimalData, 'photos' | 'documents' | 'adoption'>>
  >({});
  const [estimatedBirthMonth, setEstimatedBirthMonth] = useState<string>(''); // Format: YYYY-MM
  const [adoptionForm, setAdoptionForm] = useState(emptyAdoptionForm);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAdoptionLocation, setIsAdoptionLocation] = useState(false);
  const [photoUploadStatus, setPhotoUploadStatus] = useState<string | null>(
    null,
  );
  const [docUploadStatus, setDocUploadStatus] = useState<string | null>(null);
  const [deletingPhotoId, setDeletingPhotoId] = useState<number | null>(null);
  const [deletingDocumentId, setDeletingDocumentId] = useState<number | null>(
    null,
  );

  const photoInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);

  // Fetch locations and user profile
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
        const res = await authorizedFetch('/api/locations');
        if (!res.ok) throw new Error('Nie udało się pobrać lokalizacji');
        const data: Location[] = await res.json();
        setLocations(data);
      } catch (err) {
        console.error('Error fetching data:', err);
      }
    };

    fetchData();
  }, []);

  const fetchAnimal = useCallback(async () => {
    if (!id) return;
    try {
      const res = await authorizedFetch(`/api/animals/${id}`);
      if (!res.ok) throw new Error('Nie udało się pobrać danych zwierzęcia');
      const data = await res.json();
      setAnimal(data);
      const { photos, documents, adoption, ...mainData } = data;
      setFormData(mainData);

      // Initialize birth month if available
      if (data.estimatedBirthDate) {
        setEstimatedBirthMonth(dateToMonthInput(data.estimatedBirthDate));
      }

      // Check if current location is ADOPTION type
      if (data.currentLocation?.type === 'ADOPTION') {
        setIsAdoptionLocation(true);
      } else if (data.status === 'ADOPTION' && !data.currentLocation) {
        // If animal is adopted but has no location, mark it for adoption location
        setIsAdoptionLocation(true);
      }

      if (adoption) {
        setAdoptionForm({
          adopterName: adoption.adopterName || '',
          adopterAddress: adoption.adopterAddress || '',
          adopterPhone: adoption.adopterPhone || '',
          adopterEmail: adoption.adopterEmail || '',
          adoptionNotes: adoption.adoptionNotes || '',
        });
      } else {
        setAdoptionForm(emptyAdoptionForm);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setIsLoading(true);
    fetchAnimal();
  }, [fetchAnimal]);

  // Auto-assign ADOPTION location for animals with ADOPTION status
  useEffect(() => {
    if (animal && locations.length > 0 && animal.status === 'ADOPTION' && !animal.currentLocationId) {
      const adoptionLocation = locations.find(loc => loc.type === 'ADOPTION');
      if (adoptionLocation) {
        setFormData(prev => ({ ...prev, currentLocationId: adoptionLocation.id }));
        setIsAdoptionLocation(true);
      }
    }
  }, [animal, locations]);

  const handleFileUpload = async (
    file: File,
    uploadType: 'photo' | 'document',
  ) => {
    if (!id) return;
    const setStatus =
      uploadType === 'photo' ? setPhotoUploadStatus : setDocUploadStatus;
    setStatus('Przygotowywanie do wysłania...');
    try {
      // 1. Get presigned URL from the server
      const res = await authorizedFetch(`/api/animals/${id}/upload-url`, {
        method: 'POST',
        body: JSON.stringify({
          fileName: file.name,
          fileType: file.type,
          uploadType,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(
          errorData.error || 'Nie udało się uzyskać adresu do wysłania pliku.',
        );
      }

      const { uploadUrl } = await res.json();

      // 2. Upload file directly to S3 (this is a public URL, so no auth needed)
      setStatus('Wysyłanie pliku...');
      const uploadRes = await fetch(uploadUrl, {
        method: 'PUT',
        body: file,
        headers: { 'Content-Type': file.type },
      });

      if (!uploadRes.ok) {
        throw new Error('Wysyłanie pliku do chmury nie powiodło się.');
      }

      setStatus('Plik wysłany pomyślnie!');
      // Refresh data to show new file
      await fetchAnimal();
    } catch (err: any) {
      setStatus(`Błąd: ${err.message}`);
    }
  };

  const onFileSelected = (
    e: React.ChangeEvent<HTMLInputElement>,
    uploadType: 'photo' | 'document',
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileUpload(file, uploadType);
    }
    e.target.value = ''; // Reset file input
  };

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);

    // Validate adoption fields if ADOPTION location is selected
    if (isAdoptionLocation) {
      if (!adoptionForm.adopterName || !adoptionForm.adopterPhone || !adoptionForm.adopterAddress) {
        setError('Wypełnij wszystkie wymagane pola adopcyjne (Imię i nazwisko, Telefon, Adres)');
        setIsSaving(false);
        return;
      }
    }

    try {
      // Convert month input to Date object
      const estimatedBirthDate = estimatedBirthMonth
        ? monthInputToDate(estimatedBirthMonth)
        : null;

      // Update animal data
      const res = await authorizedFetch(`/api/animals/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          ...formData,
          estimatedBirthDate,
        }),
      });
      if (!res.ok) throw new Error('Aktualizacja nie powiodła się');

      // If ADOPTION location is selected, save adoption data
      if (isAdoptionLocation) {
        const method = animal?.adoption ? 'PUT' : 'POST';
        const adoptionRes = await authorizedFetch(`/api/animals/${id}/adopt`, {
          method,
          body: JSON.stringify(adoptionForm),
        });
        if (!adoptionRes.ok) {
          const data = await adoptionRes.json();
          throw new Error(data.error || 'Nie udało się zapisać danych adopcyjnych');
        }
      } else if (!isAdoptionLocation && animal?.adoption) {
        // If moving away from ADOPTION, delete the adoption record
        const deleteRes = await authorizedFetch(`/api/animals/${id}/adopt`, {
          method: 'DELETE',
        });
        if (!deleteRes.ok) {
          console.warn('Failed to delete adoption record, but continuing...');
        }
      }

      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (
      window.confirm(
        'Czy na pewno chcesz usunąć to zwierzę? Tej operacji nie można cofnąć.',
      )
    ) {
      setIsDeleting(true);
      try {
        const res = await authorizedFetch(`/api/animals/${id}`, {
          method: 'DELETE',
        });
        if (!res.ok) throw new Error('Usunięcie nie powiodło się');
        router.push('/dashboard');
      } catch (err: any) {
        setError(err.message);
      } finally {
        setIsDeleting(false);
      }
    }
  };

  const handleAdoptionChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setAdoptionForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleLocationChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const locationId = parseInt(e.target.value);
    const selectedLocation = locations.find(loc => loc.id === locationId);
    const isNewLocationAdoption = selectedLocation?.type === 'ADOPTION';

    // Check if we're moving FROM adoption TO non-adoption location
    if (isAdoptionLocation && !isNewLocationAdoption && animal?.adoption) {
      const confirmed = window.confirm(
        'Zmiana lokalizacji z "Adoptowany" spowoduje usunięcie danych adopcyjnych. Czy chcesz kontynuować?'
      );

      if (!confirmed) {
        // Revert the change - keep the current location
        e.target.value = String(formData.currentLocationId || 0);
        return;
      }
    }

    setFormData(prev => ({ ...prev, currentLocationId: locationId }));
    setIsAdoptionLocation(isNewLocationAdoption);
  };

  const handlePhotoDelete = async (photoId: number) => {
    setDeletingPhotoId(photoId);
    setPhotoUploadStatus('Usuwanie zdjęcia...');
    try {
      const res = await authorizedFetch(`/api/photos/${photoId}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Nie udało się usunąć zdjęcia.');
      }
      await fetchAnimal();
      setPhotoUploadStatus(null);
    } catch (err: any) {
      setPhotoUploadStatus(`Błąd: ${err.message}`);
    } finally {
      setDeletingPhotoId(null);
    }
  };

  const handleDocumentDelete = async (documentId: number) => {
    setDeletingDocumentId(documentId);
    setDocUploadStatus('Usuwanie dokumentu...');
    try {
      const res = await authorizedFetch(`/api/documents/${documentId}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Nie udało się usunąć dokumentu.');
      }
      await fetchAnimal();
      setDocUploadStatus(null);
    } catch (err: any) {
      setDocUploadStatus(`Błąd: ${err.message}`);
    } finally {
      setDeletingDocumentId(null);
    }
  };

  const handleExportPdf = () => {
    if (!animal) return;

    const origin = window.location.origin;
    const logoUrl = `${origin}/animal-base-logo.png`;
    const today = new Date().toLocaleDateString('pl-PL');

    const escapeHtml = (value: string) =>
      value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');

    const formatValue = (value: string | null | undefined) =>
      value && value.trim().length > 0 ? escapeHtml(value) : '—';

    const findLabel = (
      options: { value: string; label: string }[],
      value?: string,
    ) => options.find((opt) => opt.value === value)?.label || '—';

    const rows = [
      ['Imię', animal.name],
      ['Gatunek', findLabel(speciesOptions, animal.species)],
      ['Wiek', animal.estimatedBirthDate ? calculateAge(animal.estimatedBirthDate) : animal.age],
      ['Płeć', findLabel(genderOptions, animal.gender)],
      ['Maść', animal.color],
      ['Nr czipa / tatuażu', animal.chipNumber || '—'],
      ['Miejsce znalezienia', animal.locationFound],
      ['Pochodzenie', findLabel(originOptions, animal.origin)],
      ['Status', findLabel(statusOptions, animal.status)],
      ['Wysterylizowany / Wykastrowany', animal.sterilized ? 'Tak' : 'Nie'],
    ];

    const photoMarkup =
      animal.photos.length > 0
        ? animal.photos
            .map(
              (photo) =>
                `<div class="photo-card"><img src="${photo.url}" alt="Zdjęcie ${escapeHtml(
                  animal.name,
                )}" /></div>`,
            )
            .join('')
        : '<p class="muted">Brak zdjęć w kartotece.</p>';

    const adoptionMarkup = animal.adoption
      ? `<div class="grid">
          <div class="row">
            <div class="label">Imię i nazwisko</div>
            <div class="value">${formatValue(animal.adoption.adopterName)}</div>
          </div>
          <div class="row">
            <div class="label">Telefon</div>
            <div class="value">${formatValue(animal.adoption.adopterPhone)}</div>
          </div>
          <div class="row">
            <div class="label">Email</div>
            <div class="value">${formatValue(animal.adoption.adopterEmail)}</div>
          </div>
          <div class="row">
            <div class="label">Adres</div>
            <div class="value">${formatValue(animal.adoption.adopterAddress)}</div>
          </div>
        </div>
        <div class="section" style="margin-top: 16px;">
          <h2>Notatki adopcyjne</h2>
          <div class="long-text">${formatValue(animal.adoption.adoptionNotes)}</div>
        </div>`
      : '<p class="muted">Brak danych adopcyjnych.</p>';

    const html = `<!doctype html>
      <html lang="pl">
        <head>
          <meta charset="utf-8" />
          <title>AnimalBase — karta zwierzęcia</title>
          <style>
            * { box-sizing: border-box; }
            body {
              font-family: "Manrope", "Segoe UI", sans-serif;
              color: #1c2a32;
              margin: 0;
              padding: 32px;
              background: #f7f2ec;
            }
            .page {
              max-width: 900px;
              margin: 0 auto;
              background: #fff;
              border-radius: 16px;
              padding: 32px;
              border: 1px solid rgba(28, 42, 50, 0.12);
            }
            .header {
              display: flex;
              align-items: center;
              justify-content: space-between;
              margin-bottom: 24px;
              gap: 16px;
            }
            .brand {
              display: flex;
              align-items: center;
              gap: 12px;
            }
            .brand img {
              height: 64px;
              width: auto;
            }
            .title {
              font-size: 24px;
              font-weight: 700;
              margin: 0;
            }
            .meta {
              color: rgba(28, 42, 50, 0.7);
              font-size: 14px;
            }
            .section {
              margin-top: 24px;
            }
            .section h2 {
              font-size: 18px;
              margin: 0 0 12px;
            }
            .grid {
              display: grid;
              grid-template-columns: repeat(2, minmax(0, 1fr));
              gap: 12px 24px;
            }
            .row {
              border-bottom: 1px solid rgba(28, 42, 50, 0.08);
              padding-bottom: 8px;
            }
            .label {
              font-size: 12px;
              text-transform: uppercase;
              letter-spacing: 0.08em;
              color: rgba(28, 42, 50, 0.6);
            }
            .value {
              font-size: 14px;
              margin-top: 4px;
            }
            .long-text {
              padding: 12px 14px;
              border-radius: 10px;
              background: rgba(255, 107, 74, 0.08);
              border: 1px solid rgba(255, 107, 74, 0.2);
              font-size: 14px;
              white-space: pre-wrap;
            }
            .photos {
              display: grid;
              grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
              gap: 12px;
            }
            .photo-card {
              border-radius: 12px;
              overflow: hidden;
              border: 1px solid rgba(28, 42, 50, 0.12);
            }
            .photo-card img {
              width: 100%;
              height: 180px;
              object-fit: cover;
              display: block;
            }
            .muted {
              color: rgba(28, 42, 50, 0.6);
            }
          </style>
        </head>
        <body>
          <div class="page">
            <div class="header">
              <div class="brand">
                <img src="${logoUrl}" alt="AnimalBase" />
                <div>
                  <p class="title">Karta Zwierzęcia: ${escapeHtml(animal.name)}</p>
                  <p class="meta">Wygenerowano: ${today}</p>
                </div>
              </div>
            </div>

            <div class="section">
              <h2>Dane podstawowe</h2>
              <div class="grid">
                ${rows
                  .map(
                    ([label, value]) => `
                  <div class="row">
                    <div class="label">${escapeHtml(label)}</div>
                    <div class="value">${formatValue(String(value))}</div>
                  </div>
                `,
                  )
                  .join('')}
              </div>
            </div>

            <div class="section">
              <h2>Historia zdrowia</h2>
              <div class="long-text">${formatValue(animal.healthHistory)}</div>
            </div>

            <div class="section">
              <h2>Cechy szczególne</h2>
              <div class="long-text">${formatValue(
                animal.distinguishingFeatures,
              )}</div>
            </div>

            <div class="section">
              <h2>Dane adopcyjne</h2>
              ${adoptionMarkup}
            </div>

            <div class="section">
              <h2>Galeria zdjęć</h2>
              <div class="photos">${photoMarkup}</div>
            </div>
          </div>
        </body>
      </html>`;

    const win = window.open('', '_blank', 'width=1024,height=768');
    if (!win) return;

    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();

    const onReady = () => {
      win.print();
    };

    win.addEventListener('load', onReady);
  };

  if (isLoading) return <div className='text-center py-10'>Ładowanie...</div>;
  if (error && !animal)
    return <div className='text-center py-10 text-red-600'>Błąd: {error}</div>;
  if (!animal)
    return <div className='text-center py-10'>Nie znaleziono zwierzęcia.</div>;

  return (
    <div className='page-shell'>
      <Navigation userProfile={userProfile} />
      <div className='max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 animate-fade-up'>
        <header className='mb-6'>
          <h1 className='text-2xl font-semibold'>{animal.name}</h1>
        </header>

        {/* Photos Section */}
        <div className='panel p-6 mb-6'>
          <h2 className='text-lg font-semibold mb-4'>
            Zdjęcia ({animal.photos.length} / 5)
          </h2>
          <div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 mb-4'>
            {animal.photos.map((photo) => (
              <div
                key={photo.id}
                className='relative aspect-square rounded-lg overflow-hidden'
              >
                <Image
                  src={photo.url}
                  alt={`Zdjęcie ${animal.name}`}
                  fill
                  sizes='(max-width: 768px) 50vw, 20vw'
                  className='object-cover bg-[rgba(17,45,78,0.08)]'
                />
                <button
                  type='button'
                  onClick={() => handlePhotoDelete(photo.id)}
                  disabled={deletingPhotoId === photo.id}
                  className='absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-[rgba(28,42,50,0.7)] text-white shadow-md transition-colors hover:bg-[rgba(28,42,50,0.85)] disabled:opacity-60'
                >
                  <X className='h-3.5 w-3.5' aria-hidden='true' />
                  <span className='sr-only'>Usuń zdjęcie</span>
                </button>
              </div>
            ))}
            {animal.photos.length < 5 && (
              <button
                type='button'
                onClick={() => photoInputRef.current?.click()}
                className='btn-padding relative border-2 border-dashed border-[rgba(17,45,78,0.25)] rounded-[10px] aspect-square flex items-center justify-center text-[rgba(17,45,78,0.5)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]'
              >
                <span className='text-3xl'>+</span>
              </button>
            )}
          </div>
          <input
            type='file'
            ref={photoInputRef}
            onChange={(e) => onFileSelected(e, 'photo')}
            accept='image/jpeg,image/png,image/webp'
            className='hidden'
          />
          {photoUploadStatus && (
            <p className='text-sm muted mt-2'>{photoUploadStatus}</p>
          )}
        </div>

        {/* Documents Section */}
        <div className='panel p-6 mb-6'>
          <div className='flex justify-between items-center mb-4'>
            <h2 className='text-lg font-semibold'>Dokumenty</h2>
            <button
              type='button'
              onClick={() => docInputRef.current?.click()}
              className='btn-outline text-sm inline-flex items-center gap-2'
            >
              <FilePlus2 aria-hidden='true' className='h-4 w-4' />
              Dodaj dokument
            </button>
          </div>
          <input
            type='file'
            ref={docInputRef}
            onChange={(e) => onFileSelected(e, 'document')}
            accept='.pdf,.doc,.docx,.jpg,.jpeg,.png'
            className='hidden'
          />
          <ul className='space-y-2'>
            {animal.documents.map((doc) => (
              <li
                key={doc.id}
                className='flex items-center justify-between p-2 rounded-md border border-[rgba(17,45,78,0.08)] bg-[rgba(249,247,247,0.85)]'
              >
                <a
                  href={doc.url}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='text-[var(--color-primary)] hover:text-[var(--color-ink)] truncate'
                >
                  {doc.fileName}
                </a>
                <button
                  type='button'
                  onClick={() => handleDocumentDelete(doc.id)}
                  disabled={deletingDocumentId === doc.id}
                  className='ml-3 inline-flex h-7 w-7 items-center justify-center rounded-full bg-[rgba(28,42,50,0.12)] text-[var(--color-ink)] shadow-sm transition-colors hover:bg-[rgba(28,42,50,0.2)] disabled:opacity-60'
                >
                  <X className='h-3.5 w-3.5' aria-hidden='true' />
                  <span className='sr-only'>Usuń dokument</span>
                </button>
              </li>
            ))}
            {animal.documents.length === 0 && (
              <p className='text-sm muted'>Brak dokumentów.</p>
            )}
          </ul>
          {docUploadStatus && (
            <p className='text-sm muted mt-2'>{docUploadStatus}</p>
          )}
        </div>

        {/* Edit Form Section */}
        <form onSubmit={handleSubmit} className='panel p-8'>
          <h2 className='text-lg font-semibold mb-6'>Dane podstawowe</h2>
          <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
            <div>
              <label className='block text-sm font-medium muted'>Imię *</label>
              <input
                type='text'
                name='name'
                value={formData.name || ''}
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
                value={formData.species || 'DOG'}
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
                Szacowana data urodzenia (miesiąc i rok) *
              </label>
              <input
                type='month'
                name='estimatedBirthMonth'
                value={estimatedBirthMonth}
                onChange={(e) => setEstimatedBirthMonth(e.target.value)}
                max={new Date().toISOString().slice(0, 7)}
                required
                className='mt-1 input-field'
              />
              <p className='mt-1 text-xs muted'>
                Wybierz miesiąc i rok urodzenia. Wiek zostanie obliczony automatycznie.
              </p>
            </div>
            <div>
              <label className='block text-sm font-medium muted'>Płeć *</label>
              <select
                name='gender'
                value={formData.gender || 'MALE'}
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
              <label className='block text-sm font-medium muted'>Maść *</label>
              <input
                type='text'
                name='color'
                value={formData.color || ''}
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
                value={formData.chipNumber || ''}
                onChange={handleChange}
                className='mt-1 input-field'
              />
            </div>
            <div>
              <label className='block text-sm font-medium muted'>
                Miejsce znalezienia *
              </label>
              <input
                type='text'
                name='locationFound'
                value={formData.locationFound || ''}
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
                value={formData.origin || 'FOUND'}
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
            <div className='flex items-center pt-6'>
              <input
                id='sterilized'
                name='sterilized'
                type='checkbox'
                checked={Boolean(formData.sterilized)}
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
            <div className='md:col-span-2'>
              <label className='block text-sm font-medium muted'>
                Historia zdrowia *
              </label>
              <textarea
                name='healthHistory'
                value={formData.healthHistory || ''}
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
                value={formData.distinguishingFeatures || ''}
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
                value={formData.notes || ''}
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
                value={formData.currentLocationId || 0}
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

          {error && <p className='mt-4 text-sm text-red-600'>{error}</p>}

          <div className='flex justify-between items-center pt-8 mt-8 border-t border-[rgba(17,45,78,0.12)]'>
            <button
              type='button'
              onClick={handleDelete}
              disabled={isDeleting}
              className='btn-danger text-sm inline-flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed'
            >
              <Trash2 aria-hidden='true' className='h-4 w-4' />
              <span className='hidden sm:inline'>Usuń zwierzę z bazy danych</span>
            </button>
            <div className='flex items-center gap-3'>
              <button
                type='button'
                onClick={() => router.push('/dashboard')}
                className='btn-outline text-sm hidden sm:inline-flex'
              >
                Anuluj
              </button>
              <button
                type='button'
                onClick={handleExportPdf}
                className='btn-outline text-sm inline-flex items-center gap-2'
              >
                <FileDown aria-hidden='true' className='h-4 w-4' />
                <span className='sm:hidden'>PDF</span>
                <span className='hidden sm:inline'>PDF</span>
              </button>
              <button
                type='submit'
                disabled={isSaving}
                className='btn-primary text-sm inline-flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed'
              >
                <Bookmark aria-hidden='true' className='h-4 w-4' />
                {isSaving ? (
                  'Zapisywanie...'
                ) : (
                  <>
                    <span className='sm:hidden'>Zapisz</span>
                    <span className='hidden sm:inline'>Zapisz zmiany</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
