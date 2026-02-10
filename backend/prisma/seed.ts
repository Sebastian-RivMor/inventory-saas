import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt'; //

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

  // --- NUEVO: Generar password encriptado ---
  // Como desarrollador, tú defines esta clave inicial para el cliente
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash('admin123', salt); 

  // 2. Crear Usuario Admin (Pay per Seat: tú lo creas manualmente aquí)
  const user = await prisma.user.upsert({
    where: { email: 'admin@techlogistics.com' },
    update: {
      // Actualizamos password y name por si el registro ya existía sin ellos
      password: hashedPassword,
      name: 'Administrador Principal'
    },
    create: {
      email: 'admin@techlogistics.com',
      name: 'Administrador Principal', // Campo requerido ahora
      password: hashedPassword,        // Campo requerido ahora
      role: 'ADMIN_EMPRESA',           // Rol con poder de gestión de equipo
      companyId: company.id,
    },
  });

  console.log(`✅ Usuario creado: ${user.email} (Clave: admin123)`);
  const commonPassword = await bcrypt.hash('password123', salt);

  // 1. JEFE DE ALMACÉN (Puede editar productos y stock)
  await prisma.user.upsert({
    where: { email: 'jefe@techlogistics.com' },
    update: {},
    create: {
      email: 'jefe@techlogistics.com',
      name: 'Carlos Jefe',
      password: commonPassword,
      role: 'JEFE_ALMACEN',
      companyId: company.id,
    },
  });

  // 2. OPERADOR (Solo registra entradas/salidas, no edita productos)
  await prisma.user.upsert({
    where: { email: 'operador@techlogistics.com' },
    update: {},
    create: {
      email: 'operador@techlogistics.com',
      name: 'Juan Operador',
      password: commonPassword,
      role: 'OPERADOR',
      companyId: company.id,
    },
  });

  // 3. AUDITOR (Solo lectura, no puede registrar nada)
  await prisma.user.upsert({
    where: { email: 'auditor@techlogistics.com' },
    update: {},
    create: {
      email: 'auditor@techlogistics.com',
      name: 'Ana Auditora',
      password: commonPassword,
      role: 'AUDITOR',
      companyId: company.id,
    },
  });

  console.log('✅ Usuarios de prueba creados (Clave: password123)');

  // 3. Crear un Producto de Ejemplo con niveles de stock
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
      minStockLevel: 5,  // Para probar las alertas de stock
      maxStockLevel: 20  //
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