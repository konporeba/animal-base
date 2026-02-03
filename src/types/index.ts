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
  age: string;
  status: typeof statusOptions[number]['value'];
  photos: Photo[];
}
