"use server";

import { hash } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import { hasPermission, requirePermission } from "@/lib/actor";
import type { FormState } from "@/lib/forms";
import { errorRedirect, noticeRedirect } from "@/lib/http";
import { enqueueMemoryIndex, processPendingJobs } from "@/lib/jobs";
import { recallForUser } from "@/lib/recall";
import { PROTECTED_SETTINGS, recallEnabled } from "@/lib/settings";
import { syncNoteTags } from "@/lib/tags";
import { TIMEZONES } from "@/lib/site";
import { SYSTEM_ROLES } from "@/lib/permissions";
import {
  checked,
  clip,
  dateOnly,
  importanceOf,
  isEmail,
  keywordsOf,
  parseTagList,
  roleNameOf,
  slugify,
  str,
} from "@/lib/text";

function isSystemRole(name: string) {
  return SYSTEM_ROLES.includes(name as (typeof SYSTEM_ROLES)[number]);
}

async function targetUser(userId: string) {
  if (!userId) return null;
  return prisma.user.findUnique({ where: { id: userId }, include: { role: true } });
}

export async function createUser(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("users.write", "/admin/users");
  const name = clip(str(formData, "name"), 80);
  const email = str(formData, "email").toLowerCase();
  const password = str(formData, "password");
  const bio = clip(str(formData, "bio"), 500);
  if (name.length < 2) return { error: "Name is required." };
  if (!isEmail(email)) return { error: "Enter a valid email." };
  if (password.length < 8) return { error: "Use at least 8 characters for the password." };
  if (await prisma.user.findUnique({ where: { email } })) return { error: "That email is already in use." };

  let roleId = str(formData, "roleId");
  if (!hasPermission(actor, "roles.write")) {
    const userRole = await prisma.role.findUnique({ where: { name: "USER" } });
    if (!userRole) return { error: "The user role is missing." };
    roleId = userRole.id;
  }
  const role = await prisma.role.findUnique({ where: { id: roleId } });
  if (!role) return { error: "Choose a role." };

  const user = await prisma.user.create({
    data: { name, email, bio, passwordHash: await hash(password, 10), roleId: role.id },
  });
  await audit(actor.id, "create", "User", user.id, email);
  noticeRedirect("/admin/users", "Account created.");
}

export async function updateUser(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("users.write", "/admin/users");
  const id = str(formData, "id");
  const user = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!user) return { error: "Account not found." };
  const name = clip(str(formData, "name"), 80);
  const email = str(formData, "email").toLowerCase();
  const bio = clip(str(formData, "bio"), 500);
  const timezone = str(formData, "timezone");
  const password = str(formData, "password");
  if (name.length < 2) return { error: "Name is required." };
  if (!isEmail(email)) return { error: "Enter a valid email." };
  if (!TIMEZONES.includes(timezone as (typeof TIMEZONES)[number])) return { error: "Choose a timezone." };
  const clash = await prisma.user.findFirst({ where: { email, NOT: { id } } });
  if (clash) return { error: "That email is already in use." };
  if (password && password.length < 8) return { error: "A new password needs at least 8 characters." };

  let roleId = user.roleId;
  const requestedRole = str(formData, "roleId");
  if (requestedRole && requestedRole !== user.roleId) {
    if (!hasPermission(actor, "roles.write")) return { error: "Staff cannot change roles." };
    const role = await prisma.role.findUnique({ where: { id: requestedRole } });
    if (!role) return { error: "Choose a role." };
    if (user.role.name === "ADMIN" && role.name !== "ADMIN") {
      const admins = await prisma.user.count({ where: { role: { name: "ADMIN" } } });
      if (admins <= 1) return { error: "Keep at least one admin account." };
    }
    roleId = role.id;
  }

  await prisma.user.update({
    where: { id },
    data: {
      name,
      email,
      bio,
      timezone,
      digestEnabled: checked(formData, "digestEnabled"),
      roleId,
      ...(password ? { passwordHash: await hash(password, 10) } : {}),
    },
  });
  await audit(actor.id, "update", "User", id, email);
  noticeRedirect(`/admin/users/${id}`, "Account saved.");
}

