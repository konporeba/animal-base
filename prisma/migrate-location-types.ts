import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting location type migration...');

  // 1. Find the "Adoptowane" location
  const adoptionLocation = await prisma.location.findFirst({
    where: { type: 'ADOPTION' as any },
  });

  if (adoptionLocation) {
    console.log(`Found adoption location: ${adoptionLocation.name}`);

    // Get all animals at this location
    const animalsAtAdoption = await prisma.animal.findMany({
      where: { currentLocationId: adoptionLocation.id },
    });

    console.log(`Found ${animalsAtAdoption.length} animals at adoption location`);

    // Set their currentLocationId to null (they're adopted, no physical location)
    for (const animal of animalsAtAdoption) {
      await prisma.animal.update({
        where: { id: animal.id },
        data: { currentLocationId: null },
      });
    }

    // Delete the adoption location
    await prisma.location.delete({
      where: { id: adoptionLocation.id },
    });

    console.log('Removed adoption location');
  }

  // 2. Create a default shelter location if it doesn't exist
  const existingShelter = await prisma.location.findFirst({
    where: {
      name: { contains: 'Schronisko', mode: 'insensitive' },
    },
  });

  if (!existingShelter) {
    const shelter = await prisma.location.create({
      data: {
        name: 'Schronisko - domyślne',
        type: 'SHELTER' as any,
        isActive: true,
      },
    });
    console.log(`Created default shelter: ${shelter.name}`);
  }

  console.log('\n✅ Location type migration completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during migration:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
