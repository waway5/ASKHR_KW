import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const rows = await prisma.hRPolicy.findMany({
    orderBy: { effectiveDate: "desc" },
  });

  console.log(
    JSON.stringify(
      {
        count: rows.length,
        titles: rows.map((row) => row.title),
      },
      null,
      2,
    ),
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
