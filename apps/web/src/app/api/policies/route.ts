import { NextRequest, NextResponse } from "next/server";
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
    const response = await fetch(
      `${process.env.API_URL || "http://localhost:3001"}/api/hr-policies`,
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
      { error: "Failed to fetch policies" },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  const session = await auth();
  const role = (session?.user as any)?.role;
  if (!session?.user || !isPrivileged(role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const response = await fetch(
      `${process.env.API_URL || "http://localhost:3001"}/api/hr-policies`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.user.email}`,
        },
        body: JSON.stringify(body),
      },
    );

    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to create policy" },
      { status: 500 },
    );
  }
}

export async function PUT(req: NextRequest) {
  const session = await auth();
  const role = (session?.user as any)?.role;
  if (!session?.user || !isPrivileged(role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { id, ...payload } = body || {};
    if (!id) {
      return NextResponse.json(
        { error: "Policy id is required" },
        { status: 400 },
      );
    }

    const response = await fetch(
      `${process.env.API_URL || "http://localhost:3001"}/api/hr-policies/${id}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.user.email}`,
        },
        body: JSON.stringify(payload),
      },
    );

    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to update policy" },
      { status: 500 },
    );
  }
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  const role = (session?.user as any)?.role;
  if (!session?.user || !isPrivileged(role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { id } = body || {};
    if (!id) {
      return NextResponse.json(
        { error: "Policy id is required" },
        { status: 400 },
      );
    }

    const response = await fetch(
      `${process.env.API_URL || "http://localhost:3001"}/api/hr-policies/${id}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${session.user.email}`,
        },
      },
    );

    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to delete policy" },
      { status: 500 },
    );
  }
}
