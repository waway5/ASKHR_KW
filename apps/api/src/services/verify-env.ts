import { NextRequest, NextResponse } from "next/server"

export function verifyServerEnv() {
  const apiKey = process.env.OPENAI_API_KEY
  
  if (!apiKey || apiKey === "your-openai-api-key" || apiKey.startsWith("your-")) {
    console.warn("[SECURITY] WARNING: Using placeholder API key. Set OPENAI_API_KEY in production!")
  }

  if (!process.env.DATABASE_URL) {
    console.error("[SECURITY] DATABASE_URL not set!")
    throw new Error("DATABASE_URL is required")
  }

  if (!process.env.NEXTAUTH_SECRET || process.env.NEXTAUTH_SECRET.length < 32) {
    console.warn("[SECURITY] NEXTAUTH_SECRET should be at least 32 characters")
  }
}

if (process.env.NODE_ENV === "production") {
  verifyServerEnv()
}