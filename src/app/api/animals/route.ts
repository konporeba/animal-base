// src/app/api/animals/route.ts
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { z } from 'zod';

// Zod schema for validation
const animalSchema = z.object({
  name: z.string().min(1, { message: "Imię jest wymagane" }),
  species: z.enum(['DOG', 'CAT']),
  age: z.string().min(1, { message: "Wiek jest wymagany" }),
  gender: z.enum(['MALE', 'FEMALE']),
  color: z.string().min(1, { message: "Maść jest wymagana" }),
  distinguishingFeatures: z.string().default(''),
  chipNumber: z.string().optional(),
  sterilized: z.boolean(),
  healthHistory: z.string().min(1, { message: "Historia zdrowia jest wymagana" }),
  locationFound: z.string().min(1, { message: "Miejsce znalezienia jest wymagane" }),
  origin: z.enum(['FOUND', 'INTERVENTION', 'VET', 'RETURN']),
  status: z.enum(['ADOPTION', 'FOSTER_HOME', 'FOUNDATION', 'VETERINARY_CLINIC']),
  notes: z.string().optional(),
});

// GET: Fetch all animals with filtering and searching
export async function GET(request: Request) {
  // TODO: Add authentication check here
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const origin = searchParams.get('origin');
    const searchTerm = searchParams.get('search');
    const location = searchParams.get('location');

    const where: any = {};

    if (status) {
      where.status = status;
    }
    if (origin) {
      where.origin = origin;
    }
    if (location) {
      where.locationFound = { contains: location, mode: 'insensitive' };
    }
    if (searchTerm) {
      where.OR = [
        { distinguishingFeatures: { contains: searchTerm, mode: 'insensitive' } },
        { notes: { contains: searchTerm, mode: 'insensitive' } },
        { name: { contains: searchTerm, mode: 'insensitive' } },
        { locationFound: { contains: searchTerm, mode: 'insensitive' } },
      ];
    }

    const animals = await prisma.animal.findMany({
      where,
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        // Include a small photo for the tile view
        photos: {
          take: 1,
          orderBy: {
            createdAt: 'asc',
          }
        }
      }
    });
    return NextResponse.json(animals);
  } catch (error) {
    console.error('Failed to fetch animals:', error);
    return NextResponse.json(
      { error: 'Failed to fetch animals' },
      { status: 500 }
    );
  }
}

// POST: Create a new animal
export async function POST(request: Request) {
  // TODO: Add authentication check here
  try {
    const json = await request.json();
    const data = animalSchema.parse(json);

    const animal = await prisma.animal.create({
      data,
    });

    return NextResponse.json(animal, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error('Failed to create animal:', error);
    return NextResponse.json(
      { error: 'Failed to create animal' },
      { status: 500 }
    );
  }
}
