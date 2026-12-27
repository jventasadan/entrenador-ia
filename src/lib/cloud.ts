import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./config";
import type { AppState } from "./types";

export const cloudEnabled = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

let client: SupabaseClient | null = null;
export function supabase(): SupabaseClient {
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
  }
  return client;
}

/** Traduce los errores de Supabase a mensajes claros. */
export function friendlyError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "Correo o contraseña incorrectos.";
  if (m.includes("already registered") || m.includes("already been registered")) return "Ya existe una cuenta con ese correo. Prueba a entrar.";
  if (m.includes("email not confirmed")) return "Tu correo aún no está confirmado.";
  if (m.includes("password should be") || m.includes("weak")) return "La contraseña es demasiado débil. Usa al menos 8 caracteres.";
  if (m.includes("rate limit") || m.includes("too many")) return "Demasiados intentos. Espera unos minutos y vuelve a probar.";
  if (m.includes("valid email") || m.includes("invalid email")) return "Revisa el correo: no parece válido.";
  if (m.includes("failed to fetch") || m.includes("network")) return "No hay conexión. Revisa internet e inténtalo de nuevo.";
  return "Ha ocurrido un error. Inténtalo de nuevo.";
}

export async function isApproved(userId: string): Promise<boolean> {
  const { data, error } = await supabase().from("profiles").select("approved").eq("id", userId).maybeSingle();
  if (error) throw error;
  return Boolean(data?.approved);
}

export async function pullState(userId: string): Promise<AppState | null> {
  const { data, error } = await supabase().from("app_data").select("data").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return (data?.data as AppState | undefined) ?? null;
}

export async function pushState(userId: string, state: AppState) {
  const { error } = await supabase()
    .from("app_data")
    .upsert({ user_id: userId, data: state, updated_at: new Date().toISOString() });
  if (error) throw error;
}
