// src/app/api/locations/route.ts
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

// Zod schema for location validation
const locationSchema = z.object({
  name: z.string().min(1, { message: "Nazwa jest wymagana" }),
  type: z.enum(['FOUNDATION', 'FOSTER_HOME', 'VETERINARY', 'ADOPTION']),
  address: z.string().optional(),
  city: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email({ message: "Niepoprawny format email" }).optional().or(z.literal('')),
  notes: z.string().optional(),
});

// GET: List all active locations with optional filtering
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const isActive = searchParams.get('isActive');

    const where: any = {};

    // Filter by type if provided
    if (type) {
      where.type = type;
    }

    // Filter by isActive (default to true)
    if (isActive !== null) {
      where.isActive = isActive === 'false' ? false : true;
    } else {
      where.isActive = true; // Default to active locations only
    }

    const locations = await prisma.location.findMany({
      where,
      include: {
        _count: {
          select: { animals: true },
        },
      },
      orderBy: [
        { type: 'asc' },
        { name: 'asc' },
      ],
    });

    return NextResponse.json(locations);
  } catch (error) {
    console.error('Error fetching locations:', error);
    return NextResponse.json(
      { error: 'Błąd podczas pobierania lokalizacji' },
      { status: 500 }
    );
  }
}

// POST: Create new location (ADMIN only)
export async function POST(request: Request) {
  try {
    // Check if user is admin
    const user = await getUserFromRequest(request);

    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Brak uprawnień' },
        { status: 403 }
      );
    }

    const body = await request.json();

    // Validate request body
    const validationResult = locationSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: validationResult.error.errors[0].message },
        { status: 400 }
      );
    }

    const data = validationResult.data;

    // Create location
    const location = await prisma.location.create({
      data: {
        name: data.name,
        type: data.type,
        address: data.address || null,
        city: data.city || null,
        phone: data.phone || null,
        email: data.email || null,
        notes: data.notes || null,
        isActive: true,
      },
    });

    return NextResponse.json(location, { status: 201 });
  } catch (error) {
    console.error('Error creating location:', error);
    return NextResponse.json(
      { error: 'Błąd podczas tworzenia lokalizacji' },
      { status: 500 }
    );
  }
}
