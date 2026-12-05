# Memory Agent

Personal Knowledge Base & Memory Agent. A quiet workspace for notes, collections, tags, and memories, with full-text search and a ranked recall you can save.

Search uses SQLite `LIKE` across note titles, bodies, and tags, and across memory titles, content, and sources. Recall ranks the matches:

**score = keyword hits × 10 + importance − age penalty**

Age penalty is one point for every 30 days. Notes use importance 2, or 4 when pinned. Memories use the importance you set (1–5). Note recency is the last edit. Memory recency is the day it happened.

`MEMORY_INDEX` jobs are the seam for a future embedding step. Today the worker sets `indexedAt` on the note. The screens that enqueue `{ "noteId" }` do not need to change when a real embedder replaces that step.

Website: https://imrandev.bd

## Features

- **Notes with a place to live.** Each note has a title, a body, optional collection, tags, and a pin. Pins surface on the dashboard. Tags are shared words, so a later search for “handoff” can find every note that used it.
- **Memories with a date and a weight.** A memory is the moment, not the write-up. You record when it happened, where it came from, and an importance from 1 to 5. Importance is part of the recall score.
- **Search, then recall.** Search matches notes and memories with SQLite LIKE. Recall ranks those matches: keyword hits times 10, plus importance, minus one point for every 30 days of age. Saving the search writes a RecallQuery.
- **A queue, not a promise of magic.** Queue a MEMORY_INDEX job from a note. The worker sets indexedAt. That stamp is the contract a later embedding step can honor. Run it with npm run jobs, or from the admin jobs screen.
- **Roles that mean something.** Admin, staff, and personal accounts are permissions in the database, checked again on every change. The feature flag recallEnabled turns the ranked list on or off without hiding ordinary search.

## Stack

Next.js 15 App Router, TypeScript, Tailwind CSS, ESLint, Prisma, SQLite, bcryptjs, and jose (httpOnly JWT). Permissions live in the database and are checked on every change. Middleware only checks that the session cookie is signed.

No paid APIs. No vector database.

## Setup

```bash
cd apps/personal-knowledge-agent
npm install
npx prisma migrate deploy
npx prisma db seed
npm run build
npm run dev
```

Copy `.env.example` to `.env` if you do not already have one. `DATABASE_URL` is a SQLite file beside the Prisma schema. `JWT_SECRET` must be at least 16 characters.

The seed is safe to run again. It replaces the sample library.

## Accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@memoryagent.test | Admin12345! |
| Staff | staff@memoryagent.test | Staff12345! |
| User | user@memoryagent.test | User12345! |

The user account is Mara Ellison, a fictional operations consultant. Her notes cover two made-up retainers, Northwind Logistics and Harbor & Pine Studio. Lena Cho is the admin. Owen Briggs is staff. Staff can tend the library and the site. Staff cannot change roles or delete users.

## Jobs

```bash
npm run jobs
```

That command processes pending `MEMORY_INDEX` jobs and prints how many finished. The same worker runs from **Admin → Jobs → Run pending jobs**. **Queue unindexed notes** enqueues a job for every note that has no `indexedAt`. A note page can queue one note.

## Routes

Public: `/`, `/about`, `/features`, `/pricing`, `/blog`, `/blog/[slug]`, `/contact`, `/privacy`, `/terms`, `/login`, `/register`.

Workspace: `/app`, `/app/notes`, `/app/notes/new`, `/app/notes/[id]`, `/app/notes/[id]/edit`, `/app/memories`, `/app/memories/new`, `/app/memories/[id]`, `/app/memories/[id]/edit`, `/app/collections`, `/app/collections/[id]`, `/app/search`, `/app/profile`, `/app/settings`.

Admin: `/admin`, `/admin/users`, `/admin/roles`, `/admin/notes`, `/admin/memories`, `/admin/collections`, `/admin/tags`, `/admin/recalls`, `/admin/notifications`, `/admin/audit`, `/admin/jobs`, `/admin/settings`, `/admin/blog`, `/admin/contacts`, `/admin/testimonials`, `/admin/pricing`, `/admin/media`, `/admin/export`. CSV download: `/admin/export/notes`.

Also: `/sitemap.xml`, `/robots.txt`.

## Models

User, Role, Permission, RolePermission, Collection, Note, Tag, NoteTag, Memory, RecallQuery, Notification, AuditLog, MediaAsset, Setting, BlogPost, ContactMessage, Testimonial, PricingPlan, Job.

`recallEnabled` is a setting. When it is false, search still lists matches and the ranked list, including “Save this recall”, stays off.

## Limits worth knowing

- Ranking is keyword overlap, not semantic search.
- The index job stamps `indexedAt`. It does not compute embeddings.
- Digest preference is stored. This app does not send email.
- Pricing buttons create an account. They do not charge a card.
- Media records point at a URL. Two SVG drawings live in `public/media`.
- Audit rows can be deleted by someone with `audit.write`. Their text is not edited in place.
- `recallEnabled`, `siteName`, and `supportEmail` can be edited, not removed.
- Roles named ADMIN, STAFF, and USER cannot be renamed or deleted.
- Tags are shared across the workspace.
- The database is one SQLite file.

## Contact

Imran Ahmed
Email: me@imrandev.bd
GitHub: https://github.com/imranbru99
