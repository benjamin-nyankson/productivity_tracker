import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { db } from "@/lib/db/db";
import { getSessionCookie } from "@/lib/auth/session";

export type SessionUser = {
  id: string;
  email: string;
  name: string | null;
};

export const getSession = cache(async (): Promise<SessionUser | null> => {
  const payload = await getSessionCookie();
  if (!payload) return null;

  const user = await db.user.findUnique({
    where: { id: payload.userId },
    select: { id: true, email: true, name: true },
  });

  return user;
});

export async function verifySession(): Promise<SessionUser> {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  return session;
}
