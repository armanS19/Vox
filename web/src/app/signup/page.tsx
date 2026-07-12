import type { Metadata } from "next";
import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Create an account — Vox" };

export default function SignupPage() {
  return (
    <>
      <Nav />
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-16 sm:px-6">
        <h1 className="font-display text-3xl font-medium">
          Create an account
        </h1>
        <p className="mt-2 text-sm text-muted">
          One owner, one business, free while you try it out.
        </p>
        <div className="mt-8">
          <AuthForm mode="signup" />
        </div>
      </main>
      <Footer />
    </>
  );
}
