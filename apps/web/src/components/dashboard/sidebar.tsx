"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  MessageSquare,
  FileText,
  User,
  LogOut,
  Calendar,
  BarChart3,
  Search,
  Clock,
  FileSearch,
  ChevronDown,
  Briefcase,
  Sparkles,
} from "lucide-react";

const employeeNavItems = [
  { title: "Chat", href: "/dashboard/chat", icon: MessageSquare },
  { title: "My Requests", href: "/dashboard/requests", icon: Calendar },
  { title: "Profile", href: "/dashboard/profile", icon: User },
];

const adminExtraNavItems = [
  { title: "Policies", href: "/dashboard/policies", icon: FileText },
  { title: "Analytics", href: "/dashboard/hr-admin", icon: BarChart3 },
];

interface SidebarProps {
  userName?: string;
  userRole?: string;
}

export function Sidebar({ userName, userRole }: SidebarProps) {
  const pathname = usePathname();
  const isPrivileged = userRole === "hr_admin" || userRole === "admin";
  const isManager = userRole === "manager";
  const canViewAnalytics = isPrivileged || isManager;
  const canManagePolicies = isPrivileged;
  const canAccessCvParsing = isPrivileged;
  const [searchQuery, setSearchQuery] = useState("");
  const [conversationHistory, setConversationHistory] = useState<any[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showCvParsing, setShowCvParsing] = useState(false);

  useEffect(() => {
    setShowCvParsing(pathname.startsWith("/dashboard/cvparsing"));
  }, [pathname]);

  useEffect(() => {
    if (!showHistory || searchQuery.length < 2) {
      setConversationHistory([]);
      return;
    }

    async function fetchHistory() {
      try {
        const res = await fetch(
          `/api/chat/history?q=${encodeURIComponent(searchQuery)}`,
        );
        const data = await res.json();
        setConversationHistory(data.slice(0, 5));
      } catch (error) {
        console.error("Failed to fetch history:", error);
      }
    }

    const timeout = setTimeout(fetchHistory, 300);
    return () => clearTimeout(timeout);
  }, [searchQuery, showHistory]);

  return (
    <div className="flex h-full w-64 flex-col bg-gradient-to-b from-violet-600 via-purple-600 to-fuchsia-600 text-white shadow-2xl">
      <div className="border-b border-white/20 p-4">
        <h2 className="text-xl font-bold text-white drop-shadow-md">askHR</h2>
        <p className="text-sm text-purple-100">Your HR Assistant</p>
      </div>

      {pathname === "/dashboard/chat" && (
        <div className="border-b border-white/20 p-3">
          <div className="relative">
            <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-purple-200" />
            <Input
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowHistory(true);
              }}
              onFocus={() => setShowHistory(true)}
              className="pl-8 bg-white/10 border-white/30 text-white placeholder:text-purple-200 focus:bg-white/20"
            />
          </div>
          {conversationHistory.length > 0 && (
            <div className="mt-2 space-y-1">
              {conversationHistory.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => {
                    setShowHistory(false);
                    setSearchQuery("");
                  }}
                  className="flex w-full items-center gap-2 rounded-md bg-white/10 p-2 text-left text-sm hover:bg-white/20 text-white"
                >
                  <Clock className="h-3 w-3 text-purple-200" />
                  <span className="truncate">{conv.preview}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <ScrollArea className="flex-1 p-4">
        <nav className="flex flex-col gap-1">
          {employeeNavItems.map((item) => {
            if (item.title === "CV Parsing") {
              return (
                <div key={item.href} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => setShowCvParsing((prev) => !prev)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-white hover:bg-white/20",
                      pathname.startsWith("/dashboard/cvparsing") &&
                        "bg-white/20 font-semibold",
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <FileSearch className="h-4 w-4" />
                      {item.title}
                    </span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 transition-transform",
                        showCvParsing && "rotate-180",
                      )}
                    />
                  </button>

                  {showCvParsing && (
                    <div className="ml-4 space-y-1 border-l border-white/20 pl-3">
                      <Link href="/dashboard/cvparsing/job-matching">
                        <Button
                          variant={
                            pathname === "/dashboard/cvparsing/job-matching"
                              ? "secondary"
                              : "ghost"
                          }
                          className={cn(
                            "w-full justify-start gap-2 text-white hover:bg-white/20",
                            pathname === "/dashboard/cvparsing/job-matching" &&
                              "bg-white/30 text-white font-semibold",
                          )}
                        >
                          <Sparkles className="h-4 w-4" />
                          Job Matching
                        </Button>
                      </Link>
                      <Link href="/dashboard/cvparsing/manage-jobs">
                        <Button
                          variant={
                            pathname === "/dashboard/cvparsing/manage-jobs"
                              ? "secondary"
                              : "ghost"
                          }
                          className={cn(
                            "w-full justify-start gap-2 text-white hover:bg-white/20",
                            pathname === "/dashboard/cvparsing/manage-jobs" &&
                              "bg-white/30 text-white font-semibold",
                          )}
                        >
                          <Briefcase className="h-4 w-4" />
                          Manage Jobs
                        </Button>
                      </Link>
                    </div>
                  )}
                </div>
              );
            }

            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link key={item.href} href={item.href}>
                <Button
                  variant={isActive ? "secondary" : "ghost"}
                  className={cn(
                    "w-full justify-start gap-2 text-white hover:bg-white/20",
                    isActive && "bg-white/30 text-white font-semibold",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.title}
                </Button>
              </Link>
            );
          })}

          {canViewAnalytics && (
            <>
              <div className="my-2 border-t border-white/20" />
              <p className="px-2 py-1 text-xs text-purple-200">HR/Manager</p>
              {adminExtraNavItems
                .filter((item) => canManagePolicies || item.href !== "/dashboard/policies")
                .map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link key={item.href} href={item.href}>
                    <Button
                      variant={isActive ? "secondary" : "ghost"}
                      className={cn(
                        "w-full justify-start gap-2 text-white hover:bg-white/20",
                        isActive && "bg-white/30 text-white font-semibold",
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      {item.title}
                    </Button>
                  </Link>
                );
              })}

              {canAccessCvParsing && (
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => setShowCvParsing((prev) => !prev)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-white hover:bg-white/20",
                      pathname.startsWith("/dashboard/cvparsing") &&
                        "bg-white/20 font-semibold",
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <FileSearch className="h-4 w-4" />
                      CV Parsing
                    </span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 transition-transform",
                        showCvParsing && "rotate-180",
                      )}
                    />
                  </button>

                  {showCvParsing && (
                    <div className="ml-4 space-y-1 border-l border-white/20 pl-3">
                      <Link href="/dashboard/cvparsing/job-matching">
                        <Button
                          variant={
                            pathname === "/dashboard/cvparsing/job-matching"
                              ? "secondary"
                              : "ghost"
                          }
                          className={cn(
                            "w-full justify-start gap-2 text-white hover:bg-white/20",
                            pathname === "/dashboard/cvparsing/job-matching" &&
                              "bg-white/30 text-white font-semibold",
                          )}
                        >
                          <Sparkles className="h-4 w-4" />
                          Job Matching
                        </Button>
                      </Link>
                      <Link href="/dashboard/cvparsing/manage-jobs">
                        <Button
                          variant={
                            pathname === "/dashboard/cvparsing/manage-jobs"
                              ? "secondary"
                              : "ghost"
                          }
                          className={cn(
                            "w-full justify-start gap-2 text-white hover:bg-white/20",
                            pathname === "/dashboard/cvparsing/manage-jobs" &&
                              "bg-white/30 text-white font-semibold",
                          )}
                        >
                          <Briefcase className="h-4 w-4" />
                          Manage Jobs
                        </Button>
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </nav>
      </ScrollArea>

      <div className="border-t border-white/20 p-4">
        <div className="mb-2">
          <p className="text-sm font-medium text-white">{userName}</p>
          <p className="text-xs text-purple-200 capitalize">
            {userRole?.replace("_", " ")}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="w-full justify-start gap-2 bg-white/10 border-white/30 text-white hover:bg-white/20"
          onClick={() => signOut({ callbackUrl: "/login" })}
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </Button>
      </div>
    </div>
  );
}
