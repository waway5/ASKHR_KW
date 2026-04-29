import { Router } from "express"
import { PrismaClient } from "@prisma/client"

const router = Router()
const prisma = new PrismaClient()

router.get("/", async (req, res) => {
  try {
    const jobs = await prisma.jobPosition.findMany({ orderBy: { createdAt: "desc" } })
    res.json(jobs)
  } catch (error) {
    console.error("Error:", error)
    res.status(500).json({ error: "Error" })
  }
})

router.get("/active", async (req, res) => {
  try {
    const jobs = await prisma.jobPosition.findMany({ where: { isActive: true } })
    res.json(jobs)
  } catch (error) {
    console.error("Error:", error)
    res.status(500).json({ error: "Error" })
  }
})

router.post("/", async (req, res) => {
  try {
    const { title, code, description, isActive } = req.body
    const job = await prisma.jobPosition.create({
      data: { title, code, description, isActive: isActive ?? true },
    })
    res.status(201).json(job)
  } catch (error) {
    console.error("Error:", error)
    res.status(500).json({ error: "Error" })
  }
})

router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params
    const { title, code, description, isActive } = req.body

    const data: any = {}
    if (title !== undefined) data.title = title
    if (code !== undefined) data.code = code
    if (description !== undefined) data.description = description
    if (isActive !== undefined) data.isActive = isActive

    const job = await prisma.jobPosition.update({ where: { id }, data })
    res.json(job)
  } catch (error) {
    console.error("Error:", error)
    res.status(500).json({ error: "Error" })
  }
})

export { router as jobPositionsRouter }
