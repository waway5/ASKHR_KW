"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { Crown, AlertTriangle, Users, Target, CheckCircle2 } from "lucide-react";

interface PerformanceRow {
  id: string;
  employeeId: string;
  kpiScore: number;
  tasksCompleted: number;
  tasksTarget: number;
  attendanceRate: number;
  performanceLabel: string;
  employee: {
    id: string;
    email: string;
    name: string;
    department: string;
    role: string;
    managerId?: string | null;
  };
}

const STATUS_COLORS: Record<string, string> = {
  "Top Performer": "#16a34a",
  "Needs Attention": "#f97316",
};

function statusBadgeClass(label: string) {
  if (label === "Top Performer") {
    return "bg-green-100 text-green-800 border-green-200";
  }
  if (label === "Needs Attention") {
    return "bg-orange-100 text-orange-800 border-orange-200";
  }
  return "bg-gray-100 text-gray-700 border-gray-200";
}

export default function HRAdminPage() {
  const [rows, setRows] = useState<PerformanceRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const response = await fetch("/api/performance", { cache: "no-store" });
        const data = await response.json();
        setRows(Array.isArray(data) ? data : []);
      } catch {
        setRows([]);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const topPerformer = useMemo(
    () => rows.find((item) => item.performanceLabel === "Top Performer") ?? rows[0],
    [rows],
  );

  const needsAttention = useMemo(
    () => rows.find((item) => item.performanceLabel === "Needs Attention"),
    [rows],
  );

  const averageKpi = useMemo(() => {
    if (rows.length === 0) return 0;
    return Math.round(rows.reduce((acc, row) => acc + row.kpiScore, 0) / rows.length);
  }, [rows]);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-muted-foreground">Memuat dashboard performa...</p>
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Dashboard Monitoring Performa</h1>
          <p className="text-muted-foreground">
            Ringkasan KPI tim untuk kebutuhan demo performance management.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Jumlah Karyawan Ditampilkan</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{rows.length}</div>
              <p className="text-xs text-muted-foreground">Sesuai akses role saat ini</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Rata-rata KPI</CardTitle>
              <Target className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{averageKpi}</div>
              <p className="text-xs text-muted-foreground">Semakin tinggi semakin baik</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Perlu Perhatian</CardTitle>
              <AlertTriangle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-lg font-semibold">
                {needsAttention ? needsAttention.employee.name : "Tidak ada"}
              </div>
              <p className="text-xs text-muted-foreground">Label Needs Attention</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Perbandingan KPI Karyawan</CardTitle>
              <CardDescription>Skor KPI per karyawan</CardDescription>
            </CardHeader>
            <CardContent className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={rows}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="employee.name" />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Bar dataKey="kpiScore" radius={[8, 8, 0, 0]}>
                    {rows.map((entry) => (
                      <Cell
                        key={entry.id}
                        fill={STATUS_COLORS[entry.performanceLabel] || "#6366f1"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Highlight Performa</CardTitle>
              <CardDescription>Top performer dan yang butuh perhatian</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-xl border border-green-100 bg-green-50 p-4">
                <div className="flex items-center gap-2">
                  <Crown className="h-4 w-4 text-green-700" />
                  <p className="font-semibold text-green-800">Top Performer</p>
                </div>
                <p className="mt-2 text-sm text-green-900">
                  {topPerformer
                    ? `${topPerformer.employee.name} - KPI ${topPerformer.kpiScore}, Task ${topPerformer.tasksCompleted}/${topPerformer.tasksTarget}, Attendance ${topPerformer.attendanceRate}%`
                    : "Belum ada data"}
                </p>
              </div>

              <div className="rounded-xl border border-orange-100 bg-orange-50 p-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-orange-700" />
                  <p className="font-semibold text-orange-800">Needs Attention</p>
                </div>
                <p className="mt-2 text-sm text-orange-900">
                  {needsAttention
                    ? `${needsAttention.employee.name} - KPI ${needsAttention.kpiScore}, Task ${needsAttention.tasksCompleted}/${needsAttention.tasksTarget}, Attendance ${needsAttention.attendanceRate}%`
                    : "Tidak ada karyawan dengan status ini"}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>KPI per Karyawan</CardTitle>
            <CardDescription>Ringkasan detail performa</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              {rows.map((item) => {
                const taskProgress =
                  item.tasksTarget > 0
                    ? Math.round((item.tasksCompleted / item.tasksTarget) * 100)
                    : 0;

                return (
                  <div key={item.id} className="rounded-xl border p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold">{item.employee.name}</p>
                        <p className="text-xs text-muted-foreground">{item.employee.department}</p>
                      </div>
                      <Badge variant="outline" className={statusBadgeClass(item.performanceLabel)}>
                        {item.performanceLabel}
                      </Badge>
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="flex items-center justify-between">
                        <span>KPI Score</span>
                        <span className="font-medium">{item.kpiScore}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Tasks Completed</span>
                        <span className="font-medium">
                          {item.tasksCompleted}/{item.tasksTarget} ({taskProgress}%)
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Attendance Rate</span>
                        <span className="font-medium">{item.attendanceRate}%</span>
                      </div>
                    </div>

                    <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-indigo-500"
                        style={{ width: `${Math.max(0, Math.min(taskProgress, 100))}%` }}
                      />
                    </div>

                    {item.performanceLabel === "Top Performer" && (
                      <p className="text-xs text-green-700 flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3" />
                        Karyawan dengan performa terbaik saat ini.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
