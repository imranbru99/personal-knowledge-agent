"use server";

import { compare, hash } from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import { hasPermission, requireActor } from "@/lib/actor";
import type { FormState } from "@/lib/forms";
import { errorRedirect, noticeRedirect } from "@/lib/http";
import { enqueueMemoryIndex } from "@/lib/jobs";
import { recallForUser } from "@/lib/recall";
import { setSessionCookie, signSession } from "@/lib/session";
import { recallEnabled } from "@/lib/settings";
import { syncNoteTags } from "@/lib/tags";
import { TIMEZONES } from "@/lib/site";
import {
  checked,
  clip,
  dateOnly,
  importanceOf,
  isEmail,
  keywordsOf,
  parseTagList,
  str,
} from "@/lib/text";

async function ownCollection(userId: string, collectionId: string) {
  if (!collectionId) return null;
  return prisma.collection.findFirst({ where: { id: collectionId, userId } });
}

export async function createNote(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requireActor();
  if (!hasPermission(actor, "notes.write")) return { error: "You cannot create notes." };
  const title = clip(str(formData, "title"), 160);
  const body = clip(str(formData, "body"), 20000);
  if (!title || !body) return { error: "Title and body are both required." };
  const collection = await ownCollection(actor.id, str(formData, "collectionId"));
  if (str(formData, "collectionId") && !collection) return { error: "Choose one of your collections." };

  const note = await prisma.note.create({
    data: {
      title,
      body,
      pinned: checked(formData, "pinned"),
      collectionId: collection?.id ?? null,
      userId: actor.id,
    },
  });
  await syncNoteTags(note.id, parseTagList(str(formData, "tags")));
  await audit(actor.id, "create", "Note", note.id, title);
  redirect(`/app/notes/${note.id}`);
}

export async function updateNote(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requireActor();
  if (!hasPermission(actor, "notes.write")) return { error: "You cannot edit notes." };
  const id = str(formData, "id");
  const note = await prisma.note.findFirst({ where: { id, userId: actor.id } });
  if (!note) return { error: "That note is not in your library." };
  const title = clip(str(formData, "title"), 160);
  const body = clip(str(formData, "body"), 20000);
  if (!title || !body) return { error: "Title and body are both required." };
  const collection = await ownCollection(actor.id, str(formData, "collectionId"));
  if (str(formData, "collectionId") && !collection) return { error: "Choose one of your collections." };

  await prisma.note.update({
    where: { id },
    data: { title, body, pinned: checked(formData, "pinned"), collectionId: collection?.id ?? null },
  });
  await syncNoteTags(id, parseTagList(str(formData, "tags")));
  await audit(actor.id, "update", "Note", id, title);
  redirect(`/app/notes/${id}`);
}

export async function deleteNote(formData: FormData) {
  const actor = await requireActor();
  if (!hasPermission(actor, "notes.delete")) errorRedirect("/app/notes", "You cannot delete notes.");
  const id = str(formData, "id");
  const note = await prisma.note.findFirst({ where: { id, userId: actor.id } });
  if (!note) errorRedirect("/app/notes", "That note is not in your library.");
  await prisma.note.delete({ where: { id } });
  await audit(actor.id, "delete", "Note", id, note.title);
  noticeRedirect("/app/notes", "Note deleted.");
}

export async function enqueueOwnIndex(formData: FormData) {
  const actor = await requireActor();
  if (!hasPermission(actor, "notes.write")) errorRedirect("/app/notes", "You cannot queue notes.");
  const id = str(formData, "id");
  const note = await prisma.note.findFirst({ where: { id, userId: actor.id } });
  if (!note) errorRedirect("/app/notes", "That note is not in your library.");
  await enqueueMemoryIndex(note.id, actor.id);
  await audit(actor.id, "enqueue", "Job", note.id, "MEMORY_INDEX");
  noticeRedirect(`/app/notes/${note.id}`, "Indexing job queued. Run jobs from admin, or use npm run jobs.");
}

