import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

/**
 * Client scoped to the caller's own JWT. RLS (spec §5.3) is the real
 * authorization boundary here — every query still runs as "this user",
 * so a bug in route logic can't leak another user's row.
 */
export function userClient(authHeader: string) {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: authHeader }, fetch: fetchSkewRetry },
    auth: { persistSession: false },
  });
}

/**
 * ME404 (design/reliability/ME404.md): a token the auth server has just issued
 * can reach the database API (PostgREST) while that server's clock is behind
 * the auth server's by more than PostgREST's 30 s allowance. PostgREST then
 * refuses it, 401 PGRST303 "JWT issued at future", before running anything,
 * and the route answered 404: a new user's first GET /me failed and the page
 * showed them signed out. Only that refusal is retried, after short waits, so
 * it never repeats a request that ran (a PATCH can't apply twice). Other
 * answers pass through at once, unchanged.
 */
const SKEW_WAITS_MS = [250, 500, 1000, 1500, 2000, 2500]; // 7.75 s in all
async function fetchSkewRetry(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  for (let i = 0; ; i++) {
    const res = await fetch(input, init);
    if (res.status !== 401 || i >= SKEW_WAITS_MS.length) return res;
    const text = await res.clone().text().catch(() => "");
    if (!/issued at future/i.test(text)) return res; // only this PGRST303: an expired token is PGRST303 too, and stays refused
    console.warn(`PostgREST: JWT issued at future; retry ${i + 1} in ${SKEW_WAITS_MS[i]} ms`);
    await new Promise((r) => setTimeout(r, SKEW_WAITS_MS[i]));
  }
}

/**
 * Anon-key client with no caller JWT — for routes reachable by signed-out
 * users (e.g. the feedback form). RLS (spec §5.3-style policies) is the real
 * authorization boundary: this can only do whatever the anon role's policies
 * allow, same as a browser with just the public anon key.
 */
export function anonClient() {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false },
  });
}

/**
 * Service-role client — bypasses RLS. Only for contexts with no user JWT,
 * i.e. the Stripe webhook (§6.3), which must write to an arbitrary user's
 * subscription_plan based on the Stripe customer ID, not the caller's own row.
 */
export function serviceClient() {
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
}

export async function getUserId(authHeader: string | null): Promise<string | null> {
  if (!authHeader) return null;
  const client = userClient(authHeader);
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) return null;
  return data.user.id;
}

/**
 * Release K (design/reliability/RELEASE_K.md): the caller's user id, or why there is none, as its real status.
 * 401 when the sign-in itself is refused (no header; the auth server's 4xx: an expired or invalid token); 503 when the
 * auth server couldn't answer (a 5xx, a dropped connection), which says nothing about the sign-in.
 */
export async function authUser(
  authHeader: string | null,
): Promise<{ userId: string } | { status: 401 | 503; error: string }> {
  if (!authHeader) return { status: 401, error: "Unauthorized" };
  const { data, error } = await userClient(authHeader).auth.getUser();
  if (data?.user) return { userId: data.user.id };
  const st = (error as { status?: number } | null)?.status;
  if (error && (!st || st >= 500)) return { status: 503, error: error.message || "Auth unavailable" };
  return { status: 401, error: error?.message || "Unauthorized" };
}

/**
 * Release K: the status for a PostgREST error reading the caller's own row. 401 when PostgREST refused the token
 * (401, PGRST30x: expired, invalid); 503 for everything else, a database-side failure (a 5xx, a dropped connection,
 * a refusal of the query). "JWT issued at future" is 503 too: the token is good, the database's clock is behind auth's
 * (ME404; what fetchSkewRetry's 7.75 s didn't outlast), so the page keeps the person signed in and tries again.
 */
export function dbErrorStatus(error: { code?: string; message?: string }, status: number): 401 | 503 {
  if (/issued at future/i.test(error.message || "")) return 503;
  if (status === 401 || /^PGRST30/.test(error.code || "")) return 401;
  return 503;
}
