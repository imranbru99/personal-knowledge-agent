import Link from "next/link";

export default function Missing() {
  return (
    <div className="grid max-w-xl gap-3">
      <h1 className="text-4xl">Not in this library</h1>
      <p className="text-muted">That note, memory, or collection is not yours, or it does not exist.</p>
      <Link className="btn btn-primary w-fit" href="/app">Dashboard</Link>
    </div>
  );
}
