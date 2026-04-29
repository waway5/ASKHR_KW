import { auth } from "@/auth";
import { redirect } from "next/navigation";
import RequestsClient from "./requests-client";

export default async function RequestsPage() {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  const role = (session.user as any)?.role || "employee";
  return <RequestsClient role={role} />;
}
