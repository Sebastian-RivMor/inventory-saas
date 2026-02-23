
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const COMPANY_ID = 'bdef63e7-6a0d-416a-8cdd-b149ffc5c7d2';
const USER_ID = 'eaa39d7f-9cbc-49e3-97f0-82ae9b9b06a8';

async function main() {
    console.log('Starting simulation for Tech Logistics SAC (JS version)...');

    // 1. Create Business Partners (Suppliers)
    const suppliers = [
        { name: 'Global Tech Distribution', taxId: '20123456781', type: 'SUPPLIER' },
        { name: 'Importaciones Rápidas S.A.', taxId: '20987654321', type: 'SUPPLIER' },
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
        { name: 'Corporación Alpha', taxId: '20445566778', type: 'CUSTOMER' },
        { name: 'Sistemas Integrales SAC', taxId: '20556677889', type: 'CUSTOMER' },
        { name: 'Cliente Minorista Juan', taxId: '10778899001', type: 'CUSTOMER' },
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

    const dbProducts = [];
    for (const p of products) {
        const product = await prisma.product.upsert({
            where: { companyId_skuCode: { companyId: COMPANY_ID, skuCode: p.skuCode } },
            update: {},
            create: { ...p, companyId: COMPANY_ID }
        });
        dbProducts.push(product);
    }

    const bpSuppliers = await prisma.businessPartner.findMany({ where: { companyId: COMPANY_ID, type: 'SUPPLIER' } });
    const bpCustomers = await prisma.businessPartner.findMany({ where: { companyId: COMPANY_ID, type: 'CUSTOMER' } });

    // Simulate 1 month of data (from 30 days ago to today)
    const today = new Date();
    const startDate = new Date();
    startDate.setDate(today.getDate() - 30);

    console.log('Generating daily transactions...');

    for (let d = 0; d <= 30; d++) {
        const currentDate = new Date(startDate);
        currentDate.setDate(startDate.getDate() + d);
        currentDate.setHours(9, 0, 0, 0);

        const isWeekend = currentDate.getDay() === 0 || currentDate.getDay() === 6;

        // --- PURCHASE ORDERS ---
        if (d % 5 === 0) {
            const supplier = bpSuppliers[Math.floor(Math.random() * bpSuppliers.length)];
            const orderNumber = `PO-2026-${(currentDate.getMonth() + 1)}-${currentDate.getDate()}-${Math.floor(Math.random() * 1000)}`;

            const order = await prisma.order.create({
                data: {
                    orderNumber,
                    type: 'PURCHASE',
                    status: 'COMPLETED',
                    date: currentDate,
                    companyId: COMPANY_ID,
                    userId: USER_ID,
                    businessPartnerId: supplier.id,
                    totalAmount: 0
                }
            });

            let totalOrderAmount = 0;
            for (const product of dbProducts) {
                if (Math.random() > 0.4) {
                    const qty = 30 + Math.floor(Math.random() * 50);
                    const price = 400 + Math.floor(Math.random() * 800);
                    totalOrderAmount += (qty * price);

                    await prisma.orderItem.create({
                        data: {
                            orderId: order.id,
                            productId: product.id,
                            quantity: qty,
                            price: price
                        }
                    });

                    const batch = await prisma.batch.create({
                        data: {
                            batchCode: `LOTE-${currentDate.getTime()}-${product.skuCode.substring(0, 3)}`,
                            quantity: qty,
                            initialQuantity: qty,
                            entryDate: currentDate,
                            unitPrice: price,
                            totalPrice: (qty * price),
                            location: 'Almacén Principal - Rack ' + String.fromCharCode(65 + Math.floor(Math.random() * 4)),
                            productId: product.id,
                            companyId: COMPANY_ID,
                            createdAt: currentDate
                        }
                    });

                    await prisma.movement.create({
                        data: {
                            type: 'INGRESO',
                            quantity: qty,
                            userId: USER_ID,
                            batchId: batch.id,
                            productId: product.id,
                            companyId: COMPANY_ID,
                            unitPrice: price,
                            totalPrice: (qty * price),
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

        // --- SALES ---
        const salesCount = isWeekend ? 2 : 8 + Math.floor(Math.random() * 12);

        for (let s = 0; s < salesCount; s++) {
            const customer = bpCustomers[Math.floor(Math.random() * bpCustomers.length)];
            const saleTime = new Date(currentDate);
            saleTime.setHours(10 + Math.floor(Math.random() * 8), Math.floor(Math.random() * 60));

            const product = dbProducts[Math.floor(Math.random() * dbProducts.length)];
            const availableBatches = await prisma.batch.findMany({
                where: { productId: product.id, companyId: COMPANY_ID, quantity: { gt: 0 } },
                orderBy: { entryDate: 'asc' }
            });

            if (availableBatches.length > 0) {
                const batch = availableBatches[0];
                const saleQty = 1 + Math.floor(Math.random() * 4);
                const finalQty = Math.min(saleQty, Number(batch.quantity));

                if (finalQty > 0) {
                    await prisma.batch.update({
                        where: { id: batch.id },
                        data: { quantity: { decrement: finalQty } }
                    });

                    await prisma.movement.create({
                        data: {
                            type: 'SALIDA',
                            quantity: finalQty,
                            userId: USER_ID,
                            batchId: batch.id,
                            productId: product.id,
                            companyId: COMPANY_ID,
                            unitPrice: Number(batch.unitPrice),
                            totalPrice: finalQty * Number(batch.unitPrice),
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

    console.log('JS Simulation completed successfully!');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
