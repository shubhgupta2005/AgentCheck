import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = { title: "Create your account — AgentCheck" };

export default function Page() {
  return (
    <main className="mx-auto max-w-sm px-4 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
      <p className="mt-1 mb-6 text-sm text-muted">Save jobs, track applications and pick up where you left off on any device.</p>
      <Suspense>
        <AuthForm mode="signup" />
      </Suspense>
    </main>
  );
}
