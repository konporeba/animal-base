import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const existingShelter = await prisma.location.findFirst({
    where: {
      type: 'SHELTER',
    },
  });

  if (!existingShelter) {
    const shelter = await prisma.location.create({
      data: {
        name: 'Schronisko - domyślne',
        type: 'SHELTER',
        isActive: true,
      },
    });
    console.log('✅ Created default shelter:', shelter.name);
  } else {
    console.log('✅ Shelter location already exists:', existingShelter.name);
  }
}

main()
  .catch((e) => {
    console.error('❌ Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
