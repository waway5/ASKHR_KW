function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  }
  return text.replace(/[&<>"']/g, (m) => map[m])
}

const PII_PATTERNS = [
  { pattern: /\b\d{3}-\d{2}-\d{4}\b/g, name: "SSN", replacement: "***-**-****" },
  { pattern: /\b\d{9}\b/g, name: "SSN (no dash)", replacement: "*********" },
  { pattern: /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g, name: "Credit Card", replacement: "**** **** **** ****" },
  { pattern: /\b[A-Z]{2}\d{6,12}\b/g, name: "Passport", replacement: "[PASSPORT REDACTED]" },
  { pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/g, name: "Email", replacement: "[EMAIL REDACTED]" },
  { pattern: /\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/g, name: "Phone", replacement: "[PHONE REDACTED]" },
]

const SENSITIVE_KEYWORDS = [
  "salary", "wage", "pay", "bonus", "compensation", "bank", "account", 
  "routing", "swift", " ibank", "credit", "debit", "ssn", "social security"
]

export function sanitizeInput(input: string): string {
  if (!input) return ""
  const escaped = escapeHtml(input)
  return escaped.slice(0, 10000)
}

export interface PIIResult {
  hasPII: boolean
  detected: string[]
  redacted: string
}

export function detectAndRedactPII(input: string): PIIResult {
  let result = input
  const detected: string[] = []

  for (const { pattern, name, replacement } of PII_PATTERNS) {
    if (pattern.test(input)) {
      detected.push(name)
      result = result.replace(pattern, replacement)
    }
  }

  return {
    hasPII: detected.length > 0,
    detected,
    redacted: result,
  }
}

export function containsSensitiveData(input: string): string | null {
  const lower = input.toLowerCase()
  
  for (const keyword of SENSITIVE_KEYWORDS) {
    if (lower.includes(keyword)) {
      return keyword
    }
  }
  return null
}

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  resetIn: number
}

const requestCounts = new Map<string, { count: number; resetAt: number }>()

export function checkRateLimit(userId: string, maxRequests = 10, windowMs = 60000): RateLimitResult {
  const now = Date.now()
  const key = userId
  const record = requestCounts.get(key)

  if (!record || now > record.resetAt) {
    requestCounts.set(key, { count: 1, resetAt: now + windowMs })
    return { allowed: true, remaining: maxRequests - 1, resetIn: windowMs }
  }

  if (record.count >= maxRequests) {
    return { allowed: false, remaining: 0, resetIn: record.resetAt - now }
  }

  record.count++
  return { allowed: true, remaining: maxRequests - record.count, resetIn: record.resetAt - now }
}

export function logAuditEvent(event: {
  userId: string
  action: string
  resource: string
  details?: string
  ip?: string
}) {
  const timestamp = new Date().toISOString()
  console.log(`[AUDIT] ${timestamp} | User: ${event.userId} | Action: ${event.action} | Resource: ${event.resource} | IP: ${event.ip || "unknown"} | Details: ${event.details || "-"}`)
}

export async function moderateContent(content: string): Promise<{ allowed: boolean; reason?: string }> {
  const sensitiveContent = containsSensitiveData(content)
  if (sensitiveContent) {
    console.log(`[MODERATION] Sensitive keyword detected: "${sensitiveContent}"`)
    return { allowed: false, reason: `Content contains sensitive keyword: ${sensitiveContent}` }
  }

  const piiResult = detectAndRedactPII(content)
  if (piiResult.hasPII) {
    console.log(`[MODERATION] PII detected: ${piiResult.detected.join(", ")}`)
    return { allowed: false, reason: `Content contains PII: ${piiResult.detected.join(", ")}` }
  }

  return { allowed: true }
}