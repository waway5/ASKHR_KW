import { NextRequest, NextResponse } from "next/server"

const defaultSuggestions = [
  "Berapa sisa cuti (PTO) saya?",
  "Bagaimana cara mengajukan kerja remote?",
  "Tampilkan kebijakan cuti sakit",
  "Siapa HRBP saya?",
]

export async function POST(req: NextRequest) {
  try {
    const { context } = await req.json()

    const response = await fetch(
      `${process.env.API_URL || "http://localhost:3001"}/api/chat/classify`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: context }),
      }
    )

    if (response.ok) {
      const intent = await response.json()
      
      if (intent.intent === "policy_question") {
        return NextResponse.json({
          suggestions: [
            "Apa kebijakan kerja remote di perusahaan?",
            "Jelaskan perhitungan akrual cuti (PTO)",
            "Bagaimana aturan cuti sakit berlaku?",
          ],
        })
      }

      if (intent.intent === "leave_request") {
        return NextResponse.json({
          suggestions: [
            "Berapa hari cuti (PTO) saya saat ini?",
            "Apa yang terjadi jika cuti saya melebihi kuota?",
            "Apakah sisa cuti yang tidak terpakai bisa dibawa ke tahun berikutnya?",
          ],
        })
      }

      if (intent.intent === "payroll_inquiry") {
        return NextResponse.json({
          suggestions: [
            "Bagaimana cara mengakses slip gaji saya?",
            "Kapan tanggal gajian?",
            "Bagaimana cara memperbarui data potongan pajak saya?",
          ],
        })
      }
    }

    return NextResponse.json({ suggestions: defaultSuggestions })
  } catch (error) {
    return NextResponse.json({ suggestions: defaultSuggestions })
  }
}
