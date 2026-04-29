import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"

export async function GET(req: NextRequest) {
  const session = await auth()

  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const searchParams = req.nextUrl.searchParams
    const query = searchParams.get("q") || ""

    const response = await fetch(
      `${process.env.API_URL || "http://localhost:3001"}/api/chat/history?employeeId=${session.user.id}&q=${encodeURIComponent(query)}`,
      {
        headers: {
          Authorization: `Bearer ${session.user.email}`,
        },
      }
    )

    const data = await response.json()
    return NextResponse.json(data)
  } catch (error) {
    return NextResponse.json([])
  }
}