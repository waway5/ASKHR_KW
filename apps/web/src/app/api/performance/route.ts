import { NextResponse } from "next/server";
import { auth } from "@/auth";

function isPrivileged(role?: string) {
  return role === "hr_admin" || role === "admin";
}

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const role = (session.user as any)?.role || "employee";
    const params = new URLSearchParams({
      viewerRole: role,
      viewerId: session.user.id,
    });

    const response = await fetch(
      `${process.env.API_URL || "http://localhost:3001"}/api/performance?${params.toString()}`,
      {
        headers: {
          Authorization: `Bearer ${session.user.email}`,
        },
        cache: "no-store",
      },
    );

    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch performance data" },
      { status: 500 },
    );
  }
}
