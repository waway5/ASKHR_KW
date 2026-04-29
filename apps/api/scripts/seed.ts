import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { config } from "dotenv";

config();

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  const hashedPassword = await bcrypt.hash("password123", 10);

  const employees = [
    {
      email: "john.doe@company.com",
      name: "John Doe",
      department: "Engineering",
      role: "employee",
      password: hashedPassword,
    },
    {
      email: "jane.smith@company.com",
      name: "Jane Smith",
      department: "Human Resources",
      role: "hr_admin",
      password: hashedPassword,
    },
    {
      email: "bob.wilson@company.com",
      name: "Bob Wilson",
      department: "Engineering",
      role: "employee",
      password: hashedPassword,
    },
    {
      email: "sarah.lee@company.com",
      name: "Sarah Lee",
      department: "Engineering",
      role: "employee",
      password: hashedPassword,
    },
    {
      email: "michael.tan@company.com",
      name: "Michael Tan",
      department: "Engineering",
      role: "employee",
      password: hashedPassword,
    },
    {
      email: "andi.pratama@company.com",
      name: "Andi Pratama",
      department: "Engineering",
      role: "employee",
      password: hashedPassword,
    },
    {
      email: "admin.one@company.com",
      name: "Admin One",
      department: "Engineering",
      role: "manager",
      password: hashedPassword,
    },
    {
      email: "admin.two@company.com",
      name: "Admin Two",
      department: "Operations",
      role: "admin",
      password: hashedPassword,
    },
  ];

  for (const emp of employees) {
    await prisma.employee.upsert({
      where: { email: emp.email },
      update: {
        name: emp.name,
        department: emp.department,
        role: emp.role,
        password: emp.password,
      },
      create: emp,
    });
  }

  console.log("Created/updated employees");

  const manager = await prisma.employee.findUnique({
    where: { email: "admin.one@company.com" },
  });
  const john = await prisma.employee.findUnique({
    where: { email: "john.doe@company.com" },
  });
  const bob = await prisma.employee.findUnique({
    where: { email: "bob.wilson@company.com" },
  });
  const sarah = await prisma.employee.findUnique({
    where: { email: "sarah.lee@company.com" },
  });
  const michael = await prisma.employee.findUnique({
    where: { email: "michael.tan@company.com" },
  });
  const andi = await prisma.employee.findUnique({
    where: { email: "andi.pratama@company.com" },
  });

  if (manager && john && bob && sarah && michael && andi) {
    for (const report of [john, bob, sarah, michael, andi]) {
      await prisma.employee.update({
        where: { id: report.id },
        data: { managerId: manager.id },
      });
    }

    await prisma.performance.upsert({
      where: { employeeId: john.id },
      update: {
        kpiScore: 92,
        tasksCompleted: 18,
        tasksTarget: 20,
        attendanceRate: 100,
        performanceLabel: "Top Performer",
      },
      create: {
        employeeId: john.id,
        kpiScore: 92,
        tasksCompleted: 18,
        tasksTarget: 20,
        attendanceRate: 100,
        performanceLabel: "Top Performer",
      },
    });

    await prisma.performance.upsert({
      where: { employeeId: bob.id },
      update: {
        kpiScore: 65,
        tasksCompleted: 10,
        tasksTarget: 20,
        attendanceRate: 85,
        performanceLabel: "Needs Attention",
      },
      create: {
        employeeId: bob.id,
        kpiScore: 65,
        tasksCompleted: 10,
        tasksTarget: 20,
        attendanceRate: 85,
        performanceLabel: "Needs Attention",
      },
    });

    await prisma.performance.upsert({
      where: { employeeId: sarah.id },
      update: {
        kpiScore: 80,
        tasksCompleted: 16,
        tasksTarget: 20,
        attendanceRate: 95,
        performanceLabel: "Solid Performer",
      },
      create: {
        employeeId: sarah.id,
        kpiScore: 80,
        tasksCompleted: 16,
        tasksTarget: 20,
        attendanceRate: 95,
        performanceLabel: "Solid Performer",
      },
    });

    await prisma.performance.upsert({
      where: { employeeId: michael.id },
      update: {
        kpiScore: 78,
        tasksCompleted: 15,
        tasksTarget: 20,
        attendanceRate: 93,
        performanceLabel: "Consistent Performer",
      },
      create: {
        employeeId: michael.id,
        kpiScore: 78,
        tasksCompleted: 15,
        tasksTarget: 20,
        attendanceRate: 93,
        performanceLabel: "Consistent Performer",
      },
    });

    await prisma.performance.upsert({
      where: { employeeId: andi.id },
      update: {
        kpiScore: 85,
        tasksCompleted: 17,
        tasksTarget: 20,
        attendanceRate: 97,
        performanceLabel: "Rising Talent",
      },
      create: {
        employeeId: andi.id,
        kpiScore: 85,
        tasksCompleted: 17,
        tasksTarget: 20,
        attendanceRate: 97,
        performanceLabel: "Rising Talent",
      },
    });
  }

  console.log("Configured manager direct reports and performance demo data");

  const policies = [
    {
      title: "Kebijakan Cuti Tahunan (PTO)",
      category: "Cuti",
      content:
        "Karyawan tetap berhak atas 15 hari cuti berbayar per tahun. Sisa PTO dapat dibawa ke tahun berikutnya dengan batas maksimal 5 hari. Pengajuan cuti terencana wajib diajukan minimal 2 minggu sebelum tanggal cuti.",
      effectiveDate: new Date("2024-01-01"),
    },
    {
      title: "Kebijakan Kerja Jarak Jauh",
      category: "Pengaturan Kerja",
      content:
        "Karyawan dapat bekerja jarak jauh hingga 2 hari per minggu dengan persetujuan manajer. Jam kerja inti adalah pukul 10.00 hingga 16.00 sesuai zona waktu lokal. Pengaturan kerja jarak jauh harus ditinjau setiap kuartal.",
      effectiveDate: new Date("2024-01-01"),
    },
    {
      title: "Kebijakan Cuti Sakit",
      category: "Cuti",
      content:
        "Karyawan mendapatkan 10 hari cuti sakit per tahun. Surat keterangan dokter wajib disertakan untuk ketidakhadiran lebih dari 3 hari berturut-turut. Cuti sakit tidak dapat diakumulasikan ke tahun berikutnya dan tidak dapat diuangkan saat pemutusan hubungan kerja.",
      effectiveDate: new Date("2024-01-01"),
    },
    {
      title: "Kebijakan Reimbursement Kerja Jarak Jauh",
      category: "Benefit",
      content:
        "Karyawan yang bekerja jarak jauh berhak atas reimbursement internet bulanan sebesar $50. Pembelian perlengkapan kerja dari rumah hingga $500 per tahun memerlukan persetujuan terlebih dahulu.",
      effectiveDate: new Date("2024-06-01"),
    },
    {
      title: "Kebijakan Penilaian Kinerja",
      category: "Kinerja",
      content:
        "Penilaian kinerja dilakukan dua kali setahun pada bulan Juni dan Desember. Penilaian mandiri harus dikumpulkan 1 minggu sebelum sesi review. Skala penilaian: Melampaui Ekspektasi, Memenuhi Ekspektasi, Perlu Peningkatan, dan Belum Memenuhi Ekspektasi.",
      effectiveDate: new Date("2024-01-01"),
    },
  ];

  await prisma.hRPolicy.deleteMany();
  await prisma.hRPolicy.createMany({
    data: policies,
  });

  console.log("Replaced HR policies with Indonesian seed data");
  console.log("Seeding complete!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
