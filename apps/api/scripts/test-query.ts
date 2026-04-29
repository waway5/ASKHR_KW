import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

async function main() {
  const employees = await prisma.employee.findMany()
  const policies = await prisma.hRPolicy.findMany()

  console.log("=== Employees ===")
  employees.forEach((e) => {
    console.log(`- ${e.name} (${e.role}) - ${e.email}`)
  })

  console.log("\n=== HR Policies ===")
  policies.forEach((p) => {
    console.log(`- ${p.title} (${p.category})`)
  })
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())