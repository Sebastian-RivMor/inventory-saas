
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const company = await prisma.company.findFirst({
        where: { name: { contains: 'Tech Logistics SAC', mode: 'insensitive' } },
        include: { users: true }
    });

    if (company) {
        console.log('COMPANY_ID:', company.id);
        console.log('USER_ID:', company.users[0]?.id);
        console.log('USER_EMAIL:', company.users[0]?.email);
    } else {
        console.log('Company not found');
    }
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
