"use server";

import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import type { FormState } from "@/lib/forms";
import { noticeRedirect } from "@/lib/http";
import { clip, isEmail, str } from "@/lib/text";

export async function sendContact(_prev: FormState, formData: FormData): Promise<FormState> {
  const name = clip(str(formData, "name"), 80);
  const email = str(formData, "email").toLowerCase();
  const subject = clip(str(formData, "subject"), 140);
  const message = clip(str(formData, "message"), 4000);
  if (name.length < 2) return { error: "Please leave your name." };
  if (!isEmail(email)) return { error: "Enter a valid email so a person can reply." };
  if (subject.length < 3) return { error: "Add a subject." };
  if (message.length < 10) return { error: "Write a few sentences so we know how to help." };

  await prisma.contactMessage.create({ data: { name, email, subject, message, status: "NEW" } });
  await audit(null, "create", "ContactMessage", null, subject);
  noticeRedirect("/contact", "Message received. A person will read it from the admin inbox.");
}
