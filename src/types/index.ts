// src/types/index.ts
import { speciesOptions, statusOptions, originOptions } from './enums';

export interface Photo {
  id: number;
  url: string;
}

export interface Animal {
  id: number;
  name: string;
  species: typeof speciesOptions[number]['value'];
  age: string; // Legacy field - kept for backward compatibility
  estimatedBirthDate?: string | null; // ISO date string for birth date
  status: typeof statusOptions[number]['value'];
  photos: Photo[];
  currentLocation?: Location | null;
  currentLocationId?: number | null;
}

export type LocationType = 'FOUNDATION' | 'SHELTER' | 'FOSTER_HOME' | 'VETERINARY';

export interface Location {
  id: number;
  name: string;
  type: LocationType;
  address?: string | null;
  city?: string | null;
  phone?: string | null;
  email?: string | null;
  notes?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: {
    animals: number;
    users?: number;
  };
}

export type UserRole = 'ADMIN' | 'USER';

export interface UserProfile {
  id: number;
  email: string;
  name?: string | null;
  role: UserRole;
  isActive: boolean;
  createdAt?: string;
  locations: Location[];
}
