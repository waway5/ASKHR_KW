import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";

export async function POST(req: NextRequest) {
  const session = await auth();

  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { type, startDate, endDate, reason } = body;

    const response = await fetch(
      `${process.env.API_URL || "http://localhost:3001"}/api/leave-requests`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          employeeId: session.user.id,
          type,
          startDate,
          endDate,
          reason,
        }),
      },
    );

    if (!response.ok) {
      throw new Error("Failed to create leave request");
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to submit leave request" },
      { status: 500 },
    );
  }
}

export async function GET(req: NextRequest) {
  const session = await auth();

  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const role = (session.user as any)?.role || "employee";
    const url =
      role === "hr_admin" || role === "admin"
        ? `${process.env.API_URL || "http://localhost:3001"}/api/leave-requests`
        : `${process.env.API_URL || "http://localhost:3001"}/api/leave-requests?employeeId=${session.user.id}&includeBalance=true`;

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${session.user.email}`,
      },
    });

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch leave requests" },
      { status: 500 },
    );
  }
}