export async function deleteUser(formData: FormData) {
  const actor = await requirePermission("users.delete", "/admin/users");
  const id = str(formData, "id");
  if (id === actor.id) errorRedirect("/admin/users", "You cannot delete your own account.");
  const user = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!user) errorRedirect("/admin/users", "Account not found.");
  if (user.role.name === "ADMIN") {
    const admins = await prisma.user.count({ where: { role: { name: "ADMIN" } } });
    if (admins <= 1) errorRedirect("/admin/users", "Keep at least one admin account.");
  }
  await prisma.user.delete({ where: { id } });
  await audit(actor.id, "delete", "User", id, user.email);
  noticeRedirect("/admin/users", "Account deleted.");
}

export async function createRole(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("roles.write", "/admin/roles");
  const name = roleNameOf(str(formData, "name"));
  const description = clip(str(formData, "description"), 400);
  if (!name) return { error: "Role name is required." };
  if (await prisma.role.findUnique({ where: { name } })) return { error: "That role name is already in use." };
  const permissionIds = formData.getAll("permission").map(String);
  const permissions = await prisma.permission.findMany({ where: { id: { in: permissionIds } } });
  if (permissions.length === 0) return { error: "Choose at least one permission." };
  const role = await prisma.role.create({ data: { name, description } });
  await prisma.rolePermission.createMany({
    data: permissions.map((permission) => ({ roleId: role.id, permissionId: permission.id })),
  });
  await audit(actor.id, "create", "Role", role.id, name);
  noticeRedirect("/admin/roles", "Role created.");
}

export async function updateRole(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("roles.write", "/admin/roles");
  const id = str(formData, "id");
  const role = await prisma.role.findUnique({ where: { id } });
  if (!role) return { error: "Role not found." };
  const description = clip(str(formData, "description"), 400);
  const permissions = await prisma.permission.findMany({
    where: { id: { in: formData.getAll("permission").map(String) } },
  });
  if (permissions.length === 0) return { error: "Choose at least one permission." };
  const keys = new Set(permissions.map((permission) => permission.key));
  if (role.name === "ADMIN" && !keys.has("admin.access")) {
    return { error: "The admin role must keep admin access." };
  }
  if (isSystemRole(role.name) && !keys.has("app.access")) {
    return { error: "System roles must keep workspace access." };
  }
  let name = role.name;
  if (!isSystemRole(role.name)) {
    name = roleNameOf(str(formData, "name"));
    if (!name) return { error: "Role name is required." };
    const clash = await prisma.role.findFirst({ where: { name, NOT: { id } } });
    if (clash) return { error: "That role name is already in use." };
  }
  await prisma.$transaction([
    prisma.role.update({ where: { id }, data: { name, description } }),
    prisma.rolePermission.deleteMany({ where: { roleId: id } }),
    prisma.rolePermission.createMany({
      data: permissions.map((permission) => ({ roleId: id, permissionId: permission.id })),
    }),
  ]);
  await audit(actor.id, "update", "Role", id, name);
  noticeRedirect(`/admin/roles/${id}`, "Role saved.");
}

export async function deleteRole(formData: FormData) {
  const actor = await requirePermission("roles.write", "/admin/roles");
  const id = str(formData, "id");
  const role = await prisma.role.findUnique({ where: { id } });
  if (!role) errorRedirect("/admin/roles", "Role not found.");
  if (isSystemRole(role.name)) errorRedirect("/admin/roles", "System roles stay in place.");
  const users = await prisma.user.count({ where: { roleId: id } });
  if (users > 0) errorRedirect("/admin/roles", "Move people off this role before deleting it.");
  await prisma.role.delete({ where: { id } });
  await audit(actor.id, "delete", "Role", id, role.name);
  noticeRedirect("/admin/roles", "Role deleted.");
}

