import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms", description: "How to use this Memory Agent workspace." };

export default function TermsPage() {
  return (
    <article className="mx-auto grid max-w-3xl gap-4 px-4 py-14">
      <p className="eyebrow">Terms</p>
      <h1 className="text-5xl tracking-tight">Use it as a personal library</h1>
      <p>
        Memory Agent is a self-hosted style workspace for notes and memories. You are responsible for the words you store. Do not use it to break into other accounts, to store information you have no right to keep, or to present the sample library as the records of a real client.
      </p>
      <p>
        Accounts are issued by registration or by an admin. Staff may edit library records and site content. Staff may not change roles or delete users. Admins may. Keep at least one admin.
      </p>
      <p>
        Pricing pages describe plans. They do not create a subscription, invoice, or payment obligation. The software is provided as a working application without a warranty that it will meet a regulated record-keeping standard.
      </p>
      <p>
        The recall score is a ranking aid. It is not advice. A high score means the words overlapped and the record is relatively recent or marked important. Read the source note before you act on it.
      </p>
    </article>
  );
}
