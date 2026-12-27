// Datos públicos de tu proyecto de Supabase (Project Settings → API).
// La "anon key" está pensada para ir en la web: lo que protege los datos son las reglas (RLS) de supabase/schema.sql.
// Si están vacíos, la app funciona sin cuentas, guardando todo solo en el móvil.
export const SUPABASE_URL: string = import.meta.env.VITE_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY: string = import.meta.env.VITE_SUPABASE_ANON_KEY ?? "";