export async function adminSaveNote(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("notes.write", "/admin/notes");
  const id = str(formData, "id");
  const title = clip(str(formData, "title"), 160);
  const body = clip(str(formData, "body"), 20000);
  if (!title || !body) return { error: "Title and body are both required." };
  const owner = await targetUser(str(formData, "userId"));
  if (!owner) return { error: "Choose the person who owns this note." };
  const collectionId = str(formData, "collectionId");
  if (collectionId) {
    const collection = await prisma.collection.findFirst({ where: { id: collectionId, userId: owner.id } });
    if (!collection) return { error: "That collection belongs to someone else." };
  }
  const data = {
    title,
    body,
    pinned: checked(formData, "pinned"),
    collectionId: collectionId || null,
    userId: owner.id,
  };
  const note = id
    ? await prisma.note.update({ where: { id }, data })
    : await prisma.note.create({ data });
  await syncNoteTags(note.id, parseTagList(str(formData, "tags")));
  await audit(actor.id, id ? "update" : "create", "Note", note.id, title);
  noticeRedirect(`/admin/notes/${note.id}`, "Note saved.");
}

export async function adminDeleteNote(formData: FormData) {
  const actor = await requirePermission("notes.delete", "/admin/notes");
  const id = str(formData, "id");
  const note = await prisma.note.findUnique({ where: { id } });
  if (!note) errorRedirect("/admin/notes", "Note not found.");
  await prisma.note.delete({ where: { id } });
  await audit(actor.id, "delete", "Note", id, note.title);
  noticeRedirect("/admin/notes", "Note deleted.");
}

export async function adminEnqueueNote(formData: FormData) {
  const actor = await requirePermission("jobs.run", "/admin/notes");
  const id = str(formData, "id");
  const note = await prisma.note.findUnique({ where: { id } });
  if (!note) errorRedirect("/admin/notes", "Note not found.");
  await enqueueMemoryIndex(note.id, actor.id);
  await audit(actor.id, "enqueue", "Job", note.id, "MEMORY_INDEX");
  noticeRedirect(`/admin/notes/${note.id}`, "MEMORY_INDEX job queued.");
}

export async function adminSaveMemory(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("memories.write", "/admin/memories");
  const id = str(formData, "id");
  const title = clip(str(formData, "title"), 160);
  const content = clip(str(formData, "content"), 20000);
  const source = clip(str(formData, "source"), 160);
  const happenedOn = dateOnly(str(formData, "happenedOn"));
  const importance = importanceOf(str(formData, "importance"));
  const owner = await targetUser(str(formData, "userId"));
  if (!title || !content) return { error: "Title and content are both required." };
  if (!happenedOn) return { error: "Choose the day this happened." };
  if (!importance) return { error: "Importance must be from 1 to 5." };
  if (!owner) return { error: "Choose the person who owns this memory." };
  const data = { title, content, source, happenedOn, importance, userId: owner.id };
  const memory = id
    ? await prisma.memory.update({ where: { id }, data })
    : await prisma.memory.create({ data });
  await audit(actor.id, id ? "update" : "create", "Memory", memory.id, title);
  noticeRedirect(`/admin/memories/${memory.id}`, "Memory saved.");
}

export async function adminDeleteMemory(formData: FormData) {
  const actor = await requirePermission("memories.delete", "/admin/memories");
  const id = str(formData, "id");
  const memory = await prisma.memory.findUnique({ where: { id } });
  if (!memory) errorRedirect("/admin/memories", "Memory not found.");
  await prisma.memory.delete({ where: { id } });
  await audit(actor.id, "delete", "Memory", id, memory.title);
  noticeRedirect("/admin/memories", "Memory deleted.");
}

export async function adminSaveCollection(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("collections.write", "/admin/collections");
  const id = str(formData, "id");
  const name = clip(str(formData, "name"), 80);
  const description = clip(str(formData, "description"), 500);
  const owner = await targetUser(str(formData, "userId"));
  if (!name) return { error: "A collection needs a name." };
  if (!owner) return { error: "Choose an owner." };
  const clash = await prisma.collection.findFirst({
    where: { userId: owner.id, name, ...(id ? { NOT: { id } } : {}) },
  });
  if (clash) return { error: "That person already has a collection with this name." };
  const data = { name, description, userId: owner.id };
  const collection = id
    ? await prisma.collection.update({ where: { id }, data })
    : await prisma.collection.create({ data });
  await audit(actor.id, id ? "update" : "create", "Collection", collection.id, name);
  noticeRedirect(`/admin/collections/${collection.id}`, "Collection saved.");
}

