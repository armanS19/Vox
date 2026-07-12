"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase";

/** Client-side session state. `configured` is false when the deployment
 * has no Supabase keys, so pages can show setup guidance instead. */
export function useAuth() {
  const supabase = getSupabase();
  const [loading, setLoading] = useState(supabase !== null);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, [supabase]);

  return { configured: supabase !== null, loading, user, supabase };
}
