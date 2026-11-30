import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return Response.json({ message: "Missing authorization" }, { status: 401 });

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const adminClient = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: { user }, error: userError } = await userClient.auth.getUser();
  if (userError || !user) return Response.json({ message: "Unauthorized" }, { status: 401 });

  let body: { confirmation?: string };
  try { body = await req.json(); } catch { return Response.json({ message: "Invalid JSON" }, { status: 400 }); }
  if (body.confirmation !== "DELETE") return Response.json({ message: "Confirmation required" }, { status: 400 });

  // Admin deletion is server-side only. Related rows/storage cleanup must be designed
  // with the actual FK and retention policy before enabling this in production.
  const { error } = await adminClient.auth.admin.deleteUser(user.id);
  if (error) return Response.json({ message: error.message }, { status: 400 });
  return Response.json({ deleted: true });
});
