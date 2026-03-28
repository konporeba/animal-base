import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting data migration for location system...');

  // 1. Create default locations
  console.log('Creating default locations...');

  const foundationLocation = await prisma.location.upsert({
    where: { id: 1 },
    update: {},
    create: {
      name: 'Fundacja - domyślna',
      type: 'FOUNDATION',
      address: null,
      city: null,
      isActive: true,
    },
  });
  console.log(`Created: ${foundationLocation.name}`);

  const fosterHomeLocation = await prisma.location.upsert({
    where: { id: 2 },
    update: {},
    create: {
      name: 'Dom tymczasowy - domyślny',
      type: 'FOSTER_HOME',
      address: null,
      city: null,
      isActive: true,
    },
  });
  console.log(`Created: ${fosterHomeLocation.name}`);

  const veterinaryLocation = await prisma.location.upsert({
    where: { id: 3 },
    update: {},
    create: {
      name: 'Klinika weterynaryjna - domyślna',
      type: 'VETERINARY',
      address: null,
      city: null,
      isActive: true,
    },
  });
  console.log(`Created: ${veterinaryLocation.name}`);

  const adoptionLocation = await prisma.location.upsert({
    where: { id: 4 },
    update: {},
    create: {
      name: 'Adoptowane',
      type: 'ADOPTION',
      address: null,
      city: null,
      isActive: true,
    },
  });
  console.log(`Created: ${adoptionLocation.name}`);

  // 2. Map status to location ID
  const statusToLocationId: Record<string, number | undefined> = {
    FOUNDATION: foundationLocation.id,
    FOSTER_HOME: fosterHomeLocation.id,
    VETERINARY_CLINIC: veterinaryLocation.id,
    ADOPTION: adoptionLocation.id,
    // SHELTER has no corresponding location in this migration — those animals are skipped
  };

  // 3. Migrate existing animals
  console.log('\nMigrating existing animals...');

  const animals = await prisma.animal.findMany({
    where: {
      currentLocationId: null,
    },
  });

  for (const animal of animals) {
    const locationId = statusToLocationId[animal.status];
    if (locationId === undefined) continue;
    await prisma.animal.update({
      where: { id: animal.id },
      data: { currentLocationId: locationId },
    });
  }
  console.log(`Migrated ${animals.length} animals to their locations`);

  // 4. Set first user as ADMIN
  console.log('\nSetting first user as ADMIN...');

  const firstUser = await prisma.user.findFirst({
    orderBy: { createdAt: 'asc' },
  });

  if (firstUser) {
    await prisma.user.update({
      where: { id: firstUser.id },
      data: { role: 'ADMIN' },
    });
    console.log(`User ${firstUser.email} is now ADMIN`);
  } else {
    console.log('No users found to set as ADMIN');
  }

  console.log('\n✅ Data migration completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during data migration:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
