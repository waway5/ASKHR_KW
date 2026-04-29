import { Router } from "express"
import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()
export const ticketsRouter = Router()

ticketsRouter.post("/", async (req, res) => {
  try {
    const { employeeId, category, priority, subject, description } = req.body

    if (!employeeId || !subject) {
      return res.status(400).json({ error: "Missing required fields" })
    }

    const ticket = await prisma.supportTicket.create({
      data: {
        employeeId,
        category: category || "general",
        priority: priority || "medium",
        subject,
        description: description || "",
        status: "open",
      },
    })

    console.log(`[HR NOTIFICATION] New support ticket created: ${ticket.id}`)
    console.log(`  Category: ${ticket.category}, Priority: ${ticket.priority}`)
    console.log(`  Subject: ${ticket.subject}`)
    console.log(`  Employee ID: ${employeeId}`)

    res.json(ticket)
  } catch (error) {
    console.error("Ticket creation error:", error)
    res.status(500).json({ error: "Failed to create ticket" })
  }
})

ticketsRouter.get("/", async (req, res) => {
  try {
    const { status, employeeId } = req.query

    const where: any = {}
    if (status) where.status = status as string
    if (employeeId) where.employeeId = employeeId as string

    const tickets = await prisma.supportTicket.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { employee: true },
    })

    res.json(tickets)
  } catch (error) {
    console.error("Tickets fetch error:", error)
    res.status(500).json({ error: "Failed to fetch tickets" })
  }
})

ticketsRouter.patch("/:id", async (req, res) => {
  try {
    const { id } = req.params
    const { status } = req.body

    const ticket = await prisma.supportTicket.update({
      where: { id },
      data: {
        status,
        resolvedAt: status === "resolved" ? new Date() : null,
      },
    })

    res.json(ticket)
  } catch (error) {
    console.error("Ticket update error:", error)
    res.status(500).json({ error: "Failed to update ticket" })
  }
})