export async function createMemory(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requireActor();
  if (!hasPermission(actor, "memories.write")) return { error: "You cannot create memories." };
  const title = clip(str(formData, "title"), 160);
  const content = clip(str(formData, "content"), 20000);
  const source = clip(str(formData, "source"), 160);
  const happenedOn = dateOnly(str(formData, "happenedOn"));
  const importance = importanceOf(str(formData, "importance"));
  if (!title || !content) return { error: "Title and content are both required." };
  if (!happenedOn) return { error: "Choose the day this happened." };
  if (!importance) return { error: "Importance must be from 1 to 5." };

  const memory = await prisma.memory.create({
    data: { title, content, source, happenedOn, importance, userId: actor.id },
  });
  await audit(actor.id, "create", "Memory", memory.id, title);
  redirect(`/app/memories/${memory.id}`);
}

export async function updateMemory(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requireActor();
  if (!hasPermission(actor, "memories.write")) return { error: "You cannot edit memories." };
  const id = str(formData, "id");
  const memory = await prisma.memory.findFirst({ where: { id, userId: actor.id } });
  if (!memory) return { error: "That memory is not in your library." };
  const title = clip(str(formData, "title"), 160);
  const content = clip(str(formData, "content"), 20000);
  const source = clip(str(formData, "source"), 160);
  const happenedOn = dateOnly(str(formData, "happenedOn"));
  const importance = importanceOf(str(formData, "importance"));
  if (!title || !content) return { error: "Title and content are both required." };
  if (!happenedOn) return { error: "Choose the day this happened." };
  if (!importance) return { error: "Importance must be from 1 to 5." };

  await prisma.memory.update({
    where: { id },
    data: { title, content, source, happenedOn, importance },
  });
  await audit(actor.id, "update", "Memory", id, title);
  redirect(`/app/memories/${id}`);
}

export async function deleteMemory(formData: FormData) {
  const actor = await requireActor();
  if (!hasPermission(actor, "memories.delete")) errorRedirect("/app/memories", "You cannot delete memories.");
  const id = str(formData, "id");
  const memory = await prisma.memory.findFirst({ where: { id, userId: actor.id } });
  if (!memory) errorRedirect("/app/memories", "That memory is not in your library.");
  await prisma.memory.delete({ where: { id } });
  await audit(actor.id, "delete", "Memory", id, memory.title);
  noticeRedirect("/app/memories", "Memory deleted.");
}

export async function createCollection(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requireActor();
  if (!hasPermission(actor, "collections.write")) return { error: "You cannot create collections." };
  const name = clip(str(formData, "name"), 80);
  const description = clip(str(formData, "description"), 500);
  if (!name) return { error: "A collection needs a name." };
  const existing = await prisma.collection.findFirst({ where: { userId: actor.id, name } });
  if (existing) return { error: "You already have a collection with that name." };
  const collection = await prisma.collection.create({
    data: { name, description, userId: actor.id },
  });
  await audit(actor.id, "create", "Collection", collection.id, name);
  redirect(`/app/collections/${collection.id}`);
}

export async function updateCollection(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requireActor();
  if (!hasPermission(actor, "collections.write")) return { error: "You cannot edit collections." };
  const id = str(formData, "id");
  const collection = await prisma.collection.findFirst({ where: { id, userId: actor.id } });
  if (!collection) return { error: "That collection is not yours." };
  const name = clip(str(formData, "name"), 80);
  const description = clip(str(formData, "description"), 500);
  if (!name) return { error: "A collection needs a name." };
  const clash = await prisma.collection.findFirst({
    where: { userId: actor.id, name, NOT: { id } },
  });
  if (clash) return { error: "You already have a collection with that name." };
  await prisma.collection.update({ where: { id }, data: { name, description } });
  await audit(actor.id, "update", "Collection", id, name);
  redirect(`/app/collections/${id}`);
}

