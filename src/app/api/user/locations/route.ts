// src/app/api/user/locations/route.ts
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

// Zod schema for location assignment
const locationAssignmentSchema = z.object({
  locationId: z.number().int().positive({ message: "Nieprawidłowe ID lokalizacji" }),
});

// GET: Get user's assigned locations
export async function GET(request: Request) {
  try {
    const userId = await getUserIdFromRequest(request);

    if (!userId) {
      return NextResponse.json(
        { error: 'Nie można zidentyfikować użytkownika' },
        { status: 401 }
      );
    }

    const userLocations = await prisma.userLocation.findMany({
      where: { userId },
      include: {
        location: true,
      },
    });

    const locations = userLocations.map((ul) => ul.location);

    return NextResponse.json(locations);
  } catch (error) {
    console.error('Error fetching user locations:', error);
    return NextResponse.json(
      { error: 'Błąd podczas pobierania lokalizacji użytkownika' },
      { status: 500 }
    );
  }
}

// POST: Assign user to a location
export async function POST(request: Request) {
  try {
    const userId = await getUserIdFromRequest(request);

    if (!userId) {
      return NextResponse.json(
        { error: 'Nie można zidentyfikować użytkownika' },
        { status: 401 }
      );
    }

    const body = await request.json();

    // Validate request body
    const validationResult = locationAssignmentSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: validationResult.error.errors[0].message },
        { status: 400 }
      );
    }

    const { locationId } = validationResult.data;

    // Check if location exists
    const location = await prisma.location.findUnique({
      where: { id: locationId },
    });

    if (!location) {
      return NextResponse.json(
        { error: 'Lokalizacja nie została znaleziona' },
        { status: 404 }
      );
    }

    // Check if assignment already exists
    const existingAssignment = await prisma.userLocation.findUnique({
      where: {
        userId_locationId: {
          userId,
          locationId,
        },
      },
    });

    if (existingAssignment) {
      return NextResponse.json(
        { error: 'Użytkownik jest już przypisany do tej lokalizacji' },
        { status: 400 }
      );
    }

    // Create assignment
    await prisma.userLocation.create({
      data: {
        userId,
        locationId,
      },
    });

    return NextResponse.json(
      { message: 'Przypisano użytkownika do lokalizacji', location },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error assigning user to location:', error);
    return NextResponse.json(
      { error: 'Błąd podczas przypisywania użytkownika do lokalizacji' },
      { status: 500 }
    );
  }
}

// DELETE: Remove user location assignment
export async function DELETE(request: Request) {
  try {
    const userId = await getUserIdFromRequest(request);

    if (!userId) {
      return NextResponse.json(
        { error: 'Nie można zidentyfikować użytkownika' },
        { status: 401 }
      );
    }

    const body = await request.json();

    // Validate request body
    const validationResult = locationAssignmentSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: validationResult.error.errors[0].message },
        { status: 400 }
      );
    }

    const { locationId } = validationResult.data;

    // Check if assignment exists
    const existingAssignment = await prisma.userLocation.findUnique({
      where: {
        userId_locationId: {
          userId,
          locationId,
        },
      },
    });

    if (!existingAssignment) {
      return NextResponse.json(
        { error: 'Przypisanie nie istnieje' },
        { status: 404 }
      );
    }

    // Delete assignment
    await prisma.userLocation.delete({
      where: {
        userId_locationId: {
          userId,
          locationId,
        },
      },
    });

    return NextResponse.json({
      message: 'Usunięto przypisanie użytkownika do lokalizacji',
    });
  } catch (error) {
    console.error('Error removing user location assignment:', error);
    return NextResponse.json(
      { error: 'Błąd podczas usuwania przypisania użytkownika do lokalizacji' },
      { status: 500 }
    );
  }
}
