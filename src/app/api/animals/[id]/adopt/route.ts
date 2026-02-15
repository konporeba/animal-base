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
    return NextResponse.json({ error: 'Invalid animal ID' }, { status: 400 });
  }

  try {
    const json = await request.json();
    const data = adoptionSchema.parse(json);

    // Use a transaction to update the animal's status and create the adoption record
    const result = await prisma.$transaction(async (tx) => {
      // Check if animal is already adopted
      const existingAdoption = await tx.adoption.findUnique({ where: { animalId } });
      if (existingAdoption) {
        return { conflict: true };
      }

      // Update animal status
      await tx.animal.update({
        where: { id: animalId },
        data: { status: 'ADOPTION' },
      });

      // Create adoption record
      const newAdoption = await tx.adoption.create({
        data: {
          animalId,
          ...data,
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
    return NextResponse.json({ error: error.message || 'Failed to create adoption' }, { status: 500 });
  }
}

// PUT: Update an existing adoption
export async function PUT(request: Request, { params }: Params) {
  // TODO: Add authentication check (handled by middleware)
  const animalId = parseInt(params.id, 10);
  if (isNaN(animalId)) {
    return NextResponse.json({ error: 'Invalid animal ID' }, { status: 400 });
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
    return NextResponse.json({ error: 'Failed to update adoption' }, { status: 500 });
  }
}

// DELETE: Remove adoption record
export async function DELETE(request: Request, { params }: Params) {
  const animalId = parseInt(params.id, 10);
  if (isNaN(animalId)) {
    return NextResponse.json({ error: 'Invalid animal ID' }, { status: 400 });
  }

  try {
    // Delete the adoption record
    await prisma.adoption.delete({
      where: { animalId },
    });

    return NextResponse.json({ message: 'Adoption record deleted successfully' });

  } catch (error) {
    console.error(`Failed to delete adoption for animal ${animalId}:`, error);
    return NextResponse.json({ error: 'Failed to delete adoption' }, { status: 500 });
  }
}
