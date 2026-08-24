import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/dal";

export default async function RootPage() {
  const session = await getSession();

  redirect(session ? "/dashboard" : "/login");
}
