import { PrismaClient } from '@prisma/client';

// Inicialización simple (sin adapters)
const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando sembrado de datos (Seeding)...');

  // 1. Crear Empresa Base (Si no existe)
  const company = await prisma.company.upsert({
    where: { taxId: '20100200300' },
    update: {},
    create: {
      name: 'Tech Logistics SAC',
      taxId: '20100200300',
      status: 'active',
    },
  });

  console.log(`✅ Empresa creada: ${company.name}`);

  // 2. Crear Usuario Admin
  const user = await prisma.user.upsert({
    where: { email: 'admin@techlogistics.com' },
    update: {},
    create: {
      email: 'admin@techlogistics.com',
      role: 'ADMIN_EMPRESA',
      companyId: company.id,
    },
  });

  console.log(`✅ Usuario creado: ${user.email}`);

  // 3. Crear un Producto de Ejemplo
  const product = await prisma.product.upsert({
    where: {
      companyId_skuCode: {
        companyId: company.id,
        skuCode: 'LAP-GAMER-001',
      },
    },
    update: {},
    create: {
      skuCode: 'LAP-GAMER-001',
      description: 'Laptop Gamer RTX 4060 16GB RAM',
      companyId: company.id,
    },
  });

  console.log(`✅ Producto creado: ${product.skuCode}`);
}

main()
  .catch((e) => {
    console.error('❌ Error en el seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });