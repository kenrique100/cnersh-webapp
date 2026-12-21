import { authIsRequired } from "@/lib/auth-utils";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import HealthNewsManager from "./health-news-manager";

export const dynamic = "force-dynamic";

export default async function HealthNewsAdminPage() {
  const session = await authIsRequired();
  const user = await db.user.findUnique({ where: { id: session.user.id }, select: { role: true } });
  if (user?.role !== "admin" && user?.role !== "secretariat") redirect("/dashboard");
  return <HealthNewsManager />;
}
