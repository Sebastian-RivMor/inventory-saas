
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function repair() {
    console.log('🔍 Iniciando reparación de totales en Movimientos y Lotes...');

    // 1. Buscar movimientos con precio 0 que tengan una orden asociada
    const movementsToFix = await prisma.movement.findMany({
        where: {
            totalPrice: 0,
            orderId: { not: null },
            type: 'INGRESO'
        },
        include: {
            order: {
                include: { items: true }
            }
        }
    });

    console.log(`\n📦 Encontrados ${movementsToFix.length} movimientos para reparar.`);

    for (const movement of movementsToFix) {
        const orderItem = movement.order?.items.find(item => item.productId === movement.productId);

        if (orderItem) {
            const price = Number(orderItem.price);
            const newTotalPrice = price * Number(movement.quantity);

            console.log(`   - Reparando Movimiento ${movement.id}: Producto ${movement.productId}, Qty ${movement.quantity} -> Nuevo Total: ${newTotalPrice}`);

            // Actualizar Movimiento
            await prisma.movement.update({
                where: { id: movement.id },
                data: {
                    unitPrice: price,
                    totalPrice: newTotalPrice
                }
            });

            // Actualizar Lote asociado (si tiene)
            if (movement.batchId) {
                await prisma.batch.update({
                    where: { id: movement.batchId },
                    data: {
                        unitPrice: price,
                        totalPrice: newTotalPrice
                    }
                });
            }
        }
    }

    console.log('\n✅ Reparación finalizada.');
}

repair()
    .catch(e => console.error('❌ Error en reparación:', e))
    .finally(async () => await prisma.$disconnect());
