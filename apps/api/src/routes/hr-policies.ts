import { Router } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
export const hrPoliciesRouter = Router();

hrPoliciesRouter.get("/", async (_req, res) => {
  try {
    const policies = await prisma.hRPolicy.findMany({
      orderBy: { effectiveDate: "desc" },
    });
    res.json(policies);
  } catch (error) {
    console.error("Error fetching policies:", error);
    res.status(500).json({ error: "Failed to fetch policies" });
  }
});

hrPoliciesRouter.post("/", async (req, res) => {
  try {
    const { title, category, content, effectiveDate } = req.body as {
      title?: string;
      category?: string;
      content?: string;
      effectiveDate?: string;
    };

    if (!title || !category || !content) {
      return res
        .status(400)
        .json({ error: "title, category, and content are required" });
    }

    const policy = await prisma.hRPolicy.create({
      data: {
        title,
        category,
        content,
        effectiveDate: effectiveDate ? new Date(effectiveDate) : new Date(),
      },
    });

    res.status(201).json(policy);
  } catch (error) {
    console.error("Error creating policy:", error);
    res.status(500).json({ error: "Failed to create policy" });
  }
});

hrPoliciesRouter.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { title, category, content, effectiveDate } = req.body as {
      title?: string;
      category?: string;
      content?: string;
      effectiveDate?: string;
    };

    const policy = await prisma.hRPolicy.update({
      where: { id },
      data: {
        ...(title !== undefined ? { title } : {}),
        ...(category !== undefined ? { category } : {}),
        ...(content !== undefined ? { content } : {}),
        ...(effectiveDate !== undefined
          ? { effectiveDate: new Date(effectiveDate) }
          : {}),
      },
    });

    res.json(policy);
  } catch (error) {
    console.error("Error updating policy:", error);
    res.status(500).json({ error: "Failed to update policy" });
  }
});

hrPoliciesRouter.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.hRPolicy.delete({
      where: { id },
    });

    res.json({ success: true });
  } catch (error) {
    console.error("Error deleting policy:", error);
    res.status(500).json({ error: "Failed to delete policy" });
  }
});
