"use server";

import { compare, hash } from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import type { FormState } from "@/lib/forms";
import { clearSessionCookie, setSessionCookie, signSession } from "@/lib/session";
import { getActor } from "@/lib/actor";
import { clip, isEmail, str } from "@/lib/text";
import { safeInternalPath } from "@/lib/http";

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = str(formData, "email").toLowerCase();
  const password = str(formData, "password");
  const next = safeInternalPath(str(formData, "next"), "");
  if (!isEmail(email) || !password) return { error: "Enter the email and password for your account." };

  const user = await prisma.user.findUnique({ where: { email }, include: { role: true } });
  if (!user || !(await compare(password, user.passwordHash))) {
    return { error: "Email or password does not match." };
  }

  await setSessionCookie(
    await signSession({ sub: user.id, email: user.email, role: user.role.name, name: user.name }),
  );
  await audit(user.id, "login", "User", user.id);

  let destination = user.role.name === "USER" ? "/app" : "/admin";
  if (next.startsWith("/app")) destination = next;
  if (next.startsWith("/admin") && user.role.name !== "USER") destination = next;
  redirect(destination);
}

export async function register(_prev: FormState, formData: FormData): Promise<FormState> {
  const name = clip(str(formData, "name"), 80);
  const email = str(formData, "email").toLowerCase();
  const password = str(formData, "password");
  if (name.length < 2) return { error: "Tell us the name you want on your notes." };
  if (!isEmail(email)) return { error: "Enter a valid email address." };
  if (password.length < 8) return { error: "Use at least 8 characters." };

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { error: "An account with that email already exists." };
  const role = await prisma.role.findUnique({ where: { name: "USER" } });
  if (!role) return { error: "The workspace is not ready for new accounts yet." };

  const user = await prisma.user.create({
    data: { name, email, passwordHash: await hash(password, 10), roleId: role.id },
  });
  await setSessionCookie(
    await signSession({ sub: user.id, email: user.email, role: "USER", name: user.name }),
  );
  await audit(user.id, "register", "User", user.id);
  redirect("/app");
}

export async function logout() {
  const actor = await getActor();
  if (actor) await audit(actor.id, "logout", "User", actor.id);
  await clearSessionCookie();
  redirect("/");
}
