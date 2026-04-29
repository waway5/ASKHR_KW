import { Router } from "express"
import { processChatMessage, classifyIntent } from "../services/chat"
import {
  sanitizeInput,
  detectAndRedactPII,
  checkRateLimit,
  logAuditEvent,
  moderateContent,
} from "../services/security"

export const chatRouter = Router()

function profileRequest(req: any, res: any, next: any) {
  const startTime = Date.now()
  const requestId = Math.random().toString(36).slice(2, 9)
  
  res.on('finish', () => {
    const duration = Date.now() - startTime
    console.log(`[PROFILE] ${req.method} ${req.path} [${requestId}] ${duration}ms - ${res.statusCode}`)
  })
  
  next()
}

chatRouter.use(profileRequest)

chatRouter.post("/", async (req, res) => {
  const startTime = Date.now()
  const forwarded = req.headers["x-forwarded-for"] as string | undefined
  const clientIp = req.ip || (forwarded ? forwarded.split(",")[0] : "unknown")
  const employeeId = (req.body as any)?.employeeId || "unknown"
  
  const rateLimit = checkRateLimit(employeeId)
  if (!rateLimit.allowed) {
    return res.status(429).json({
      error: "Rate limit exceeded",
      retryIn: Math.ceil(rateLimit.resetIn / 1000) + " seconds",
    })
  }

  logAuditEvent({
    userId: employeeId,
    action: "chat:send",
    resource: "conversation",
    ip: clientIp,
  })
  
  try {
    let { message, employeeName, department, role } = req.body as any

    if (!message) {
      return res.status(400).json({ error: "Message is required" })
    }

    message = sanitizeInput(message)

    const moderation = await moderateContent(message)
    if (!moderation.allowed) {
      logAuditEvent({
        userId: employeeId,
        action: "chat:blocked",
        resource: "content",
        details: moderation.reason,
        ip: clientIp,
      })
      return res.status(400).json({
        error: moderation.reason,
        warning: "This content has been flagged for review. Please refrain from sharing sensitive information.",
      })
    }

    const piiResult = detectAndRedactPII(message)
    let messageToProcess = message

    res.setHeader("Content-Type", "text/plain; charset=utf-8")
    res.setHeader("Transfer-Encoding", "chunked")
    res.setHeader("Cache-Control", "no-cache")
    res.flushHeaders()

    if (piiResult.hasPII) {
      logAuditEvent({
        userId: employeeId,
        action: "chat:pii_detected",
        resource: "message",
        details: piiResult.detected.join(", "),
        ip: clientIp,
      })
      messageToProcess = piiResult.redacted
      res.write("[Note: Sensitive data detected and redacted for security.]\n\n")
    }
    
    console.time("chat:total_request")
    
    const fullResponse = await processChatMessage(
      messageToProcess,
      {
        employeeId: employeeId || "unknown",
        employeeName: employeeName || "User",
        department: department || "General",
        role: role || "employee",
      },
      {
        onChunk: (chunk: string) => {
          if (!res.writableEnded) {
            res.write(chunk)
          }
        },
        onDone: () => {
          console.timeEnd("chat:total_request")
          console.log(`[PROFILE] Stream completed in ${Date.now() - startTime}ms`)
          if (!res.writableEnded) {
            res.end()
          }
        },
        onError: (error: Error) => {
          console.error("Chat error:", error)
          if (!res.writableEnded) {
            res.end(`\n\n[I encountered an error. Please try again or contact HR directly.]`)
          }
        },
      }
    )
  } catch (error) {
    console.error("Chat endpoint error:", error)
    logAuditEvent({
      userId: employeeId,
      action: "chat:error",
      resource: "conversation",
      details: String(error),
      ip: clientIp,
    })
    if (!res.headersSent) {
      res.status(500).json({ error: "Failed to process message" })
    } else if (!res.writableEnded) {
      res.end("\n\n[I encountered an error. Please try again or contact HR directly.]")
    }
  }
})

chatRouter.post("/classify", async (req, res) => {
  const employeeId = (req.body as any)?.employeeId || "unknown"
  const forwarded = req.headers["x-forwarded-for"] as string | undefined
  const clientIp = req.ip || (forwarded ? forwarded.split(",")[0] : "unknown")

  const rateLimit = checkRateLimit(employeeId)
  if (!rateLimit.allowed) {
    return res.status(429).json({
      error: "Rate limit exceeded",
      retryIn: Math.ceil(rateLimit.resetIn / 1000) + " seconds",
    })
  }
  
  try {
    let { message } = req.body as any

    if (!message) {
      return res.status(400).json({ error: "Message is required" })
    }

    message = sanitizeInput(message)

    console.time("chat:classify")
    const intent = await classifyIntent(message)
    console.timeEnd("chat:classify")
    
    res.json(intent)
  } catch (error) {
    console.error("Classify endpoint error:", error)
    res.status(500).json({ error: "Failed to classify intent" })
  }
})
