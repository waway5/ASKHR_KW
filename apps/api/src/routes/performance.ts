import { Router } from "express";
import { PrismaClient, Prisma } from "@prisma/client";

const prisma = new PrismaClient();
export const performanceRouter = Router();

function isPrivileged(role?: string) {
  return role === "hr_admin" || role === "admin";
}

performanceRouter.get("/", async (req, res) => {
  try {
    const viewerRole = (req.query.viewerRole as string) || "employee";
    const viewerId = req.query.viewerId as string | undefined;
    const isHrView = isPrivileged(viewerRole);
    const isManagerView = viewerRole === "manager";

    if ((isManagerView || !isHrView) && !viewerId) {
      return res.status(400).json({ error: "viewerId is required" });
    }

    let rows: Array<{
      id: string;
      employeeId: string;
      kpiScore: number;
      tasksCompleted: number;
      tasksTarget: number;
      attendanceRate: number;
      performanceLabel: string;
      employeeDbId: string;
      employeeEmail: string;
      employeeName: string;
      employeeDepartment: string;
      employeeRole: string;
      employeeManagerId: string | null;
    }> = [];

    const scopeFilter = isManagerView
      ? Prisma.sql`WHERE e."managerId" = ${viewerId as string}`
      : isHrView
        ? Prisma.empty
        : Prisma.sql`WHERE p."employeeId" = ${viewerId as string}`;

    rows = await prisma.$queryRaw(
      Prisma.sql`
        SELECT
          p.id,
          p."employeeId",
          p."kpiScore",
          p."tasksCompleted",
          p."tasksTarget",
          p."attendanceRate",
          p."performanceLabel",
          e.id AS "employeeDbId",
          e.email AS "employeeEmail",
          e.name AS "employeeName",
          e.department AS "employeeDepartment",
          e.role AS "employeeRole",
          e."managerId" AS "employeeManagerId"
        FROM "Performance" p
        INNER JOIN "Employee" e ON e.id = p."employeeId"
        ${scopeFilter}
        ORDER BY p."kpiScore" DESC
      `,
    );

    const payload = rows.map((row) => ({
      id: row.id,
      employeeId: row.employeeId,
      kpiScore: row.kpiScore,
      tasksCompleted: row.tasksCompleted,
      tasksTarget: row.tasksTarget,
      attendanceRate: row.attendanceRate,
      performanceLabel: row.performanceLabel,
      employee: {
        id: row.employeeDbId,
        email: row.employeeEmail,
        name: row.employeeName,
        department: row.employeeDepartment,
        role: row.employeeRole,
        managerId: row.employeeManagerId,
      },
    }));

    if (isHrView) {
      const labelDistribution = payload.reduce(
        (acc, row) => {
          if (row.performanceLabel === "Exceeds") acc.exceeds += 1;
          else if (row.performanceLabel === "Meets") acc.meets += 1;
          else if (row.performanceLabel === "Needs Improvement") acc.needsImprovement += 1;
          return acc;
        },
        { exceeds: 0, meets: 0, needsImprovement: 0 },
      );

      res.setHeader("x-total-employees", String(payload.length));
      res.setHeader("x-performance-distribution", JSON.stringify(labelDistribution));
    }

    res.json(payload);
  } catch (error) {
    console.error("Performance route error:", error);
    res.status(500).json({ error: "Failed to fetch performance data" });
  }
});
