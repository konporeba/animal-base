// src/app/api/photos/[id]/route.ts
import { NextResponse } from 'next/server';
import { DeleteObjectCommand } from '@aws-sdk/client-s3';
import prisma from '@/lib/prisma';
import s3Client from '@/lib/s3';

const { S3_BUCKET_NAME } = process.env;

interface Params {
  params: { id: string };
}

// DELETE: Remove a single photo (DB + S3 object)
export async function DELETE(request: Request, { params }: Params) {
  // TODO: Add authentication check
  const id = parseInt(params.id, 10);
  if (isNaN(id)) {
    return NextResponse.json({ error: 'Nieprawidłowe ID zdjęcia' }, { status: 400 });
  }

  if (!S3_BUCKET_NAME) {
    return NextResponse.json(
      { error: 'Błąd konfiguracji serwera' },
      { status: 500 },
    );
  }

  try {
    const photo = await prisma.photo.findUnique({ where: { id } });
    if (!photo) {
      return NextResponse.json({ error: 'Nie znaleziono zdjęcia' }, { status: 404 });
    }

    // Remove object from S3 (DeleteObject is idempotent)
    await s3Client.send(
      new DeleteObjectCommand({
        Bucket: S3_BUCKET_NAME,
        Key: photo.key,
      }),
    );

    // Remove DB record
    await prisma.photo.delete({ where: { id } });

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error(`Failed to delete photo ${id}:`, error);
    return NextResponse.json(
      { error: 'Nie można usunąć zdjęcia' },
      { status: 500 },
    );
  }
}