export async function adminDeleteCollection(formData: FormData) {
  const actor = await requirePermission("collections.write", "/admin/collections");
  const id = str(formData, "id");
  const collection = await prisma.collection.findUnique({ where: { id } });
  if (!collection) errorRedirect("/admin/collections", "Collection not found.");
  await prisma.collection.delete({ where: { id } });
  await audit(actor.id, "delete", "Collection", id, collection.name);
  noticeRedirect("/admin/collections", "Collection deleted. Notes were kept.");
}

export async function createTag(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("notes.write", "/admin/tags");
  const name = parseTagList(str(formData, "name"))[0];
  if (!name) return { error: "Enter a tag name." };
  if (await prisma.tag.findUnique({ where: { name } })) return { error: "That tag already exists." };
  const tag = await prisma.tag.create({ data: { name } });
  await audit(actor.id, "create", "Tag", tag.id, name);
  noticeRedirect("/admin/tags", "Tag created.");
}

export async function updateTag(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("notes.write", "/admin/tags");
  const id = str(formData, "id");
  const name = parseTagList(str(formData, "name"))[0];
  if (!name) return { error: "Enter a tag name." };
  const clash = await prisma.tag.findFirst({ where: { name, NOT: { id } } });
  if (clash) return { error: "That tag already exists." };
  await prisma.tag.update({ where: { id }, data: { name } });
  await audit(actor.id, "update", "Tag", id, name);
  noticeRedirect("/admin/tags", "Tag renamed.");
}

export async function deleteTag(formData: FormData) {
  const actor = await requirePermission("notes.write", "/admin/tags");
  const id = str(formData, "id");
  const tag = await prisma.tag.findUnique({ where: { id } });
  if (!tag) errorRedirect("/admin/tags", "Tag not found.");
  await prisma.tag.delete({ where: { id } });
  await audit(actor.id, "delete", "Tag", id, tag.name);
  noticeRedirect("/admin/tags", "Tag deleted.");
}

export async function adminCreateRecall(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("recalls.read", "/admin/recalls");
  if (!(await recallEnabled())) return { error: "Recall is turned off. Enable recallEnabled in settings first." };
  const owner = await targetUser(str(formData, "userId"));
  const query = clip(str(formData, "query"), 200);
  if (!owner) return { error: "Choose a person." };
  if (keywordsOf(query).length === 0) return { error: "Use at least one word of two letters or more." };
  const { hits } = await recallForUser(owner.id, query);
  const recall = await prisma.recallQuery.create({
    data: { query, userId: owner.id, resultCount: hits.length },
  });
  await audit(actor.id, "create", "RecallQuery", recall.id, query);
  noticeRedirect("/admin/recalls", `Recall saved with ${hits.length} matches.`);
}

export async function deleteRecall(formData: FormData) {
  const actor = await requirePermission("recalls.read", "/admin/recalls");
  const id = str(formData, "id");
  const recall = await prisma.recallQuery.findUnique({ where: { id } });
  if (!recall) errorRedirect("/admin/recalls", "Recall not found.");
  await prisma.recallQuery.delete({ where: { id } });
  await audit(actor.id, "delete", "RecallQuery", id, recall.query);
  noticeRedirect("/admin/recalls", "Recall deleted.");
}

