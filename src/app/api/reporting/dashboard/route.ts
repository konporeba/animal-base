// src/app/api/reporting/dashboard/route.ts
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

type MonthlyRow = { month: Date; count: number | bigint };
type LocationTypeRow = { type: string; count: bigint };

const toKey = (date: Date) => `${date.getFullYear()}-${date.getMonth() + 1}`;

const toNumber = (value: number | bigint | null | undefined) => {
  if (typeof value === 'bigint') return Number(value);
  return typeof value === 'number' ? value : 0;
};

const buildMonthList = (start: Date, months: number) => {
  const list: Date[] = [];
  for (let i = 0; i < months; i += 1) {
    list.push(new Date(start.getFullYear(), start.getMonth() + i, 1));
  }
  return list;
};

export async function GET() {
  try {
    const now = new Date();
    const startOfWindow = new Date(now.getFullYear(), now.getMonth() - 11, 1);
    const monthList = buildMonthList(startOfWindow, 12);

    // Get location type breakdown using raw SQL to join Animal with Location
    const locationTypeGroups = await prisma.$queryRaw<LocationTypeRow[]>`
      SELECT l.type, COUNT(a.id)::bigint AS count
      FROM "Animal" a
      LEFT JOIN "Location" l ON a."currentLocationId" = l.id
      WHERE l.type IS NOT NULL
      GROUP BY l.type
    `;

    const [
      originGroups,
      speciesGroups,
      genderGroups,
      totalAnimals,
      recentTotal,
      recentInAdoption,
      recentSterilized,
      monthlyIntakes,
      monthlyAdoptions,
      monthlyReturns,
      avgAdoptionDays,
    ] = await Promise.all([
      prisma.animal.groupBy({
        by: ['origin'],
        where: {
          createdAt: { gte: startOfWindow },
        },
        _count: { origin: true },
      }),
      prisma.animal.groupBy({
        by: ['species'],
        _count: { species: true },
      }),
      prisma.animal.groupBy({
        by: ['gender'],
        _count: { gender: true },
      }),
      prisma.animal.count(),
      prisma.animal.count({
        where: {
          createdAt: { gte: startOfWindow },
        },
      }),
      // Count animals in ADOPTION type locations (adopted animals)
      prisma.$queryRaw<{ count: bigint }[]>`
        SELECT COUNT(a.id)::bigint AS count
        FROM "Animal" a
        JOIN "Location" l ON a."currentLocationId" = l.id
        WHERE l.type = 'ADOPTION'
          AND a."createdAt" >= ${startOfWindow}
      `,
      prisma.animal.count({
        where: {
          sterilized: true,
          createdAt: { gte: startOfWindow },
        },
      }),
      prisma.$queryRaw<MonthlyRow[]>`
        SELECT date_trunc('month', "createdAt") AS month,
               COUNT(*)::int AS count
        FROM "Animal"
        WHERE "createdAt" >= ${startOfWindow}
        GROUP BY 1
        ORDER BY 1
      `,
      // Count animals in ADOPTION locations by intake month
      prisma.$queryRaw<MonthlyRow[]>`
        SELECT date_trunc('month', a."createdAt") AS month,
               COUNT(*)::int AS count
        FROM "Animal" a
        JOIN "Location" l ON a."currentLocationId" = l.id
        WHERE l.type = 'ADOPTION'
          AND a."createdAt" >= ${startOfWindow}
        GROUP BY 1
        ORDER BY 1
      `,
      prisma.$queryRaw<MonthlyRow[]>`
        SELECT date_trunc('month', "createdAt") AS month,
               COUNT(*)::int AS count
        FROM "Animal"
        WHERE "createdAt" >= ${startOfWindow}
          AND "origin" = 'RETURN'
        GROUP BY 1
        ORDER BY 1
      `,
      prisma.$queryRaw<{ avg_days: number | null }[]>`
        SELECT AVG(EXTRACT(EPOCH FROM ("Adoption"."createdAt" - "Animal"."createdAt")) / 86400) AS avg_days
        FROM "Adoption"
        JOIN "Animal" ON "Animal"."id" = "Adoption"."animalId"
        WHERE "Adoption"."createdAt" >= ${startOfWindow}
      `,
    ]);

    // Build location type breakdown for status breakdown
    const statusBreakdown = locationTypeGroups.map((row) => ({
      status: row.type,
      count: toNumber(row.count),
    }));

    const originBreakdown = originGroups.map((row) => ({
      origin: row.origin,
      count: row._count.origin,
    }));
    const speciesBreakdown = speciesGroups.map((row) => ({
      species: row.species,
      count: row._count.species,
    }));
    const genderBreakdown = genderGroups.map((row) => ({
      gender: row.gender,
      count: row._count.gender,
    }));

    const intakesMap = new Map(
      monthlyIntakes.map((row) => [toKey(row.month), toNumber(row.count)]),
    );
    const adoptionsMap = new Map(
      monthlyAdoptions.map((row) => [toKey(row.month), toNumber(row.count)]),
    );
    const returnsMap = new Map(
      monthlyReturns.map((row) => [toKey(row.month), toNumber(row.count)]),
    );

    const monthlySeries = monthList.map((monthDate) => {
      const key = toKey(monthDate);
      return {
        month: monthDate.toISOString(),
        intakes: intakesMap.get(key) ?? 0,
        adoptions: adoptionsMap.get(key) ?? 0,
        returns: returnsMap.get(key) ?? 0,
      };
    });

    const intakesTotal = recentTotal;
    const returnsTotal = monthlySeries.reduce(
      (sum, row) => sum + row.returns,
      0,
    );

    // Build location type map for KPIs
    const locationTypeMap = new Map(
      locationTypeGroups.map((row) => [row.type, toNumber(row.count)]),
    );

    const inAdoptionCount = toNumber(recentInAdoption[0]?.count ?? 0);

    const adoptionRate =
      intakesTotal > 0
        ? Math.round((inAdoptionCount / intakesTotal) * 100)
        : 0;
    const sterilizedRate =
      intakesTotal > 0
        ? Math.round((recentSterilized / intakesTotal) * 100)
        : 0;
    const avgDays =
      avgAdoptionDays?.[0]?.avg_days !== null &&
      avgAdoptionDays?.[0]?.avg_days !== undefined
        ? Math.round(Number(avgAdoptionDays[0].avg_days) * 10) / 10
        : null;

    const payload = {
      updatedAt: now.toISOString(),
      kpis: {
        totalAnimals,
        inAdoption: locationTypeMap.get('ADOPTION') ?? 0,
        inFoster: locationTypeMap.get('FOSTER_HOME') ?? 0,
        inFoundation: locationTypeMap.get('FOUNDATION') ?? 0,
        inVet: locationTypeMap.get('VETERINARY') ?? 0,
        intakesTotal,
        returnsTotal,
        adoptionRate,
        sterilizedRate,
        avgDaysToAdoption: avgDays,
      },
      monthlySeries,
      statusBreakdown,
      originBreakdown,
      speciesBreakdown,
      genderBreakdown,
    };

    return NextResponse.json(payload, {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    });
  } catch (error) {
    console.error('Failed to generate dashboard data:', error);
    return NextResponse.json(
      { error: 'Failed to generate dashboard data' },
      { status: 500 },
    );
  }
}
