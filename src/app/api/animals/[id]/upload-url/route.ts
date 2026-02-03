// src/app/api/animals/[id]/upload-url/route.ts
import { NextResponse } from 'next/server';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import s3Client from '@/lib/s3';
import prisma from '@/lib/prisma';
import crypto from 'crypto';

const { S3_BUCKET_NAME } = process.env;
const PRESIGNED_URL_EXPIRES_IN = 300; // 5 minutes

interface Params {
  params: { id: string };
}

export async function POST(request: Request, { params }: Params) {
  // TODO: Add authentication check
  const animalId = parseInt(params.id, 10);
  if (isNaN(animalId)) {
    return NextResponse.json({ error: 'Invalid animal ID' }, { status: 400 });
  }

  try {
    const { fileName, fileType, uploadType } = await request.json();
    if (!fileName || !fileType || !uploadType) {
      return NextResponse.json({ error: 'fileName, fileType, and uploadType are required' }, { status: 400 });
    }
    if (uploadType !== 'photo' && uploadType !== 'document') {
      return NextResponse.json({ error: 'uploadType must be "photo" or "document"' }, { status: 400 });
    }
    
    // Check animal exists
    const animal = await prisma.animal.findUnique({ where: { id: animalId } });
    if (!animal) {
      return NextResponse.json({ error: 'Animal not found' }, { status: 404 });
    }

    // Limit photos to 5
    if (uploadType === 'photo') {
      const photoCount = await prisma.photo.count({ where: { animalId } });
      if (photoCount >= 5) {
        return NextResponse.json({ error: 'Można dodać maksymalnie 5 zdjęć.' }, { status: 400 });
      }
    }

    // Generate a unique key for the S3 object
    const randomBytes = crypto.randomBytes(16);
    const key = `${uploadType}s/${animalId}/${randomBytes.toString('hex')}-${fileName}`;

    // Generate presigned URL
    const command = new PutObjectCommand({
      Bucket: S3_BUCKET_NAME,
      Key: key,
      ContentType: fileType,
    });
    const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: PRESIGNED_URL_EXPIRES_IN });

    // Create a record in the database
    let dbRecord;
    const fileUrl = uploadUrl.split('?')[0]; // The final URL of the object

    if (uploadType === 'photo') {
      dbRecord = await prisma.photo.create({
        data: {
          animalId,
          key,
          url: fileUrl,
        }
      });
    } else { // document
      dbRecord = await prisma.document.create({
        data: {
          animalId,
          key,
          url: fileUrl,
          fileName,
        }
      });
    }

    return NextResponse.json({ uploadUrl, fileRecord: dbRecord });

  } catch (error) {
    console.error('Failed to generate presigned URL:', error);
    return NextResponse.json({ error: 'Failed to generate upload URL' }, { status: 500 });
  }
}
