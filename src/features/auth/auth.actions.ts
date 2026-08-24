"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { db } from "@/lib/db/db";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  createSessionCookie,
  deleteSessionCookie,
} from "@/lib/auth/session";

export type AuthFormState = {
  error?: string;
};

const signupSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

function formDataToObject(formData: FormData) {
  return Object.fromEntries(
    ["name", "email", "password"].map((key) => [key, formData.get(key)]),
  ) as Record<string, FormDataEntryValue | null> as never;
}

export async function signupAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = signupSchema.safeParse(formDataToObject(formData));

  if (!parsed.success) {
    return { error: "Please provide a valid email and a password of at least 8 characters." };
  }

  const { email, password, name } = parsed.data;

  const existingUser = await db.user.findUnique({ where: { email } });
  if (existingUser) {
    return { error: "An account with this email already exists." };
  }

  const hashedPassword = await hashPassword(password);

  const user = await db.user.create({
    data: {
      email,
      name: name || null,
      password: hashedPassword,
    },
    select: { id: true, email: true },
  });

  await createSessionCookie({ userId: user.id, email: user.email });

  redirect("/dashboard");
}

export async function loginAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = loginSchema.safeParse(formDataToObject(formData));

  if (!parsed.success) {
    return { error: "Please provide a valid email and password." };
  }

  const { email, password } = parsed.data;

  const user = await db.user.findUnique({ where: { email } });

  if (!user) {
    return { error: "Invalid email or password." };
  }

  const passwordMatches = await verifyPassword(password, user.password);

  if (!passwordMatches) {
    return { error: "Invalid email or password." };
  }

  await createSessionCookie({ userId: user.id, email: user.email });

  redirect("/dashboard");
}

export async function logoutAction(): Promise<void> {
  await deleteSessionCookie();
  redirect("/login");
}
