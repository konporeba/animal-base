// src/app/api/documents/[id]/route.ts
import { NextResponse } from 'next/server';
import { DeleteObjectCommand } from '@aws-sdk/client-s3';
import prisma from '@/lib/prisma';
import s3Client from '@/lib/s3';

const { S3_BUCKET_NAME } = process.env;

interface Params {
  params: { id: string };
}

// DELETE: Remove a single document (DB + S3 object)
export async function DELETE(request: Request, { params }: Params) {
  // TODO: Add authentication check
  const id = parseInt(params.id, 10);
  if (isNaN(id)) {
    return NextResponse.json({ error: 'Invalid document ID' }, { status: 400 });
  }

  if (!S3_BUCKET_NAME) {
    return NextResponse.json(
      { error: 'S3 bucket not configured' },
      { status: 500 },
    );
  }

  try {
    const document = await prisma.document.findUnique({ where: { id } });
    if (!document) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    await s3Client.send(
      new DeleteObjectCommand({
        Bucket: S3_BUCKET_NAME,
        Key: document.key,
      }),
    );

    await prisma.document.delete({ where: { id } });

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error(`Failed to delete document ${id}:`, error);
    return NextResponse.json(
      { error: 'Failed to delete document' },
      { status: 500 },
    );
  }
}
