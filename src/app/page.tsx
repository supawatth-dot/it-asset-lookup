import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { ROLE_LANDING } from "@/lib/auth/rbac";

export default async function Home() {
  const user = await getSessionUser();
  redirect(user ? ROLE_LANDING[user.role] : "/login");
}
