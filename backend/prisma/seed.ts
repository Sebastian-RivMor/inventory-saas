
import { PrismaClient, MovementType, ValuationMethod } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando sembrado de datos V2 (Seeding)...');

  // --- LIMPIEZA PREVIA (Opcional: para reiniciar escenarios de prueba) ---
  // Borramos movimientos y lotes de las empresas de prueba para regenerar el historial limpio
  const taxIds = ['20100200300', '20600111222', '20555888999'];
  const companies = await prisma.company.findMany({ where: { taxId: { in: taxIds } } });
  const companyIds = companies.map(c => c.id);

  if (companyIds.length > 0) {
    console.log('🧹 Limpiando datos antiguos de empresas de prueba...');
    await prisma.movement.deleteMany({ where: { companyId: { in: companyIds } } });
    await prisma.batch.deleteMany({ where: { companyId: { in: companyIds } } });
    await prisma.orderItem.deleteMany({ where: { order: { companyId: { in: companyIds } } } }); // Limpiar items de ordenes
    await prisma.order.deleteMany({ where: { companyId: { in: companyIds } } }); // Limpiar ordenes
    // No borramos productos ni partners para upsertarlos, pero sí el stock fisico.
  }

  // Clave común
  const salt = await bcrypt.genSalt(10);
  const passwordAdmin = await bcrypt.hash('admin123', salt);

  // ====================================================================================
  // 1. TECH LOGISTICS (PEPS / FIFO) - Escenario: Inflación (Precios suben)
  // ====================================================================================
  console.log('\n📱 Configurando TECH LOGISTICS (PEPS)...');

  const techCo = await prisma.company.upsert({
    where: { taxId: '20100200300' },
    update: { valuationMethod: 'PEPS' },
    create: {
      name: 'Tech Logistics SAC', taxId: '20100200300', valuationMethod: 'PEPS'
    }
  });

  // Usuario Admin
  const techUser = await prisma.user.upsert({
    where: { email: 'admin@techlogistics.com' },
    update: {}, // Mantener contraseña si existe
    create: {
      email: 'admin@techlogistics.com', name: 'Admin Tech', password: passwordAdmin, role: 'ADMIN_EMPRESA', companyId: techCo.id
    }
  });

  // Partners
  const supplierTech = await prisma.businessPartner.upsert({
    where: { companyId_taxId: { companyId: techCo.id, taxId: '20000000001' } },
    update: {}, create: { name: 'Samsung Electronics', taxId: '20000000001', type: 'SUPPLIER', companyId: techCo.id }
  });
  const clientTech = await prisma.businessPartner.upsert({
    where: { companyId_taxId: { companyId: techCo.id, taxId: '10000000001' } },
    update: {}, create: { name: 'Cyber Plaza Store', taxId: '10000000001', type: 'CUSTOMER', companyId: techCo.id }
  });

  // Producto: Laptop Gamer
  const laptop = await prisma.product.upsert({
    where: { companyId_skuCode: { companyId: techCo.id, skuCode: 'LAP-001' } },
    update: {}, create: { skuCode: 'LAP-001', description: 'Laptop Gamer RTX 4060', companyId: techCo.id, minStockLevel: 5 }
  });

  // HISTORIAL DE MOVIMIENTOS (Simulación)
  console.log('   -> Generando historial de movimientos PEPS...');

  // 1. Compra Enero (Barato) - batch1
  const batch1 = await prisma.batch.create({
    data: {
      batchCode: 'LOTE-ENE', productId: laptop.id, companyId: techCo.id,
      initialQuantity: 10, quantity: 10, unitPrice: 1000, totalPrice: 10000,
      entryDate: new Date('2024-01-01T10:00:00Z'), location: 'A-01'
    }
  });
  await prisma.movement.create({
    data: {
      type: 'INGRESO', quantity: 10, unitPrice: 1000, totalPrice: 10000,
      productId: laptop.id, batchId: batch1.id, companyId: techCo.id, userId: techUser.id,
      createdAt: new Date('2024-01-01T10:00:00Z'), businessPartnerId: supplierTech.id
    }
  });

  // 2. Compra Febrero (Caro) - batch2
  const batch2 = await prisma.batch.create({
    data: {
      batchCode: 'LOTE-FEB', productId: laptop.id, companyId: techCo.id,
      initialQuantity: 10, quantity: 10, unitPrice: 1200, totalPrice: 12000,
      entryDate: new Date('2024-02-01T10:00:00Z'), location: 'A-01'
    }
  });
  await prisma.movement.create({
    data: {
      type: 'INGRESO', quantity: 10, unitPrice: 1200, totalPrice: 12000,
      productId: laptop.id, batchId: batch2.id, companyId: techCo.id, userId: techUser.id,
      createdAt: new Date('2024-02-01T10:00:00Z'), businessPartnerId: supplierTech.id
    }
  });

  // 3. Venta Marzo (Salida de 5 unidades)
  // PEPS: Debería salir del LOTE-ENE (Precio 1000)
  await prisma.movement.create({
    data: {
      type: 'SALIDA', quantity: 5, unitPrice: 1000, totalPrice: 5000, // Costo de LOTE-ENE
      productId: laptop.id, batchId: batch1.id, companyId: techCo.id, userId: techUser.id,
      createdAt: new Date('2024-03-01T10:00:00Z'), businessPartnerId: clientTech.id, client: clientTech.name
    }
  });
  // Actualizar stock del lote
  await prisma.batch.update({ where: { id: batch1.id }, data: { quantity: 5 } });


  // ====================================================================================
  // 2. MODA EXPRESS (UEPS / LIFO) - Escenario: Moda rápida (Último en llegar sale primero)
  // ====================================================================================
  console.log('\n👗 Configurando MODA EXPRESS (UEPS)...');

  const modaCo = await prisma.company.upsert({
    where: { taxId: '20600111222' },
    update: { valuationMethod: 'UEPS' },
    create: { name: 'Moda Express SRL', taxId: '20600111222', valuationMethod: 'UEPS' }
  });

  const modaUser = await prisma.user.upsert({
    where: { email: 'admin@modaexpress.com' },
    update: {}, create: { email: 'admin@modaexpress.com', name: 'Admin Moda', password: passwordAdmin, role: 'ADMIN_EMPRESA', companyId: modaCo.id }
  });

  const jeans = await prisma.product.upsert({
    where: { companyId_skuCode: { companyId: modaCo.id, skuCode: 'JNS-001' } },
    update: {}, create: { skuCode: 'JNS-001', description: 'Jeans Slim Fit', companyId: modaCo.id }
  });

  // Compra 1 (Enero) - Precio 50
  const mBatch1 = await prisma.batch.create({
    data: {
      batchCode: 'J-ENE', productId: jeans.id, companyId: modaCo.id,
      initialQuantity: 100, quantity: 100, unitPrice: 50, totalPrice: 5000,
      entryDate: new Date('2024-01-15T10:00:00Z'), location: 'RACK-1'
    }
  });
  await prisma.movement.create({
    data: { productId: jeans.id, batchId: mBatch1.id, companyId: modaCo.id, userId: modaUser.id, type: 'INGRESO', quantity: 100, unitPrice: 50, totalPrice: 5000, createdAt: new Date('2024-01-15T10:00:00Z') }
  });

  // Compra 2 (Febrero) - Precio 60
  const mBatch2 = await prisma.batch.create({
    data: {
      batchCode: 'J-FEB', productId: jeans.id, companyId: modaCo.id,
      initialQuantity: 50, quantity: 50, unitPrice: 60, totalPrice: 3000,
      entryDate: new Date('2024-02-15T10:00:00Z'), location: 'RACK-1'
    }
  });
  await prisma.movement.create({
    data: { productId: jeans.id, batchId: mBatch2.id, companyId: modaCo.id, userId: modaUser.id, type: 'INGRESO', quantity: 50, unitPrice: 60, totalPrice: 3000, createdAt: new Date('2024-02-15T10:00:00Z') }
  });

  // Venta (Marzo) - Salen 10 Jeans
  // UEPS: Salen del Lote de FEBRERO (Precio 60)
  await prisma.movement.create({
    data: { productId: jeans.id, batchId: mBatch2.id, companyId: modaCo.id, userId: modaUser.id, type: 'SALIDA', quantity: 10, unitPrice: 60, totalPrice: 600, createdAt: new Date('2024-03-01T10:00:00Z'), client: 'Tienda Miraflores' }
  });
  await prisma.batch.update({ where: { id: mBatch2.id }, data: { quantity: 40 } });


  // ====================================================================================
  // 3. INDUSTRIAS DEL NORTE (PROMEDIO) - Escenario: Costo Promedio
  // ====================================================================================
  console.log('\n🏭 Configurando INDUSTRIAS (PROMEDIO)...');

  const indCo = await prisma.company.upsert({
    where: { taxId: '20555888999' },
    update: { valuationMethod: 'PROMEDIO' },
    create: { name: 'Industrias del Norte', taxId: '20555888999', valuationMethod: 'PROMEDIO' }
  });

  const indUser = await prisma.user.upsert({
    where: { email: 'admin@industrias.com' },
    update: {}, create: { email: 'admin@industrias.com', name: 'Admin Ind', password: passwordAdmin, role: 'ADMIN_EMPRESA', companyId: indCo.id }
  });

  const cemento = await prisma.product.upsert({
    where: { companyId_skuCode: { companyId: indCo.id, skuCode: 'CEM-425' } },
    update: {}, create: { skuCode: 'CEM-425', description: 'Cemento Portland Tipo I', companyId: indCo.id }
  });

  // Compra 1: 100 bolsas a $10 = $1000
  const iBatch1 = await prisma.batch.create({
    data: { batchCode: 'L1', productId: cemento.id, companyId: indCo.id, initialQuantity: 100, quantity: 100, unitPrice: 10, totalPrice: 1000, entryDate: new Date('2024-01-01T08:00:00Z'), location: 'PATIO' }
  });
  await prisma.movement.create({
    data: { productId: cemento.id, batchId: iBatch1.id, companyId: indCo.id, userId: indUser.id, type: 'INGRESO', quantity: 100, unitPrice: 10, totalPrice: 1000, createdAt: new Date('2024-01-01T08:00:00Z') }
  });

  // Compra 2: 100 bolsas a $20 = $2000
  // Stock Total: 200. Valor Total: $3000. Promedio: $15.
  const iBatch2 = await prisma.batch.create({
    data: { batchCode: 'L2', productId: cemento.id, companyId: indCo.id, initialQuantity: 100, quantity: 100, unitPrice: 20, totalPrice: 2000, entryDate: new Date('2024-02-01T08:00:00Z'), location: 'PATIO' }
  });
  await prisma.movement.create({
    data: { productId: cemento.id, batchId: iBatch2.id, companyId: indCo.id, userId: indUser.id, type: 'INGRESO', quantity: 100, unitPrice: 20, totalPrice: 2000, createdAt: new Date('2024-02-01T08:00:00Z') }
  });

  // Venta: 50 bolsas
  // PROMEDIO: Deberían salir a $15. 
  // Nota: En la vida real el backend calcula esto. Aquí lo "hardcodeamos" para simular que ya pasó.
  // El sistema tomará del batch más antiguo (FIFO lógico) pero con el precio PROMEDIO.
  await prisma.movement.create({
    data: {
      productId: cemento.id, batchId: iBatch1.id, companyId: indCo.id, userId: indUser.id,
      type: 'SALIDA', quantity: 50,
      unitPrice: 15, // <--- PRECIO PROMEDIO ($3000 / 200)
      totalPrice: 750,
      createdAt: new Date('2024-03-01T08:00:00Z'), client: 'Constructora XYZ'
    }
  });
  await prisma.batch.update({ where: { id: iBatch1.id }, data: { quantity: 50 } });

  console.log('\n✅ Sembrado completado exitosamente.');
  console.log('Credenciales:');
  console.log(' - admin@techlogistics.com (PEPS)');
  console.log(' - admin@modaexpress.com (UEPS)');
  console.log(' - admin@industrias.com (PROMEDIO)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });