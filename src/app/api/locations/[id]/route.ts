// src/app/api/locations/[id]/route.ts
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { z } from 'zod';
import { jwtVerify } from 'jose';

const SECRET_KEY = new TextEncoder().encode(process.env.JWT_SECRET);

// Helper function to get user from request
async function getUserFromRequest(request: Request) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }

    const token = authHeader.split(' ')[1];
    const { payload } = await jwtVerify(token, SECRET_KEY);

    const user = await prisma.user.findUnique({
      where: { id: payload.userId as number },
    });

    return user;
  } catch (error) {
    return null;
  }
}

// Zod schema for location update
const locationUpdateSchema = z.object({
  name: z.string().min(1, { message: "Nazwa jest wymagana" }).optional(),
  type: z.enum(['FOUNDATION', 'FOSTER_HOME', 'VETERINARY', 'ADOPTION']).optional(),
  address: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  email: z.string().email({ message: "Niepoprawny format email" }).optional().nullable().or(z.literal('')),
  notes: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
});

// GET: Get location by ID
export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const locationId = parseInt(params.id);

    if (isNaN(locationId)) {
      return NextResponse.json(
        { error: 'Nieprawidłowe ID lokalizacji' },
        { status: 400 }
      );
    }

    const location = await prisma.location.findUnique({
      where: { id: locationId },
      include: {
        _count: {
          select: { animals: true, users: true },
        },
      },
    });

    if (!location) {
      return NextResponse.json(
        { error: 'Lokalizacja nie została znaleziona' },
        { status: 404 }
      );
    }

    return NextResponse.json(location);
  } catch (error) {
    console.error('Error fetching location:', error);
    return NextResponse.json(
      { error: 'Błąd podczas pobierania lokalizacji' },
      { status: 500 }
    );
  }
}

// PUT: Update location (ADMIN only)
export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    // Check if user is admin
    const user = await getUserFromRequest(request);

    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Brak uprawnień' },
        { status: 403 }
      );
    }

    const locationId = parseInt(params.id);

    if (isNaN(locationId)) {
      return NextResponse.json(
        { error: 'Nieprawidłowe ID lokalizacji' },
        { status: 400 }
      );
    }

    const body = await request.json();

    // Validate request body
    const validationResult = locationUpdateSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: validationResult.error.errors[0].message },
        { status: 400 }
      );
    }

    const data = validationResult.data;

    // Update location
    const location = await prisma.location.update({
      where: { id: locationId },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.type !== undefined && { type: data.type }),
        ...(data.address !== undefined && { address: data.address }),
        ...(data.city !== undefined && { city: data.city }),
        ...(data.phone !== undefined && { phone: data.phone }),
        ...(data.email !== undefined && { email: data.email }),
        ...(data.notes !== undefined && { notes: data.notes }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
      },
    });

    return NextResponse.json(location);
  } catch (error) {
    console.error('Error updating location:', error);
    return NextResponse.json(
      { error: 'Błąd podczas aktualizacji lokalizacji' },
      { status: 500 }
    );
  }
}

// DELETE: Soft delete location (ADMIN only)
export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    // Check if user is admin
    const user = await getUserFromRequest(request);

    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Brak uprawnień' },
        { status: 403 }
      );
    }

    const locationId = parseInt(params.id);

    if (isNaN(locationId)) {
      return NextResponse.json(
        { error: 'Nieprawidłowe ID lokalizacji' },
        { status: 400 }
      );
    }

    // Soft delete by setting isActive to false
    const location = await prisma.location.update({
      where: { id: locationId },
      data: { isActive: false },
    });

    return NextResponse.json({
      message: 'Lokalizacja została dezaktywowana',
      location,
    });
  } catch (error) {
    console.error('Error deleting location:', error);
    return NextResponse.json(
      { error: 'Błąd podczas usuwania lokalizacji' },
      { status: 500 }
    );
  }
}
