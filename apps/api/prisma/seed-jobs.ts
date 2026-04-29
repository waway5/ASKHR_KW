import { PrismaClient } from "@prisma/client";
import { config } from "dotenv";
config();

const prisma = new PrismaClient();

const jobs = [
  {
    title: "Teller",
    code: "TL",
    description:
      "Melayani transaksi tunai dan non-tunai nasabah secara langsung di kantor cabang. Tugasnya meliputi menerima setoran dan penarikan uang, melakukan transfer atau pemindahbukuan, membayarkan tagihan, mencairkan cek, serta memastikan saldo kas harian sesuai. Teller juga berperan mengenalkan produk-produk bank sederhana kepada nasabah.",
    isActive: true,
  },
  {
    title: "Customer Service",
    code: "CS",
    description:
      "Bertanggung jawab memberikan informasi dan solusi atas pertanyaan atau keluhan nasabah. Tugas utamanya adalah membantu pembukaan dan penutupan rekening (tabungan, deposito, giro), melakukan perubahan data nasabah, serta mempromosikan produk-produk bank. CS juga menjadi ujung tombak dalam menjaga kepuasan nasabah.",
    isActive: true,
  },
  {
    title: "Relationship Manager",
    code: "RM",
    description:
      "Membangun dan menjaga hubungan baik dengan nasabah-nasabah prioritas, baik dari segmen korporat, komersial, maupun individu berpenghasilan tinggi. Tugas intinya adalah menawarkan produk investasi, kredit, atau pengelolaan kekayaan (wealth management), menganalisis kebutuhan nasabah, serta memastikan portofolio nasabah yang dikelola sehat dan menguntungkan bank.",
    isActive: true,
  },
  {
    title: "Marketing Officer",
    code: "MO",
    description:
      "Merancang dan menjalankan strategi pemasaran untuk produk-produk bank seperti kartu kredit, kredit pemilikan rumah (KPR), atau deposito. Tugasnya termasuk melakukan riset pasar, mencari calon nasabah baru (prospecting), dan mengevaluasi efektivitas kampanye pemasaran.",
    isActive: true,
  },
  {
    title: "Credit Analyst",
    code: "CA",
    description:
      "Melakukan analisis mendalam atas kelayakan pengajuan kredit dari nasabah. Tugasnya mencakup mengevaluasi laporan keuangan, menilai riwayat kredit nasabah, menganalisis agunan atau jaminan, serta memberikan rekomendasi mengenai besarnya plafon, jangka waktu, dan struktur kredit yang sesuai.",
    isActive: true,
  },
  {
    title: "Risk Management Officer",
    code: "RMO",
    description:
      "Mengelola berbagai jenis risiko yang dihadapi bank, seperti risiko kredit, risiko pasar, risiko likuiditas, dan risiko operasional. Tugasnya mencakup identifikasi risiko, pengukuran (stress testing, Value at Risk), pemantauan, dan penyusunan laporan profil risiko untuk manajemen dan otoritas regulator.",
    isActive: true,
  },
  {
    title: "Compliance Officer",
    code: "CO",
    description:
      "Memastikan seluruh kegiatan operasional bank telah sesuai dengan peraturan perundang-undangan yang berlaku, seperti aturan dari Otoritas Jasa Keuangan (OJK) dan Bank Indonesia (BI). Compliance Officer juga bertugas mencegah risiko kepatuhan, termasuk dalam pencegahan pencucian uang (Anti Money Laundering / AML) dan pendanaan terorisme.",
    isActive: true,
  },
];

async function main() {
  console.log("Seeding job positions...");

  for (const job of jobs) {
    const existing = await prisma.jobPosition.findUnique({
      where: { code: job.code },
    });

    if (!existing) {
      await prisma.jobPosition.create({
        data: job,
      });
      console.log(`Created job: ${job.title} (${job.code})`);
    } else {
      console.log(`Job already exists: ${job.title} (${job.code})`);
    }
  }

  console.log("Seeding completed!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
