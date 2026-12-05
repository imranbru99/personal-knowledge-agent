import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="mx-auto grid max-w-xl flex-1 content-center gap-4 px-4 py-20">
      <p className="eyebrow">404</p>
      <h1 className="text-5xl">That page is not in the library.</h1>
      <p className="text-muted">The address does not match a public page, a note, or an admin screen.</p>
      <Link className="btn btn-primary w-fit" href="/">
        Back home
      </Link>
    </main>
  );
}
