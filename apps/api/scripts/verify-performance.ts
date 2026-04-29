import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const manager = await prisma.employee.findUnique({
    where: { email: "admin.one@company.com" },
  });

  if (!manager) {
    console.log("manager not found");
    return;
  }

  const team = await prisma.performance.findMany({
    where: {
      employee: {
        managerId: manager.id,
      },
    },
    include: {
      employee: {
        select: {
          email: true,
          name: true,
        },
      },
    },
    orderBy: {
      kpiScore: "desc",
    },
  });

  console.log(
    JSON.stringify(
      {
        count: team.length,
        team: team.map((item) => ({
          email: item.employee.email,
          name: item.employee.name,
          kpiScore: item.kpiScore,
          tasksCompleted: item.tasksCompleted,
          tasksTarget: item.tasksTarget,
          attendanceRate: item.attendanceRate,
          performanceLabel: item.performanceLabel,
        })),
      },
      null,
      2,
    ),
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
