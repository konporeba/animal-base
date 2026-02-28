// src/app/api/animals/[id]/route.ts
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { z } from 'zod';

// This schema is for updates, so all fields are optional
const animalUpdateSchema = z.object({
  name: z.string().min(1).optional(),
  species: z.enum(['DOG', 'CAT']).optional(),
  estimatedBirthDate: z.union([z.string().datetime(), z.date()]).nullable().optional(),
  gender: z.enum(['MALE', 'FEMALE']).optional(),
  color: z.string().min(1).optional(),
  distinguishingFeatures: z.string().optional(),
  chipNumber: z.string().optional(),
  sterilized: z.boolean().optional(),
  healthHistory: z.string().min(1).optional(),
  locationFound: z.string().min(1).optional(),
  origin: z.enum(['FOUND', 'INTERVENTION', 'VET', 'RETURN']).optional(),
  status: z.enum(['ADOPTION', 'FOSTER_HOME', 'FOUNDATION', 'VETERINARY_CLINIC']).optional(),
  currentLocationId: z.number().int().positive().optional(),
  notes: z.string().optional(),
});

interface Params {
  params: { id: string };
}

// GET: Fetch a single animal by ID
export async function GET(request: Request, { params }: Params) {
  // TODO: Add authentication check
  const id = parseInt(params.id, 10);
  if (isNaN(id)) {
    return NextResponse.json({ error: 'Nieprawidłowe ID zwierzęcia' }, { status: 400 });
  }

  try {
    const animal = await prisma.animal.findUnique({
      where: { id },
      include: {
        currentLocation: true,
        photos: true,
        documents: true,
        adoption: true,
      },
    });

    if (!animal) {
      return NextResponse.json({ error: 'Nie znaleziono zwierzęcia' }, { status: 404 });
    }
    return NextResponse.json(animal);
  } catch (error) {
    console.error(`Failed to fetch animal ${id}:`, error);
    return NextResponse.json({ error: 'Błąd pobierania danych' }, { status: 500 });
  }
}

// PUT: Update an animal by ID
export async function PUT(request: Request, { params }: Params) {
  // TODO: Add authentication check
  const id = parseInt(params.id, 10);
  if (isNaN(id)) {
    return NextResponse.json({ error: 'Nieprawidłowe ID zwierzęcia' }, { status: 400 });
  }

  try {
    const json = await request.json();
    const data = animalUpdateSchema.parse(json);

    // If location is being updated, set status based on location type
    let updateData = { ...data };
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
        updateData.status = typeToStatusMap[location.type] as any;
      }
    }

    const updatedAnimal = await prisma.animal.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json(updatedAnimal);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error(`Failed to update animal ${id}:`, error);
    return NextResponse.json({ error: 'Błąd zapisu danych' }, { status: 500 });
  }
}

// DELETE: Delete an animal by ID
export async function DELETE(request: Request, { params }: Params) {
  // TODO: Add authentication check
  const id = parseInt(params.id, 10);
  if (isNaN(id)) {
    return NextResponse.json({ error: 'Nieprawidłowe ID zwierzęcia' }, { status: 400 });
  }

  try {
    // Note: Photos and Documents have onDelete: Cascade, so they will be deleted automatically
    // by the database. However, the files in S3 will NOT be. We need to handle that separately.
    // For now, we just delete the database record.
    await prisma.animal.delete({
      where: { id },
    });

    return new NextResponse(null, { status: 204 }); // No Content
  } catch (error) {
    console.error(`Failed to delete animal ${id}:`, error);
    return NextResponse.json({ error: 'Nie można usunąć zwierzęcia' }, { status: 500 });
  }
}
