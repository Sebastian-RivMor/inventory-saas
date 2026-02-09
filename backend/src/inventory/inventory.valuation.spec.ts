
import { Test, TestingModule } from '@nestjs/testing';
import { InventoryService } from './inventory.service';
import { PrismaService } from '../prisma.service';
import { NotificationService } from '../notification/notification.service';
import { Prisma } from '@prisma/client';

describe('InventoryService Valuation', () => {
  let service: InventoryService;
  let prismaService: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InventoryService,
        {
          provide: PrismaService,
          useValue: {
            product: {
              findMany: jest.fn(),
            },
          },
        },
        {
            provide: NotificationService,
            useValue: {
                createNotification: jest.fn(),
            }
        }
      ],
    }).compile();

    service = module.get<InventoryService>(InventoryService);
    prismaService = module.get<PrismaService>(PrismaService);
  });

  it('should calculate valuation correctly based on batch quantity and unit price', async () => {
    // Mock Data
    const mockProducts = [
      {
        id: 'p1',
        skuCode: 'SKU-001',
        description: 'Test Product',
        minStockLevel: 10,
        maxStockLevel: 100,
        companyId: 'company-1',
        batches: [
          {
            quantity: new Prisma.Decimal(10),
            unitPrice: new Prisma.Decimal(5),
            totalPrice: new Prisma.Decimal(50), // Historical total price
          },
          {
            quantity: new Prisma.Decimal(5),
            unitPrice: new Prisma.Decimal(6),
            totalPrice: new Prisma.Decimal(30), // Historical total price
          },
        ],
      },
    ];

    (prismaService.product.findMany as jest.Mock).mockResolvedValue(mockProducts);

    const result = await service.getInventoryValuation('company-1');

    expect(result).toHaveLength(1);
    const reportItem = result[0];

    expect(reportItem.skuCode).toBe('SKU-001');
    expect(reportItem.totalQuantity).toBe(15); // 10 + 5
    // EXPECTED CALCULATION: (10 * 5) + (5 * 6) = 50 + 30 = 80
    expect(reportItem.totalValue).toBe(80); 
  });
});
