// src/app/api/reporting/summary/route.ts
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  // TODO: Add authentication check
  try {
    const now = new Date();
    const startOfCurrentYear = new Date(now.getFullYear(), 0, 1);
    const startOfCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Yearly counts
    const yearlyIntakes = await prisma.animal.count({
      where: {
        createdAt: { gte: startOfCurrentYear },
      },
    });
    const currentInAdoption = await prisma.animal.count({
      where: {
        status: 'ADOPTION',
      },
    });
    const yearlyReturns = await prisma.animal.count({
        where: {
            origin: 'RETURN',
            createdAt: { gte: startOfCurrentYear },
        }
    });

    // Monthly counts
    const monthlyIntakes = await prisma.animal.count({
        where: {
          createdAt: { gte: startOfCurrentMonth },
        },
    });
    const monthlyReturns = await prisma.animal.count({
        where: {
            origin: 'RETURN',
            createdAt: { gte: startOfCurrentMonth },
        }
    });

    const summary = {
      yearly: {
        year: now.getFullYear(),
        intakes: yearlyIntakes,
        adoptions: currentInAdoption,
        returns: yearlyReturns,
      },
      monthly: {
        month: now.getMonth() + 1,
        year: now.getFullYear(),
        intakes: monthlyIntakes,
        adoptions: currentInAdoption,
        returns: monthlyReturns,
      },
    };

    return NextResponse.json(summary, {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    });

  } catch (error) {
    console.error('Failed to generate summary:', error);
    return NextResponse.json(
      { error: 'Failed to generate summary' },
      { status: 500 }
    );
  }
}