export async function createNotification(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("notifications.write", "/admin/notifications");
  const title = clip(str(formData, "title"), 140);
  const body = clip(str(formData, "body"), 2000);
  if (!title || !body) return { error: "Title and message are both required." };
  if (checked(formData, "everyone")) {
    const users = await prisma.user.findMany({ select: { id: true } });
    await prisma.notification.createMany({
      data: users.map((user) => ({ userId: user.id, title, body })),
    });
    await audit(actor.id, "create", "Notification", null, `everyone: ${title}`);
    noticeRedirect("/admin/notifications", "Notification sent to every account.");
  }
  const owner = await targetUser(str(formData, "userId"));
  if (!owner) return { error: "Choose a recipient, or send it to everyone." };
  const note = await prisma.notification.create({ data: { userId: owner.id, title, body } });
  await audit(actor.id, "create", "Notification", note.id, title);
  noticeRedirect("/admin/notifications", "Notification sent.");
}

export async function updateNotification(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("notifications.write", "/admin/notifications");
  const id = str(formData, "id");
  const title = clip(str(formData, "title"), 140);
  const body = clip(str(formData, "body"), 2000);
  if (!title || !body) return { error: "Title and message are both required." };
  await prisma.notification.update({
    where: { id },
    data: { title, body, read: checked(formData, "read") },
  });
  await audit(actor.id, "update", "Notification", id, title);
  noticeRedirect("/admin/notifications", "Notification updated.");
}

export async function deleteNotification(formData: FormData) {
  const actor = await requirePermission("notifications.write", "/admin/notifications");
  const id = str(formData, "id");
  await prisma.notification.delete({ where: { id } });
  await audit(actor.id, "delete", "Notification", id);
  noticeRedirect("/admin/notifications", "Notification deleted.");
}

export async function createAudit(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("audit.write", "/admin/audit");
  const actionName = clip(str(formData, "actionName"), 40);
  const entity = clip(str(formData, "entity"), 40);
  const meta = clip(str(formData, "meta"), 500);
  if (!actionName || !entity) return { error: "Action and entity are required." };
  await audit(actor.id, actionName, entity, null, meta);
  noticeRedirect("/admin/audit", "Audit note recorded.");
}

export async function deleteAudit(formData: FormData) {
  const actor = await requirePermission("audit.write", "/admin/audit");
  const id = str(formData, "id");
  await prisma.auditLog.delete({ where: { id } });
  await audit(actor.id, "delete", "AuditLog", id);
  noticeRedirect("/admin/audit", "Audit entry removed.");
}

export async function saveSetting(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("settings.write", "/admin/settings");
  const key = clip(str(formData, "key"), 60).replace(/\s+/g, "");
  let value = clip(str(formData, "value"), 2000);
  if (!/^[a-zA-Z][a-zA-Z0-9._-]*$/.test(key)) return { error: "Use a key such as recallEnabled." };
  if (key === "recallEnabled") value = ["true", "1", "yes", "on"].includes(value.toLowerCase()) ? "true" : "false";
  await prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
  await audit(actor.id, "update", "Setting", key, value);
  noticeRedirect("/admin/settings", "Setting saved.");
}

export async function deleteSetting(formData: FormData) {
  const actor = await requirePermission("settings.write", "/admin/settings");
  const key = str(formData, "key");
  if (PROTECTED_SETTINGS.includes(key as (typeof PROTECTED_SETTINGS)[number])) {
    errorRedirect("/admin/settings", "That setting can be edited, not removed.");
  }
  await prisma.setting.delete({ where: { key } });
  await audit(actor.id, "delete", "Setting", key);
  noticeRedirect("/admin/settings", "Setting removed.");
}

export async function runJobs() {
  const actor = await requirePermission("jobs.run", "/admin/jobs");
  const result = await processPendingJobs();
  await audit(actor.id, "run", "Job", null, `${result.done} done, ${result.failed} failed`);
  noticeRedirect(
    "/admin/jobs",
    `Processed ${result.processed} job(s): ${result.done} done, ${result.failed} failed.`,
  );
}

