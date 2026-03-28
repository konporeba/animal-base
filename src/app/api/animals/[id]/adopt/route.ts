// src/app/api/animals/[id]/adopt/route.ts
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { z } from 'zod';

const adoptionSchema = z.object({
  adopterName: z.string().min(1, "Imię i nazwisko adoptującego jest wymagane"),
  adopterAddress: z.string().min(1, "Adres jest wymagany"),
  adopterPhone: z.string().min(1, "Telefon jest wymagany"),
  adopterEmail: z
    .string()
    .email('Niepoprawny format email')
    .optional()
    .or(z.literal('')),
  adoptionNotes: z.string().optional(),
});

interface Params {
  params: { id: string };
}

// POST: Create a new adoption
export async function POST(request: Request, { params }: Params) {
  // TODO: Add authentication check (handled by middleware)
  const animalId = parseInt(params.id, 10);
  if (isNaN(animalId)) {
    return NextResponse.json({ error: 'Nieprawidłowe ID zwierzęcia' }, { status: 400 });
  }

  try {
    const json = await request.json();
    const data = adoptionSchema.parse(json);

    // Use a transaction to move animal to adoption location and create the adoption record
    const result = await prisma.$transaction(async (tx) => {
      // Check if animal is already adopted
      const existingAdoption = await tx.adoption.findUnique({ where: { animalId } });
      if (existingAdoption) {
        return { conflict: true };
      }

      // Find the ADOPTION type location
      const adoptionLocation = await tx.location.findFirst({
        where: { type: 'ADOPTION', isActive: true },
      });

      if (!adoptionLocation) {
        throw new Error('Brak aktywnej lokalizacji adopcji');
      }

      // Move animal to adoption location
      await tx.animal.update({
        where: { id: animalId },
        data: {
          currentLocationId: adoptionLocation.id,
          status: 'ADOPTION', // Keep for backward compatibility
        },
      });

      // Create adoption record
      const newAdoption = await tx.adoption.create({
        data: {
          animalId,
          adopterName: data.adopterName,
          adopterAddress: data.adopterAddress,
          adopterPhone: data.adopterPhone,
          adopterEmail: data.adopterEmail ?? '',
          adoptionNotes: data.adoptionNotes,
        },
      });

      return newAdoption;
    });

    if ((result as any)?.conflict) {
      return NextResponse.json({ error: 'To zwierzę ma już zarejestrowaną adopcję.' }, { status: 409 });
    }

    return NextResponse.json(result, { status: 201 });

  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error(`Failed to create adoption for animal ${animalId}:`, error);
    return NextResponse.json({ error: error.message || 'Nie można zapisać adopcji' }, { status: 500 });
  }
}

// PUT: Update an existing adoption
export async function PUT(request: Request, { params }: Params) {
  // TODO: Add authentication check (handled by middleware)
  const animalId = parseInt(params.id, 10);
  if (isNaN(animalId)) {
    return NextResponse.json({ error: 'Nieprawidłowe ID zwierzęcia' }, { status: 400 });
  }

  try {
    const json = await request.json();
    // For updates, all fields are optional
    const data = adoptionSchema.partial().parse(json);

    const updatedAdoption = await prisma.adoption.update({
      where: { animalId },
      data,
    });

    return NextResponse.json(updatedAdoption);

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error(`Failed to update adoption for animal ${animalId}:`, error);
    return NextResponse.json({ error: 'Nie można zaktualizować adopcji' }, { status: 500 });
  }
}

// DELETE: Remove adoption record
export async function DELETE(_request: Request, { params }: Params) {
  const animalId = parseInt(params.id, 10);
  if (isNaN(animalId)) {
    return NextResponse.json({ error: 'Nieprawidłowe ID zwierzęcia' }, { status: 400 });
  }

  try {
    // Delete the adoption record
    await prisma.adoption.delete({
      where: { animalId },
    });

    return NextResponse.json({ message: 'Adopcja została usunięta' });

  } catch (error) {
    console.error(`Failed to delete adoption for animal ${animalId}:`, error);
    return NextResponse.json({ error: 'Nie można usunąć adopcji' }, { status: 500 });
  }
}
