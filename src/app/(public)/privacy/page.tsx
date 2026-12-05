import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy", description: "What Memory Agent stores, and what it does not send." };

export default function PrivacyPage() {
  return (
    <article className="mx-auto grid max-w-3xl gap-4 px-4 py-14">
      <p className="eyebrow">Privacy</p>
      <h1 className="text-5xl tracking-tight">What this workspace keeps</h1>
      <p>
        Memory Agent stores accounts, notes, memories, collections, tags, saved searches, contact messages, and an audit log in a SQLite file on the machine that runs it. Passwords are hashed with bcrypt. The session is an httpOnly cookie signed with JWT. The cookie is not readable by page scripts.
      </p>
      <p>
        Search runs inside that database. There is no vector service and no third-party language API. A digest preference can be saved on your profile. This installation does not send email, so the preference is stored and nothing else happens.
      </p>
      <p>
        Contact messages include the name, email, subject, and note you submit. An admin or staff member can read them, mark them, or delete them. Do not send secrets you would not want in that inbox.
      </p>
      <p>
        You may export notes as CSV if your role includes that permission. Deleting your account, which only an admin can do, removes your notes, memories, collections, recalls, and notifications.
      </p>
    </article>
  );
}
