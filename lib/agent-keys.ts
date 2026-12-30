import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { admin, type User } from "./supabase/server";

// The keys of coding agents. A key is shown once, and only its hash is kept.

/** For each key. */
export const CALLS_A_MINUTE = 60;

const KEY = /^Bearer +(rtk_[\w-]{43})$/i;
const hashOf = (key: string) => createHash("sha256").update(key).digest("hex");

export type AgentKey = { id: string; name: string; /** Null until the first call. */ lastUsedAt: number | null };

/** Oldest first. */
export async function listKeys(owner: User): Promise<AgentKey[]> {
  const { data, error } = await admin()
    .from("agent_keys")
    .select("id, name, last_used_at")
    .eq("owner", owner.id)
    .order("created_at");
  if (error) throw error;
  return data.map(({ id, name, last_used_at }) => ({
    id,
    name,
    lastUsedAt: last_used_at ? new Date(last_used_at).getTime() : null,
  }));
}

/** The new key, which nobody can read again, or null when they have ten. */
export async function newKey(owner: User, name: string): Promise<{ id: string; key: string } | null> {
  const key = `rtk_${randomBytes(32).toString("base64url")}`;
  const key_hash = hashOf(key);
  const made = await admin().rpc("create_agent_key", { for_owner: owner.id, key_name: name, key_hash });
  if (made.error) throw made.error;
  if (!made.data) return null;
  // Not by its hash, which would then be in an address.
  const { data, error } = await admin()
    .from("agent_keys")
    .select("id")
    .eq("owner", owner.id)
    .eq("name", name)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();
  if (error) throw error;
  return { id: data.id, key };
}

export async function deleteKey(owner: User, id: string): Promise<void> {
  const { error } = await admin().from("agent_keys").delete().eq("id", id).eq("owner", owner.id);
  if (error) throw error;
}

export type Agent = { /** Whoever the key acts as. */ user: User; /** Of the key. */ name: string };

/** Who calls, by the Authorization header. Counts the call. Null for a key that is missing, wrong or removed. */
export async function agentOf(authorization: string | null): Promise<Agent | "too many" | null> {
  const key = authorization?.match(KEY)?.[1];
  if (!key) return null;
  const { data, error } = await admin().rpc("use_agent_key", { key_hash: hashOf(key), most: CALLS_A_MINUTE });
  if (error) throw error;
  const [used] = data as { key_owner: string; key_name: string; allowed: boolean }[];
  if (!used) return null;
  if (!used.allowed) return "too many";
  const owner = await admin().auth.admin.getUserById(used.key_owner);
  if (owner.error) throw owner.error;
  const { id, email, is_anonymous } = owner.data.user;
  return email && !is_anonymous ? { user: { id, email }, name: used.key_name } : null;
}
