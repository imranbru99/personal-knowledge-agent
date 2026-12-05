import Link from "next/link";

export default function MissingAdmin() {
  return (
    <div className="grid max-w-xl gap-3">
      <h1 className="text-4xl">That admin record is gone</h1>
      <p className="text-muted">It may have been deleted, or the address is wrong.</p>
      <Link className="btn btn-primary w-fit" href="/admin">Admin home</Link>
    </div>
  );
}