export async function enqueueUnindexed() {
  const actor = await requirePermission("jobs.run", "/admin/jobs");
  const notes = await prisma.note.findMany({ where: { indexedAt: null }, select: { id: true } });
  let created = 0;
  for (const note of notes) {
    const before = await prisma.job.count({ where: { type: "MEMORY_INDEX", status: { in: ["PENDING", "RUNNING"] } } });
    await enqueueMemoryIndex(note.id, actor.id);
    const after = await prisma.job.count({ where: { type: "MEMORY_INDEX", status: { in: ["PENDING", "RUNNING"] } } });
    if (after > before) created += 1;
  }
  await audit(actor.id, "enqueue", "Job", null, `${created} MEMORY_INDEX`);
  noticeRedirect("/admin/jobs", `Queued ${created} indexing job(s).`);
}

export async function retryJob(formData: FormData) {
  const actor = await requirePermission("jobs.run", "/admin/jobs");
  const id = str(formData, "id");
  const job = await prisma.job.findUnique({ where: { id } });
  if (!job || job.status !== "FAILED") errorRedirect("/admin/jobs", "Only a failed job can be retried.");
  await prisma.job.update({
    where: { id },
    data: { status: "PENDING", lastError: "", finishedAt: null, startedAt: null },
  });
  await audit(actor.id, "retry", "Job", id, job.type);
  noticeRedirect("/admin/jobs", "Job returned to the queue.");
}

export async function deleteJob(formData: FormData) {
  const actor = await requirePermission("jobs.run", "/admin/jobs");
  const id = str(formData, "id");
  const job = await prisma.job.findUnique({ where: { id } });
  if (!job) errorRedirect("/admin/jobs", "Job not found.");
  if (job.status === "RUNNING") errorRedirect("/admin/jobs", "Wait for a running job to finish.");
  await prisma.job.delete({ where: { id } });
  await audit(actor.id, "delete", "Job", id, job.type);
  noticeRedirect("/admin/jobs", "Job removed.");
}

async function uniqueSlug(title: string, requested: string, ignoreId?: string) {
  const base = slugify(requested || title);
  let slug = base;
  let n = 2;
  while (await prisma.blogPost.findFirst({ where: { slug, ...(ignoreId ? { NOT: { id: ignoreId } } : {}) } })) {
    slug = `${base}-${n}`;
    n += 1;
  }
  return slug;
}

export async function savePost(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("blog.write", "/admin/blog");
  const id = str(formData, "id");
  const title = clip(str(formData, "title"), 160);
  const excerpt = clip(str(formData, "excerpt"), 300);
  const content = clip(str(formData, "content"), 20000);
  if (!title || !excerpt || !content) return { error: "Title, excerpt, and content are required." };
  const existing = id ? await prisma.blogPost.findUnique({ where: { id } }) : null;
  const published = checked(formData, "published");
  const slug = await uniqueSlug(title, str(formData, "slug"), id || undefined);
  const data = {
    title,
    excerpt,
    content,
    slug,
    published,
    publishedAt: published ? existing?.publishedAt ?? new Date() : null,
    authorId: actor.id,
  };
  const post = id ? await prisma.blogPost.update({ where: { id }, data }) : await prisma.blogPost.create({ data });
  await audit(actor.id, id ? "update" : "create", "BlogPost", post.id, title);
  noticeRedirect(`/admin/blog/${post.id}`, "Post saved.");
}

export async function deletePost(formData: FormData) {
  const actor = await requirePermission("blog.write", "/admin/blog");
  const id = str(formData, "id");
  const post = await prisma.blogPost.findUnique({ where: { id } });
  if (!post) errorRedirect("/admin/blog", "Post not found.");
  await prisma.blogPost.delete({ where: { id } });
  await audit(actor.id, "delete", "BlogPost", id, post.title);
  noticeRedirect("/admin/blog", "Post deleted.");
}

export async function updateContact(formData: FormData) {
  const actor = await requirePermission("contacts.read", "/admin/contacts");
  const id = str(formData, "id");
  const status = str(formData, "status");
  if (!["NEW", "READ", "ARCHIVED"].includes(status)) errorRedirect("/admin/contacts", "Unknown status.");
  await prisma.contactMessage.update({ where: { id }, data: { status } });
  await audit(actor.id, "update", "ContactMessage", id, status);
  noticeRedirect("/admin/contacts", "Message updated.");
}

