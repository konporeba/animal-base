// src/app/api/animals/route.ts
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { z } from 'zod';
import { jwtVerify } from 'jose';

const SECRET_KEY = new TextEncoder().encode(process.env.JWT_SECRET);

// Helper function to get user ID from request
async function getUserIdFromRequest(request: Request): Promise<number | null> {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }

    const token = authHeader.split(' ')[1];
    const { payload } = await jwtVerify(token, SECRET_KEY);

    return payload.userId as number;
  } catch (error) {
    return null;
  }
}

// Zod schema for validation
const animalSchema = z.object({
  name: z.string().min(1, { message: "Imię jest wymagane" }),
  species: z.enum(['DOG', 'CAT']),
  estimatedBirthDate: z.union([z.string().datetime(), z.date()]).nullable().optional(),
  gender: z.enum(['MALE', 'FEMALE']),
  color: z.string().min(1, { message: "Maść jest wymagana" }),
  distinguishingFeatures: z.string().default(''),
  chipNumber: z.string().optional(),
  sterilized: z.boolean(),
  healthHistory: z.string().min(1, { message: "Historia zdrowia jest wymagana" }),
  locationFound: z.string().min(1, { message: "Miejsce znalezienia jest wymagane" }),
  origin: z.enum(['FOUND', 'INTERVENTION', 'VET', 'RETURN']),
  status: z.enum(['ADOPTION', 'FOSTER_HOME', 'FOUNDATION', 'VETERINARY_CLINIC']),
  currentLocationId: z.number().int().positive().nullable().optional(),
  notes: z.string().optional(),
}).refine((data) => {
  // Require location for non-adopted animals
  if (data.status !== 'ADOPTION' && !data.currentLocationId) {
    return false;
  }
  return true;
}, {
  message: "Lokalizacja jest wymagana dla zwierząt nie będących w adopcji",
  path: ["currentLocationId"],
});

// GET: Fetch all animals with filtering and searching
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const origin = searchParams.get('origin');
    const searchTerm = searchParams.get('search');
    const location = searchParams.get('location');
    const locationId = searchParams.get('locationId');
    const userLocations = searchParams.get('userLocations');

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

    // Filter by specific location
    if (locationId) {
      where.currentLocationId = parseInt(locationId);
    }

    // Filter by user's assigned locations
    if (userLocations === 'true') {
      const userId = await getUserIdFromRequest(request);

      if (userId) {
        // Get user's assigned location IDs
        const userLocationAssignments = await prisma.userLocation.findMany({
          where: { userId },
          select: { locationId: true },
        });

        const locationIds = userLocationAssignments.map((ul) => ul.locationId);

        if (locationIds.length > 0) {
          where.currentLocationId = { in: locationIds };
        } else {
          // User has no locations assigned, return empty array
          return NextResponse.json([]);
        }
      }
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
        // Include current location
        currentLocation: true,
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
      { error: 'Błąd pobierania danych' },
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

    // If location is provided, set status based on location type
    let finalStatus = data.status;
    if (data.currentLocationId) {
      const location = await prisma.location.findUnique({
        where: { id: data.currentLocationId },
        select: { type: true },
      });

      if (location) {
        // Map LocationType to Status
        const typeToStatusMap: Record<string, string> = {
          'FOUNDATION': 'FOUNDATION',
          'SHELTER': 'SHELTER',
          'FOSTER_HOME': 'FOSTER_HOME',
          'VETERINARY': 'VETERINARY_CLINIC',
          'ADOPTION': 'ADOPTION',
        };
        finalStatus = typeToStatusMap[location.type] as any || data.status;
      }
    }

    const animal = await prisma.animal.create({
      data: {
        ...data,
        status: finalStatus,
      },
    });

    return NextResponse.json(animal, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error('Failed to create animal:', error);
    return NextResponse.json(
      { error: 'Nie można dodać zwierzęcia' },
      { status: 500 }
    );
  }
}
