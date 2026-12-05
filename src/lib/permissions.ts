export const PERMISSIONS = [
  { key: "app.access", description: "Open the personal workspace" },
  { key: "admin.access", description: "Open the admin console" },
  { key: "notes.read", description: "Read notes" },
  { key: "notes.write", description: "Create and edit notes" },
  { key: "notes.delete", description: "Delete notes" },
  { key: "memories.read", description: "Read memories" },
  { key: "memories.write", description: "Create and edit memories" },
  { key: "memories.delete", description: "Delete memories" },
  { key: "collections.write", description: "Create, edit, and delete collections" },
  { key: "users.read", description: "Read user accounts" },
  { key: "users.write", description: "Create and edit user accounts" },
  { key: "users.delete", description: "Delete user accounts" },
  { key: "roles.read", description: "Read roles and permissions" },
  { key: "roles.write", description: "Create and edit roles" },
  { key: "settings.write", description: "Edit workspace settings" },
  { key: "jobs.read", description: "Read the job queue" },
  { key: "jobs.run", description: "Enqueue and run jobs" },
  { key: "blog.write", description: "Edit blog posts" },
  { key: "audit.read", description: "Read the audit log" },
  { key: "audit.write", description: "Add or remove audit entries" },
  { key: "notifications.write", description: "Send and edit notifications" },
  { key: "export.notes", description: "Export notes as CSV" },
  { key: "media.write", description: "Edit media records" },
  { key: "testimonials.write", description: "Edit testimonials" },
  { key: "pricing.write", description: "Edit pricing plans" },
  { key: "contacts.read", description: "Read contact messages" },
  { key: "recalls.read", description: "Read saved recalls" },
] as const;

export type PermissionKey = (typeof PERMISSIONS)[number]["key"];

const ALL = PERMISSIONS.map((item) => item.key);

export const ROLE_GRANTS: Record<"ADMIN" | "STAFF" | "USER", PermissionKey[]> = {
  ADMIN: ALL,
  STAFF: ALL.filter((key) => key !== "roles.write" && key !== "users.delete"),
  USER: [
    "app.access",
    "notes.read",
    "notes.write",
    "notes.delete",
    "memories.read",
    "memories.write",
    "memories.delete",
    "collections.write",
  ],
};

export const SYSTEM_ROLES = ["ADMIN", "STAFF", "USER"] as const;
