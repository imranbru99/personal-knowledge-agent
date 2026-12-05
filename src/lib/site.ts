export const siteName = "Memory Agent";

export const siteDescription =
  "A personal memory system for notes, collections, and the moments worth keeping. Search by the words you remember, then rank what comes back.";

export function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
}

export const TIMEZONES = [
  "America/Los_Angeles",
  "America/Denver",
  "America/Chicago",
  "America/New_York",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Dhaka",
  "Asia/Singapore",
  "Australia/Sydney",
  "UTC",
] as const;
