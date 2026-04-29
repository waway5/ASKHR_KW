import { Router } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
export const leaveRequestsRouter = Router();

const LEAVE_ALLOWANCE_BY_ROLE: Record<string, number> = {
  employee: 15,
  admin: 15,
  hr_admin: 18,
};

const LEAVE_ALLOWANCE_BY_EMAIL: Record<string, number> = {
  "john.doe@company.com": 18,
};

function daysInclusive(startDate: Date, endDate: Date) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);
  const diff = end.getTime() - start.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24)) + 1;
}

async function getLeaveBalance(employeeId: string) {
  const employee = await prisma.employee.findUnique({
    where: { id: employeeId },
  });
  if (!employee) {
    return null;
  }

  const allowance =
    LEAVE_ALLOWANCE_BY_EMAIL[employee.email.toLowerCase()] ??
    LEAVE_ALLOWANCE_BY_ROLE[employee.role] ??
    15;
  const yearStart = new Date(new Date().getFullYear(), 0, 1);
  const yearEnd = new Date(new Date().getFullYear(), 11, 31, 23, 59, 59, 999);

  const approvedRequests = await prisma.leaveRequest.findMany({
    where: {
      employeeId,
      status: "approved",
      startDate: { gte: yearStart },
      endDate: { lte: yearEnd },
    },
    select: {
      startDate: true,
      endDate: true,
    },
  });

  const used = approvedRequests.reduce((total, req) => {
    return total + daysInclusive(req.startDate, req.endDate);
  }, 0);

  const remaining = Math.max(allowance - used, 0);
  return { allowance, used, remaining };
}

leaveRequestsRouter.post("/", async (req, res) => {
  try {
    const { employeeId, type, startDate, endDate, reason } = req.body;

    if (!employeeId || !type || !startDate || !endDate) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return res.status(400).json({ error: "Invalid startDate or endDate" });
    }
    if (end < start) {
      return res
        .status(400)
        .json({ error: "endDate must be after or equal to startDate" });
    }

    const requestDays = daysInclusive(start, end);
    const balance = await getLeaveBalance(employeeId);
    if (!balance) {
      return res.status(404).json({ error: "Employee not found" });
    }
    if (balance.remaining <= 0) {
      return res.status(400).json({ error: "Leave balance is 0" });
    }
    if (requestDays > balance.remaining) {
      return res.status(400).json({
        error: `Requested ${requestDays} days exceeds remaining balance (${balance.remaining})`,
      });
    }

    const leaveRequest = await prisma.leaveRequest.create({
      data: {
        employeeId,
        type,
        startDate: start,
        endDate: end,
        reason: reason || "",
        status: "pending",
      },
    });

    console.log(
      `[HR NOTIFICATION] New leave request created: ${leaveRequest.id} by employee ${employeeId}`,
    );

    res.json(leaveRequest);
  } catch (error) {
    console.error("Leave request error:", error);
    res.status(500).json({ error: "Failed to create leave request" });
  }
});

leaveRequestsRouter.get("/", async (req, res) => {
  try {
    const { employeeId, status, includeBalance } = req.query;

    const where: any = {};
    if (employeeId) where.employeeId = employeeId as string;
    if (status) where.status = status as string;

    const requests = await prisma.leaveRequest.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { employee: true },
    });

    if (includeBalance === "true" && employeeId) {
      const balance = await getLeaveBalance(employeeId as string);
      return res.json({ requests, balance });
    }

    res.json(requests);
  } catch (error) {
    console.error("Leave requests error:", error);
    res.status(500).json({ error: "Failed to fetch leave requests" });
  }
});

leaveRequestsRouter.patch("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!["pending", "approved", "rejected"].includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }

    const leaveRequest = await prisma.leaveRequest.update({
      where: { id },
      data: { status },
    });

    res.json(leaveRequest);
  } catch (error) {
    console.error("Leave request update error:", error);
    res.status(500).json({ error: "Failed to update leave request" });
  }
});
