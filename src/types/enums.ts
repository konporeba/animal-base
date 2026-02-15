// src/types/enums.ts
export const speciesOptions = [
  { value: 'DOG', label: 'Pies' },
  { value: 'CAT', label: 'Kot' },
];

export const statusOptions = [
    { value: 'ADOPTION', label: 'Adoptowany' },
    { value: 'FOSTER_HOME', label: 'Dom tymczasowy' },
    { value: 'FOUNDATION', label: 'Fundacja' },
    { value: 'SHELTER', label: 'Schronisko' },
    { value: 'VETERINARY_CLINIC', label: 'Klinika weterynaryjna' },
];

export const originOptions = [
    { value: 'FOUND', label: 'Znaleziony' },
    { value: 'INTERVENTION', label: 'Interwencja' },
    { value: 'VET', label: 'Od weterynarza' },
    { value: 'RETURN', label: 'Zwrot z adopcji' },
];

export const locationTypeOptions = [
    { value: 'FOUNDATION', label: 'Fundacja', icon: '🏛️', abbr: 'F', color: 'orange' },
    { value: 'SHELTER', label: 'Schronisko', icon: '🏠', abbr: 'S', color: 'purple' },
    { value: 'FOSTER_HOME', label: 'Dom tymczasowy', icon: '👨‍👩‍👧', abbr: 'DT', color: 'teal' },
    { value: 'VETERINARY', label: 'Klinika weterynaryjna', icon: '🏥', abbr: 'KW', color: 'green' },
    { value: 'ADOPTION', label: 'Adoptowany', icon: '💙', abbr: 'A', color: 'blue' },
];

export const userRoleOptions = [
    { value: 'ADMIN', label: 'Administrator' },
    { value: 'USER', label: 'Użytkownik' },
];
