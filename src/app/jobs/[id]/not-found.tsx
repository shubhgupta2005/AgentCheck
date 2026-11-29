import Link from "next/link";

export default function JobNotFound() {
  return (
    <main className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">This job is no longer open</h1>
      <p className="mt-2 text-muted">
        The company took the posting down, or it closed since your link was made. Closed jobs drop out of AgentCheck
        automatically.
      </p>
      <Link href="/" className="mt-6 inline-block rounded-lg bg-foreground px-4 py-2 font-medium text-background">
        See open jobs
      </Link>
    </main>
  );
}
