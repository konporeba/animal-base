// src/app/api/reporting/export/excel/route.ts
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import * as XLSX from 'xlsx';
import { calculateAge } from '@/lib/age';

// Always query live data; without this Next.js prerenders the export at build time.
export const dynamic = 'force-dynamic';

export async function GET() {
  // TODO: Add authentication check
  try {
    const statusLabels: Record<string, string> = {
      ADOPTION: 'Do adopcji',
      FOSTER_HOME: 'Dom tymczasowy',
      FOUNDATION: 'Fundacja',
      SHELTER: 'Schronisko',
      VETERINARY_CLINIC: 'Klinika weterynaryjna',
    };

    const originLabels: Record<string, string> = {
      FOUND: 'Znalezione',
      INTERVENTION: 'Interwencja',
      VET: 'Weterynarz',
      RETURN: 'Zwrot',
    };

    // 1. Fetch all animals
    const animals = await prisma.animal.findMany({
      include: {
        adoption: true,
      },
      orderBy: {
        id: 'asc',
      },
    });

    if (animals.length === 0) {
      return NextResponse.json({ message: 'Brak danych zwierząt do eksportu' }, { status: 404 });
    }

    // 2. Format the data for the worksheet
    const dataToExport = animals.map(animal => ({
      'ID zwierzęcia': animal.id,
      'Imię': animal.name,
      'Gatunek': animal.species === 'DOG' ? 'Pies' : 'Kot',
      'Płeć': animal.gender === 'MALE' ? 'Samiec' : 'Samica',
      'Wiek': animal.estimatedBirthDate ? calculateAge(animal.estimatedBirthDate) : 'Nieznany',
      'Maść': animal.color,
      'Status': statusLabels[animal.status] || animal.status,
      'Pochodzenie': originLabels[animal.origin] || animal.origin,
      'Miejsce znalezienia': animal.locationFound,
      'Wysterylizowany': animal.sterilized ? 'Tak' : 'Nie',
      'Nr czipa': animal.chipNumber || 'Brak',
      'Cechy szczególne': animal.distinguishingFeatures || '',
      'Historia zdrowia': animal.healthHistory || '',
      'Notatki ogólne': animal.notes || '',
      'Data adopcji': animal.adoption?.createdAt.toLocaleDateString('pl-PL') || '',
      'Imię i nazwisko adoptującego': animal.adoption?.adopterName || '',
      'Adres': animal.adoption?.adopterAddress || '',
      'Telefon': animal.adoption?.adopterPhone || '',
      'Email': animal.adoption?.adopterEmail || '',
      'Notatki adopcyjne': animal.adoption?.adoptionNotes || '',
    }));

    // 3. Create a worksheet and workbook
    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Zwierzęta');

    // Set column widths
    worksheet['!cols'] = [
      { wch: 12 }, // ID zwierzęcia
      { wch: 20 }, // Imię
      { wch: 10 }, // Gatunek
      { wch: 10 }, // Płeć
      { wch: 10 }, // Wiek
      { wch: 15 }, // Maść
      { wch: 20 }, // Status
      { wch: 20 }, // Pochodzenie
      { wch: 25 }, // Miejsce znalezienia
      { wch: 15 }, // Wysterylizowany
      { wch: 20 }, // Nr czipa
      { wch: 40 }, // Cechy szczególne
      { wch: 40 }, // Historia zdrowia
      { wch: 40 }, // Notatki ogólne
      { wch: 15 }, // Data adopcji
      { wch: 30 }, // Imię i nazwisko adoptującego
      { wch: 40 }, // Adres
      { wch: 15 }, // Telefon
      { wch: 30 }, // Email
      { wch: 50 }, // Notatki adopcyjne
    ];

    // 4. Generate the Excel file buffer
    const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });

    // 5. Return the file as a response
    const headers = new Headers();
    headers.append('Content-Disposition', `attachment; filename="raport-zwierzeta-${new Date().toISOString().split('T')[0]}.xlsx"`);
    headers.append('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');

    return new NextResponse(Buffer.from(buffer), {
      status: 200,
      headers,
    });

  } catch (error) {
    console.error('Failed to generate Excel report:', error);
    return NextResponse.json(
      { error: 'Błąd generowania raportu' },
      { status: 500 }
    );
  }
}
