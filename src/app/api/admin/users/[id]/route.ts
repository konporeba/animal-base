// src/app/api/admin/users/[id]/route.ts
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { z } from 'zod';
import { jwtVerify } from 'jose';

const SECRET_KEY = new TextEncoder().encode(process.env.JWT_SECRET);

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
  } catch {
    return null;
  }
}

const patchUserSchema = z.object({
  role: z.enum(['USER', 'ADMIN']).optional(),
  isActive: z.boolean().optional(),
  name: z.string().min(1, { message: 'Imię i nazwisko jest wymagane' }).optional(),
  email: z.string().email({ message: 'Niepoprawny format email' }).optional(),
});

// PATCH: Update user role / active status (admin only)
export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const requestingUser = await getUserFromRequest(request);
  if (!requestingUser || requestingUser.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Brak uprawnień' }, { status: 403 });
  }

  const targetId = parseInt(params.id, 10);
  if (isNaN(targetId)) {
    return NextResponse.json({ error: 'Nieprawidłowe ID użytkownika' }, { status: 400 });
  }

  const body = await request.json();
  const validation = patchUserSchema.safeParse(body);
  if (!validation.success) {
    return NextResponse.json(
      { error: validation.error.errors[0].message },
      { status: 400 }
    );
  }

  // Guard: cannot change own role
  if (validation.data.role !== undefined && targetId === requestingUser.id) {
    return NextResponse.json(
      { error: 'Nie możesz zmienić własnej roli' },
      { status: 400 }
    );
  }

  const updatedUser = await prisma.user.update({
    where: { id: targetId },
    data: validation.data,
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  return NextResponse.json(updatedUser);
}

// DELETE: Delete a user (admin only)
export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const requestingUser = await getUserFromRequest(request);
  if (!requestingUser || requestingUser.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Brak uprawnień' }, { status: 403 });
  }

  const targetId = parseInt(params.id, 10);
  if (isNaN(targetId)) {
    return NextResponse.json({ error: 'Nieprawidłowe ID użytkownika' }, { status: 400 });
  }

  // Guard: cannot delete own account
  if (targetId === requestingUser.id) {
    return NextResponse.json(
      { error: 'Nie możesz usunąć własnego konta' },
      { status: 400 }
    );
  }

  await prisma.user.delete({ where: { id: targetId } });

  return new NextResponse(null, { status: 204 });
}