export async function deleteContact(formData: FormData) {
  const actor = await requirePermission("contacts.read", "/admin/contacts");
  const id = str(formData, "id");
  await prisma.contactMessage.delete({ where: { id } });
  await audit(actor.id, "delete", "ContactMessage", id);
  noticeRedirect("/admin/contacts", "Message deleted.");
}

export async function saveTestimonial(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("testimonials.write", "/admin/testimonials");
  const id = str(formData, "id");
  const name = clip(str(formData, "name"), 80);
  const role = clip(str(formData, "role"), 80);
  const quote = clip(str(formData, "quote"), 500);
  if (!name || !role || quote.length < 8) return { error: "Name, role, and quote are required." };
  const data = { name, role, quote, published: checked(formData, "published") };
  const row = id
    ? await prisma.testimonial.update({ where: { id }, data })
    : await prisma.testimonial.create({ data });
  await audit(actor.id, id ? "update" : "create", "Testimonial", row.id, name);
  noticeRedirect("/admin/testimonials", "Testimonial saved.");
}

export async function deleteTestimonial(formData: FormData) {
  const actor = await requirePermission("testimonials.write", "/admin/testimonials");
  const id = str(formData, "id");
  await prisma.testimonial.delete({ where: { id } });
  await audit(actor.id, "delete", "Testimonial", id);
  noticeRedirect("/admin/testimonials", "Testimonial deleted.");
}

export async function savePlan(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("pricing.write", "/admin/pricing");
  const id = str(formData, "id");
  const name = clip(str(formData, "name"), 80);
  const priceLabel = clip(str(formData, "priceLabel"), 40);
  const description = clip(str(formData, "description"), 300);
  const features = clip(str(formData, "features"), 2000);
  const sortOrder = Number(str(formData, "sortOrder") || "0");
  if (!name || !priceLabel || !description || !features) return { error: "Fill in the plan, price, description, and features." };
  if (!Number.isFinite(sortOrder)) return { error: "Sort order must be a number." };
  const data = {
    name,
    priceLabel,
    description,
    features,
    sortOrder: Math.round(sortOrder),
    highlighted: checked(formData, "highlighted"),
  };
  const plan = id
    ? await prisma.pricingPlan.update({ where: { id }, data })
    : await prisma.pricingPlan.create({ data });
  await audit(actor.id, id ? "update" : "create", "PricingPlan", plan.id, name);
  noticeRedirect("/admin/pricing", "Plan saved.");
}

export async function deletePlan(formData: FormData) {
  const actor = await requirePermission("pricing.write", "/admin/pricing");
  const id = str(formData, "id");
  await prisma.pricingPlan.delete({ where: { id } });
  await audit(actor.id, "delete", "PricingPlan", id);
  noticeRedirect("/admin/pricing", "Plan deleted.");
}

export async function saveMedia(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("media.write", "/admin/media");
  const id = str(formData, "id");
  const filename = clip(str(formData, "filename"), 120);
  const mimeType = clip(str(formData, "mimeType"), 80);
  const url = clip(str(formData, "url"), 300);
  const alt = clip(str(formData, "alt"), 200);
  if (!filename || !mimeType || !url) return { error: "Filename, type, and URL are required." };
  if (!url.startsWith("/") && !url.startsWith("https://") && !url.startsWith("http://")) {
    return { error: "Use a site path or an http(s) URL." };
  }
  const data = { filename, mimeType, url, alt, userId: actor.id };
  const asset = id
    ? await prisma.mediaAsset.update({ where: { id }, data })
    : await prisma.mediaAsset.create({ data });
  await audit(actor.id, id ? "update" : "create", "MediaAsset", asset.id, filename);
  noticeRedirect("/admin/media", "Media record saved.");
}

export async function deleteMedia(formData: FormData) {
  const actor = await requirePermission("media.write", "/admin/media");
  const id = str(formData, "id");
  await prisma.mediaAsset.delete({ where: { id } });
  await audit(actor.id, "delete", "MediaAsset", id);
  noticeRedirect("/admin/media", "Media record deleted.");
}
