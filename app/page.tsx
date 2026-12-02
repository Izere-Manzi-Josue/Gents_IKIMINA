import { redirect } from "next/navigation";
import { getSessionMember } from "@/lib/session";

export default async function HomePage() {
  const member = await getSessionMember();

  // Not logged in
  if (!member) {
    redirect("/login");
  }

  // Admin
  if (member.role === "ADMIN") {
    redirect("/admin");
  }

  // Normal member
  redirect("/member/dashboard");
}
