import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"

export async function POST(req: NextRequest) {
  const session = await auth()

  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const body = await req.json()
    const { category, priority, subject, description } = body

    const response = await fetch(`${process.env.API_URL || "http://localhost:3001"}/api/tickets`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        employeeId: session.user.id,
        category,
        priority,
        subject,
        description,
      }),
    })

    if (!response.ok) {
      throw new Error("Failed to create ticket")
    }

    const data = await response.json()
    return NextResponse.json(data)
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to create support ticket" },
      { status: 500 }
    )
  }
}

export async function GET(req: NextRequest) {
  const session = await auth()

  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const role = (session.user as any)?.role
    const url = role === "hr_admin" 
      ? `${process.env.API_URL || "http://localhost:3001"}/api/tickets`
      : `${process.env.API_URL || "http://localhost:3001"}/api/tickets?employeeId=${session.user.id}`

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${session.user.email}`,
      },
    })

    const data = await response.json()
    return NextResponse.json(data)
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch tickets" },
      { status: 500 }
    )
  }
}