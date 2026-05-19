
import { PrismaClient, BPType, OrderType, OrderStatus, MovementType, Product } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';

const prisma = new PrismaClient();

const COMPANY_ID = 'bdef63e7-6a0d-416a-8cdd-b149ffc5c7d2';
const USER_ID = 'eaa39d7f-9cbc-49e3-97f0-82ae9b9b06a8';

async function main() {
    console.log('Starting simulation for Tech Logistics SAC...');

    // 1. Create Business Partners (Suppliers)
    const suppliers = [
        { name: 'Global Tech Distribution', taxId: '20123456781', type: BPType.SUPPLIER },
        { name: 'Importaciones Rápidas S.A.', taxId: '20987654321', type: BPType.SUPPLIER },
    ];

    for (const s of suppliers) {
        await prisma.businessPartner.upsert({
            where: { companyId_taxId: { companyId: COMPANY_ID, taxId: s.taxId } },
            update: {},
            create: { ...s, companyId: COMPANY_ID }
        });
    }

    // 2. Create Business Partners (Customers)
    const customers = [
        { name: 'Corporación Alpha', taxId: '20445566778', type: BPType.CUSTOMER },
        { name: 'Sistemas Integrales SAC', taxId: '20556677889', type: BPType.CUSTOMER },
        { name: 'Cliente Minorista Juan', taxId: '10778899001', type: BPType.CUSTOMER },
    ];

    for (const c of customers) {
        await prisma.businessPartner.upsert({
            where: { companyId_taxId: { companyId: COMPANY_ID, taxId: c.taxId } },
            update: {},
            create: { ...c, companyId: COMPANY_ID }
        });
    }

    // 3. Create Products
    const products = [
        { skuCode: 'LAP-GAMER-PRO', description: 'Laptop Gaming Pro i9 RTX 4080', minStockLevel: 5 },
        { skuCode: 'MON-4K-27', description: 'Monitor 4K 27 Pulgadas UltraWide', minStockLevel: 10 },
        { skuCode: 'TECL-MEC-RGB', description: 'Teclado Mecánico RGB Switch Blue', minStockLevel: 15 },
        { skuCode: 'MOUS-LOGI-G502', description: 'Mouse Logitech G502 Hero', minStockLevel: 20 },
        { skuCode: 'HEAD-WIRE-71', description: 'Headset Wireless 7.1 Surround', minStockLevel: 10 },
    ];

    const dbProducts: Product[] = [];
    for (const p of products) {
        const product = await prisma.product.upsert({
            where: { companyId_skuCode: { companyId: COMPANY_ID, skuCode: p.skuCode } },
            update: {},
            create: { ...p, companyId: COMPANY_ID }
        });
        dbProducts.push(product);
    }

    // 4. Clear existing movements/batches/orders for this company (Optional, but user wants a "fresh" 1 month simulation)
    // console.log('Cleaning up existing data...');
    // await prisma.movement.deleteMany({ where: { companyId: COMPANY_ID } });
    // await prisma.orderItem.deleteMany({ where: { order: { companyId: COMPANY_ID } } });
    // await prisma.order.deleteMany({ where: { companyId: COMPANY_ID } });
    // await prisma.batch.deleteMany({ where: { companyId: COMPANY_ID } });

    const bpSuppliers = await prisma.businessPartner.findMany({ where: { companyId: COMPANY_ID, type: BPType.SUPPLIER } });
    const bpCustomers = await prisma.businessPartner.findMany({ where: { companyId: COMPANY_ID, type: BPType.CUSTOMER } });

    // 5. Simulate 1 month of data (from 30 days ago to today)
    const today = new Date();
    const startDate = new Date();
    startDate.setDate(today.getDate() - 30);

    console.log('Generating daily transactions...');

    for (let d = 0; d <= 30; d++) {
        const currentDate = new Date(startDate);
        currentDate.setDate(startDate.getDate() + d);
        currentDate.setHours(9, 0, 0, 0); // Start of day

        // Weekends have fewer sales, more inventory checks?
        const isWeekend = currentDate.getDay() === 0 || currentDate.getDay() === 6;

        // --- PURCHASE ORDERS (Randomly every 3-5 days) ---
        if (d % 5 === 0) {
            const supplier = bpSuppliers[Math.floor(Math.random() * bpSuppliers.length)];
            const orderNumber = `PO-${currentDate.getFullYear()}${(currentDate.getMonth() + 1).toString().padStart(2, '0')}${currentDate.getDate().toString().padStart(2, '0')}-${Math.floor(Math.random() * 1000)}`;

            const order = await prisma.order.create({
                data: {
                    orderNumber,
                    type: OrderType.PURCHASE,
                    status: OrderStatus.COMPLETED,
                    date: currentDate,
                    companyId: COMPANY_ID,
                    userId: USER_ID,
                    businessPartnerId: supplier.id,
                    totalAmount: 0 // Will updated below
                }
            });

            let totalOrderAmount = 0;
            for (const product of dbProducts) {
                if (Math.random() > 0.5) {
                    const qty = 20 + Math.floor(Math.random() * 50);
                    const price = 50 + Math.floor(Math.random() * 500);
                    totalOrderAmount += qty * price;

                    await prisma.orderItem.create({
                        data: {
                            orderId: order.id,
                            productId: product.id,
                            quantity: qty,
                            price: price
                        }
                    });

                    // Create Batch for this purchase
                    const batch = await prisma.batch.create({
                        data: {
                            batchCode: `LOTE-${orderNumber.split('-')[2]}-${product.skuCode}`,
                            quantity: qty,
                            initialQuantity: qty,
                            entryDate: currentDate,
                            unitPrice: price,
                            totalPrice: qty * price,
                            location: 'Almacén Principal - Estante A' + Math.floor(Math.random() * 5),
                            productId: product.id,
                            companyId: COMPANY_ID,
                            createdAt: currentDate
                        }
                    });

                    // Record Movement
                    await prisma.movement.create({
                        data: {
                            type: MovementType.INGRESO,
                            quantity: qty,
                            userId: USER_ID,
                            batchId: batch.id,
                            productId: product.id,
                            companyId: COMPANY_ID,
                            unitPrice: price,
                            totalPrice: qty * price,
                            orderId: order.id,
                            businessPartnerId: supplier.id,
                            createdAt: currentDate
                        }
                    });
                }
            }
            await prisma.order.update({
                where: { id: order.id },
                data: { totalAmount: totalOrderAmount }
            });
        }

        // --- SALES (Daily, more on workdays) ---
        const salesCount = isWeekend ? 1 + Math.floor(Math.random() * 3) : 5 + Math.floor(Math.random() * 10);

        for (let s = 0; s < salesCount; s++) {
            const customer = bpCustomers[Math.floor(Math.random() * bpCustomers.length)];
            const saleTime = new Date(currentDate);
            saleTime.setHours(10 + Math.floor(Math.random() * 8), Math.floor(Math.random() * 60));

            // Select a random product that has stock
            const product = dbProducts[Math.floor(Math.random() * dbProducts.length)];
            const availableBatches = await prisma.batch.findMany({
                where: { productId: product.id, companyId: COMPANY_ID, quantity: { gt: 0 } },
                orderBy: { entryDate: 'asc' } // PEPS
            });

            if (availableBatches.length > 0) {
                const batch = availableBatches[0];
                const saleQty = 1 + Math.floor(Math.random() * 5);
                const finalQty = Math.min(saleQty, Number(batch.quantity));

                if (finalQty > 0) {
                    // Update Batch
                    await prisma.batch.update({
                        where: { id: batch.id },
                        data: { quantity: { decrement: finalQty } }
                    });

                    // Record Sale Movement
                    await prisma.movement.create({
                        data: {
                            type: MovementType.SALIDA,
                            quantity: finalQty,
                            userId: USER_ID,
                            batchId: batch.id,
                            productId: product.id,
                            companyId: COMPANY_ID,
                            unitPrice: batch.unitPrice,
                            totalPrice: new Decimal(finalQty).mul(new Decimal(batch.unitPrice as any)),
                            client: customer.name,
                            clientTaxId: customer.taxId,
                            businessPartnerId: customer.id,
                            createdAt: saleTime
                        }
                    });
                }
            }
        }
    }

    console.log('Simulation completed successfully!');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
