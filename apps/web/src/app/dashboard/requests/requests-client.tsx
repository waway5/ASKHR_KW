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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CalendarDays, CheckCircle2, Clock, Plus, XCircle } from "lucide-react";

type LeaveRequest = {
  id: string;
  type: string;
  startDate: string;
  endDate: string;
  status: "pending" | "approved" | "rejected";
  reason?: string | null;
  employee?: {
    name?: string;
    email?: string;
  };
};

type Balance = {
  allowance: number;
  used: number;
  remaining: number;
};

const statusConfig = {
  approved: {
    color: "bg-green-100 text-green-700 border-green-200",
    icon: CheckCircle2,
  },
  pending: {
    color: "bg-yellow-100 text-yellow-700 border-yellow-200",
    icon: Clock,
  },
  rejected: { color: "bg-red-100 text-red-700 border-red-200", icon: XCircle },
};

function toDateInputValue(date: Date) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function daysInclusive(startDate: string, endDate: string) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);
  return (
    Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1
  );
}

export default function RequestsClient({ role }: { role: string }) {
  const isAdmin = role === "hr_admin" || role === "admin";
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [balance, setBalance] = useState<Balance | null>(null);
  const [statusText, setStatusText] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [type, setType] = useState("Annual Leave");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");

  const requestedDays = useMemo(() => {
    if (!startDate || !endDate) return 0;
    const d = daysInclusive(startDate, endDate);
    return d > 0 ? d : 0;
  }, [startDate, endDate]);

  const fetchRequests = async () => {
    setLoading(true);
    setStatusText("");
    try {
      const res = await fetch("/api/leave-requests", { cache: "no-store" });
      const data = await res.json();

      if (!res.ok) {
        setStatusText(data?.error || "Failed to load leave requests");
        return;
      }

      if (isAdmin) {
        setRequests(Array.isArray(data) ? data : []);
      } else {
        setRequests(Array.isArray(data?.requests) ? data.requests : []);
        setBalance(data?.balance || null);
      }
    } catch {
      setStatusText("Failed to load leave requests");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const submitRequest = async () => {
    if (!type || !startDate || !endDate) {
      setStatusText("Please complete all required fields");
      return;
    }
    if (requestedDays <= 0) {
      setStatusText("Invalid date range");
      return;
    }
    if (balance && requestedDays > balance.remaining) {
      setStatusText(
        `Requested ${requestedDays} days exceeds remaining balance (${balance.remaining})`,
      );
      return;
    }

    setSubmitting(true);
    setStatusText("");
    try {
      const res = await fetch("/api/leave-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, startDate, endDate, reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusText(data?.error || "Failed to submit leave request");
        return;
      }

      setStatusText("Leave request submitted and pending approval");
      setShowForm(false);
      setReason("");
      setStartDate("");
      setEndDate("");
      await fetchRequests();
    } catch {
      setStatusText("Failed to submit leave request");
    } finally {
      setSubmitting(false);
    }
  };

  const updateStatus = async (id: string, status: "approved" | "rejected") => {
    setStatusText("");
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/api/leave-requests/${id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        },
      );

      const data = await res.json();
      if (!res.ok) {
        setStatusText(data?.error || "Failed to update request status");
        return;
      }

      setStatusText(`Request ${status}`);
      await fetchRequests();
    } catch {
      setStatusText("Failed to update request status");
    }
  };

  const canRequest = !isAdmin && (balance?.remaining ?? 0) > 0;

  return (
    <div className="h-full overflow-auto bg-gradient-to-br from-violet-50/50 via-purple-50/50 to-fuchsia-50/50 p-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold gradient-text">
            {isAdmin ? "Leave Requests Management" : "My Leave Requests"}
          </h1>
          <p className="text-purple-600/70">
            {isAdmin
              ? "Review and approve pending leave requests"
              : "Track your requests and submit new leave based on your balance"}
          </p>
        </div>

        {!isAdmin && (
          <Card className="bg-white/70 backdrop-blur-sm border-purple-100 shadow-lg">
            <CardHeader>
              <CardTitle className="text-purple-900">Leave Balance</CardTitle>
              <CardDescription className="text-purple-600/70">
                Current annual leave usage
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="rounded-lg border border-purple-100 bg-white p-3">
                  <p className="text-xs text-purple-500">Allowance</p>
                  <p className="text-xl font-semibold text-purple-900">
                    {balance?.allowance ?? 0} days
                  </p>
                </div>
                <div className="rounded-lg border border-purple-100 bg-white p-3">
                  <p className="text-xs text-purple-500">Used</p>
                  <p className="text-xl font-semibold text-purple-900">
                    {balance?.used ?? 0} days
                  </p>
                </div>
                <div className="rounded-lg border border-purple-100 bg-white p-3">
                  <p className="text-xs text-purple-500">Remaining</p>
                  <p className="text-xl font-semibold text-purple-900">
                    {balance?.remaining ?? 0} days
                  </p>
                </div>
              </div>

              <Button
                onClick={() => setShowForm((v) => !v)}
                disabled={!canRequest}
              >
                <Plus className="mr-2 h-4 w-4" />
                New Leave Request
              </Button>
              {!canRequest && (
                <p className="text-sm text-red-600">
                  Leave balance is 0. You cannot submit a new request.
                </p>
              )}

              {showForm && canRequest && (
                <div className="space-y-3 rounded-xl border border-purple-100 bg-white p-4">
                  <Input
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    placeholder="Type (e.g. Annual Leave)"
                  />
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <Input
                      type="date"
                      value={startDate}
                      min={toDateInputValue(new Date())}
                      onChange={(e) => setStartDate(e.target.value)}
                    />
                    <Input
                      type="date"
                      value={endDate}
                      min={startDate || toDateInputValue(new Date())}
                      onChange={(e) => setEndDate(e.target.value)}
                    />
                  </div>
                  <Textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Reason"
                  />
                  <p className="text-sm text-purple-600">
                    Requested days: {requestedDays}
                  </p>
                  <Button
                    onClick={submitRequest}
                    disabled={submitting || requestedDays <= 0}
                  >
                    {submitting ? "Submitting..." : "Submit Request"}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <Card className="bg-white/70 backdrop-blur-sm border-purple-100 shadow-lg">
          <CardHeader>
            <CardTitle className="text-purple-900">
              {isAdmin ? "All Leave Requests" : "Request History"}
            </CardTitle>
            <CardDescription className="text-purple-600/70">
              {isAdmin
                ? "Approve or reject pending requests"
                : "Your submitted leave requests"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-purple-600/70">Loading requests...</p>
            ) : requests.length === 0 ? (
              <p className="text-sm text-purple-600/70">
                No leave requests yet.
              </p>
            ) : (
              <div className="space-y-4">
                {requests.map((request) => {
                  const status = statusConfig[request.status];
                  const StatusIcon = status?.icon || Clock;

                  return (
                    <div
                      key={request.id}
                      className="rounded-xl border border-purple-100 bg-white/50 p-4"
                    >
                      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-lg bg-gradient-to-r from-violet-600 to-purple-600 flex items-center justify-center shadow-md">
                            <CalendarDays className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <p className="font-medium text-purple-900">
                              {request.type}
                            </p>
                            <p className="text-sm text-purple-600/70">
                              {new Date(request.startDate)
                                .toISOString()
                                .slice(0, 10)}{" "}
                              -{" "}
                              {new Date(request.endDate)
                                .toISOString()
                                .slice(0, 10)}
                            </p>
                            {isAdmin && request.employee?.name && (
                              <p className="text-xs text-purple-500">
                                By: {request.employee.name}
                              </p>
                            )}
                            {request.reason && (
                              <p className="mt-1 text-sm text-purple-700/80">
                                {request.reason}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <Badge
                            variant="outline"
                            className={status?.color || "bg-gray-100"}
                          >
                            <StatusIcon className="mr-1 h-3 w-3" />
                            {request.status}
                          </Badge>

                          {isAdmin && request.status === "pending" && (
                            <>
                              <Button
                                size="sm"
                                onClick={() =>
                                  updateStatus(request.id, "approved")
                                }
                              >
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  updateStatus(request.id, "rejected")
                                }
                              >
                                Reject
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {statusText && (
              <p className="mt-4 text-sm text-purple-700">{statusText}</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
