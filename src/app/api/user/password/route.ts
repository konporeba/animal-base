// src/app/api/user/password/route.ts
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { jwtVerify } from 'jose';

const SECRET_KEY = new TextEncoder().encode(process.env.JWT_SECRET);

async function getUserIdFromRequest(request: Request): Promise<number | null> {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.split(' ')[1];
    const { payload } = await jwtVerify(token, SECRET_KEY);
    return payload.userId as number;
  } catch {
    return null;
  }
}

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, { message: 'Aktualne hasło jest wymagane' }),
  newPassword: z.string().min(6, { message: 'Nowe hasło musi mieć co najmniej 6 znaków' }),
});

// PUT: Change own password
export async function PUT(request: Request) {
  const userId = await getUserIdFromRequest(request);
  if (!userId) {
    return NextResponse.json({ error: 'Nie można zidentyfikować użytkownika' }, { status: 401 });
  }

  const body = await request.json();
  const validation = changePasswordSchema.safeParse(body);
  if (!validation.success) {
    return NextResponse.json({ error: validation.error.errors[0].message }, { status: 400 });
  }

  const { currentPassword, newPassword } = validation.data;

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    return NextResponse.json({ error: 'Użytkownik nie został znaleziony' }, { status: 404 });
  }

  const isCurrentValid = await bcrypt.compare(currentPassword, user.password);
  if (!isCurrentValid) {
    return NextResponse.json({ error: 'Aktualne hasło jest nieprawidłowe' }, { status: 400 });
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({
    where: { id: userId },
    data: { password: hashedPassword },
  });

  return NextResponse.json({ message: 'Hasło zostało zmienione' });
}
