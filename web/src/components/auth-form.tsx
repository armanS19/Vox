"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const supabase = getSupabase();
  if (!supabase) {
    return (
      <p className="rounded-md border border-line bg-slate p-4 text-sm text-muted">
        Accounts aren’t configured yet: this deployment is missing its
        Supabase keys. The <Link href="/demo" className="text-signal underline">demo</Link>{" "}
        works without one.
      </p>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);

    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { business_name: businessName } },
      });
      setBusy(false);
      if (error) return setError(error.message);
      if (!data.session) {
        return setNotice(
          "Check your inbox — confirm your email, then log in here.",
        );
      }
      router.push("/dashboard");
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      setBusy(false);
      if (error) return setError(error.message);
      router.push("/dashboard");
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {mode === "signup" && (
        <Field
          label="Business name"
          type="text"
          value={businessName}
          onChange={setBusinessName}
          placeholder="Reed Plumbing Co."
          required
        />
      )}
      <Field
        label="Email"
        type="email"
        value={email}
        onChange={setEmail}
        placeholder="you@business.com"
        required
      />
      <Field
        label="Password"
        type="password"
        value={password}
        onChange={setPassword}
        placeholder="at least 6 characters"
        required
      />
      {error && <p className="text-sm text-alert">{error}</p>}
      {notice && <p className="text-sm text-wire">{notice}</p>}
      <button
        type="submit"
        disabled={busy}
        className="inline-flex h-11 w-full items-center justify-center rounded-md bg-signal px-4 text-sm font-medium text-ink transition-colors hover:bg-signal-bright disabled:pointer-events-none disabled:opacity-40"
      >
        {busy
          ? "Working…"
          : mode === "signup"
            ? "Create account"
            : "Log in"}
      </button>
      <p className="text-sm text-muted">
        {mode === "signup" ? (
          <>
            Already set up?{" "}
            <Link href="/login" className="text-signal hover:underline">
              Log in
            </Link>
          </>
        ) : (
          <>
            New to Vox?{" "}
            <Link href="/signup" className="text-signal hover:underline">
              Create an account
            </Link>
          </>
        )}
      </p>
    </form>
  );
}

function Field({
  label,
  type,
  value,
  onChange,
  placeholder,
  required,
}: {
  label: string;
  type: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm text-bone">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        minLength={type === "password" ? 6 : undefined}
        className="h-11 w-full rounded-md border border-line bg-ink px-3 text-sm text-bone placeholder:text-muted/60 focus:border-signal focus:outline-none"
      />
    </label>
  );
}