export async function deleteCollection(formData: FormData) {
  const actor = await requireActor();
  if (!hasPermission(actor, "collections.write")) {
    errorRedirect("/app/collections", "You cannot delete collections.");
  }
  const id = str(formData, "id");
  const collection = await prisma.collection.findFirst({ where: { id, userId: actor.id } });
  if (!collection) errorRedirect("/app/collections", "That collection is not yours.");
  await prisma.collection.delete({ where: { id } });
  await audit(actor.id, "delete", "Collection", id, collection.name);
  noticeRedirect("/app/collections", "Collection deleted. Its notes stayed in your library.");
}

export async function saveRecall(formData: FormData) {
  const actor = await requireActor();
  const query = clip(str(formData, "query"), 200);
  if (!(await recallEnabled())) {
    errorRedirect(`/app/search?q=${encodeURIComponent(query)}`, "Recall is turned off for this workspace.");
  }
  if (keywordsOf(query).length === 0) {
    errorRedirect("/app/search", "Use at least one word of two letters or more.");
  }
  const { hits } = await recallForUser(actor.id, query);
  await prisma.recallQuery.create({
    data: { query, userId: actor.id, resultCount: hits.length },
  });
  await audit(actor.id, "create", "RecallQuery", null, query);
  noticeRedirect(`/app/search?q=${encodeURIComponent(query)}`, "Recall saved.");
}

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requireActor();
  const name = clip(str(formData, "name"), 80);
  const bio = clip(str(formData, "bio"), 500);
  const email = str(formData, "email").toLowerCase();
  if (name.length < 2) return { error: "Name is required." };
  if (!isEmail(email)) return { error: "Enter a valid email address." };

  if (email !== actor.email) {
    const password = str(formData, "currentPassword");
    const user = await prisma.user.findUnique({ where: { id: actor.id } });
    if (!user || !(await compare(password, user.passwordHash))) {
      return { error: "Enter your current password to change the email." };
    }
    const taken = await prisma.user.findUnique({ where: { email } });
    if (taken) return { error: "That email is already in use." };
  }

  await prisma.user.update({ where: { id: actor.id }, data: { name, bio, email } });
  await setSessionCookie(
    await signSession({ sub: actor.id, email, role: actor.roleName, name }),
  );
  await audit(actor.id, "update", "User", actor.id, "profile");
  noticeRedirect("/app/profile", "Profile saved.");
}

export async function updatePreferences(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requireActor();
  const timezone = str(formData, "timezone");
  if (!TIMEZONES.includes(timezone as (typeof TIMEZONES)[number])) {
    return { error: "Choose a timezone from the list." };
  }
  await prisma.user.update({
    where: { id: actor.id },
    data: { timezone, digestEnabled: checked(formData, "digestEnabled") },
  });
  await audit(actor.id, "update", "User", actor.id, "preferences");
  noticeRedirect("/app/settings", "Settings saved. Digest mail is stored only; this app does not send email.");
}

export async function changePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requireActor();
  const current = str(formData, "currentPassword");
  const next = str(formData, "nextPassword");
  if (next.length < 8) return { error: "Use at least 8 characters." };
  const user = await prisma.user.findUnique({ where: { id: actor.id } });
  if (!user || !(await compare(current, user.passwordHash))) {
    return { error: "The current password does not match." };
  }
  await prisma.user.update({
    where: { id: actor.id },
    data: { passwordHash: await hash(next, 10) },
  });
  await audit(actor.id, "update", "User", actor.id, "password");
  noticeRedirect("/app/settings", "Password updated.");
}

export async function markNotificationRead(formData: FormData) {
  const actor = await requireActor();
  const id = str(formData, "id");
  await prisma.notification.updateMany({
    where: { id, userId: actor.id },
    data: { read: true },
  });
  redirect("/app");
}
