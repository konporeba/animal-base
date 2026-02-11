// src/app/api/reporting/dashboard/route.ts
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

type MonthlyRow = { month: Date; count: number | bigint };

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

    const [
      statusGroups,
      originGroups,
      speciesGroups,
      genderGroups,
      recentTotal,
      recentInAdoption,
      recentSterilized,
      monthlyIntakes,
      monthlyAdoptions,
      monthlyReturns,
      avgAdoptionDays,
    ] = await Promise.all([
      prisma.animal.groupBy({
        by: ['status'],
        _count: { status: true },
      }),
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
      prisma.animal.count({
        where: {
          createdAt: { gte: startOfWindow },
        },
      }),
      prisma.animal.count({
        where: {
          status: 'ADOPTION',
          createdAt: { gte: startOfWindow },
        },
      }),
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
      prisma.$queryRaw<MonthlyRow[]>`
        SELECT date_trunc('month', "createdAt") AS month,
               COUNT(*)::int AS count
        FROM "Animal"
        WHERE "createdAt" >= ${startOfWindow}
          AND "status" = 'ADOPTION'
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

    const statusBreakdown = statusGroups.map((row) => ({
      status: row.status,
      count: row._count.status,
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

    const statusMap = new Map(
      statusBreakdown.map((row) => [row.status, row.count]),
    );
    const totalAnimals = statusBreakdown.reduce(
      (sum, row) => sum + row.count,
      0,
    );

    const adoptionRate =
      intakesTotal > 0
        ? Math.round((recentInAdoption / intakesTotal) * 100)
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
        inAdoption: statusMap.get('ADOPTION') ?? 0,
        inFoster: statusMap.get('FOSTER_HOME') ?? 0,
        inFoundation: statusMap.get('FOUNDATION') ?? 0,
        inVet: statusMap.get('VETERINARY_CLINIC') ?? 0,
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
