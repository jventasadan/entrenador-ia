// Edge Function de Supabase: te manda un correo cuando alguien se registra.
// Usa Resend (https://resend.com). Secretos necesarios: RESEND_API_KEY (y opcional ADMIN_EMAIL).
Deno.serve(async (req) => {
  try {
    const { email, created_at } = await req.json();
    const apiKey = Deno.env.get("RESEND_API_KEY");
    const to = Deno.env.get("ADMIN_EMAIL") ?? "J.ventas.adan@gmail.com";
    if (!apiKey || !email) return new Response("faltan datos", { status: 400 });

    const safe = String(email).replace(/[<>&"]/g, "");
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: "Entrenador IA <onboarding@resend.dev>",
        to: [to],
        subject: "Nueva alta pendiente en Entrenador IA",
        html: `<p>Se ha registrado: <b>${safe}</b></p>
               <p>Fecha: ${created_at ?? ""}</p>
               <p>Para darle acceso: Supabase → Table Editor → <b>profiles</b> → marca <b>approved</b> en su fila.</p>`,
      }),
    });
    return new Response(await res.text(), { status: res.ok ? 200 : 502 });
  } catch (e) {
    return new Response(String(e), { status: 500 });
  }
});
