import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-4 py-20 text-center">
      <p className="text-sm font-medium text-accent">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">This page doesn&apos;t exist</h1>
      <p className="mt-2 text-muted">It may have moved, or the link is wrong.</p>
      <Link href="/" className="mt-6 inline-block rounded-lg bg-foreground px-4 py-2 font-medium text-background">
        Browse jobs
      </Link>
    </main>
  );
}
