import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type TicketRow = {
  id: string;
  business_id: string;
  transcript: string;
  intent: string | null;
  urgency: number | null;
  caller_name: string | null;
  caller_number: string | null;
  summary: string | null;
  audio_url: string | null;
  callback_audio_url: string | null;
  status: "new" | "acknowledged" | "resolved";
  created_at: string;
  // telephony fields; absent on rows created before migration 0003
  source?: "demo" | "phone" | null;
  call_sid?: string | null;
};

export type BusinessRow = {
  id: string;
  name: string;
};

let client: SupabaseClient | null | undefined;

/** Browser Supabase client, or null when the project isn't configured —
 * callers show a setup notice instead of crashing. */
export function getSupabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  client = url && key ? createClient(url, key) : null;
  return client;
}

/** The signed-in owner's business, created on first visit from the name
 * captured at signup. Returns null when signed out or unconfigured. */
export async function ensureBusiness(): Promise<BusinessRow | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: existing } = await supabase
    .from("businesses")
    .select("id, name")
    .eq("owner_id", user.id)
    .limit(1);
  if (existing && existing.length > 0) return existing[0] as BusinessRow;

  const name =
    (user.user_metadata?.business_name as string | undefined) ?? "My business";
  const { data: created, error } = await supabase
    .from("businesses")
    .insert({ owner_id: user.id, name })
    .select("id, name")
    .single();
  if (error) return null;
  return created as BusinessRow;
}
