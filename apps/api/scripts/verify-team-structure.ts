import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const teamEmails = [
    "john.doe@company.com",
    "bob.wilson@company.com",
    "sarah.lee@company.com",
    "michael.tan@company.com",
    "andi.pratama@company.com",
  ];

  const team = await prisma.employee.findMany({
    where: {
      email: {
        in: teamEmails,
      },
    },
    select: {
      email: true,
      department: true,
      managerId: true,
    },
    orderBy: {
      email: "asc",
    },
  });

  console.log(JSON.stringify(team, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
