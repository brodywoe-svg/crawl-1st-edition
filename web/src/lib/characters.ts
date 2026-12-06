/* Characters saved to your account (phase 2, dev/planning/supabase-database.md). No DOM code here.
   A character is the Character Creator's own object, stored whole in the characters table's data column.
   This device's localStorage copy and the cloud copy are matched by id; the one edited most recently wins. */
import { supabase } from "./auth";

/** The parts of a Creator character this needs. The rest is kept as is. */
export interface Char { id: string; name?: string; edited?: number; made?: number; [k: string]: unknown }

/** When a character was last changed (ms). Old characters may only have "made". */
export const stamp = (c: Char): number => Number(c.edited || c.made || 0);

/** Who owns each character: id -> the account's id (owner_id). This device keeps a copy, so a character stays someone
    else's after its owner deletes it (gone from the account's list, but maybe still in this browser). */
export type Owners = Record<string, string>;

/** Every character this account can read: its own, and for an admin everyone else's too (admins see the players' characters).
    owners: whose each one is. */
export async function fetchCharacters(): Promise<{ all: Char[]; owners: Owners }> {
  const { data, error } = await (await supabase()).from("characters").select("owner_id, data");
  if (error) throw error;
  const rows = data.filter(r => r.data && (r.data as Char).id);
  return { all: rows.map(r => r.data as Char), owners: Object.fromEntries(rows.map(r => [(r.data as Char).id, String(r.owner_id)])) };
}

/** What this device knew about owners, updated with what the account says now (the account wins).
    others: the ids that belong to someone other than you. */
export function knownOwners(stored: Owners, fetched: Owners, you: string): { owners: Owners; others: Set<string> } {
  const owners = { ...stored, ...fetched };
  return { owners, others: new Set(Object.keys(owners).filter(id => owners[id] !== you)) };
}
/** Add or update characters in your account. */
export async function saveCharacters(ownerId: string, list: Char[]): Promise<void> {
  if (!list.length) return;
  const rows = list.map(c => ({ owner_id: ownerId, id: c.id, name: String(c.name || ""), data: c, edited_at: new Date(stamp(c) || Date.now()).toISOString() }));
  const { error } = await (await supabase()).from("characters").upsert(rows, { onConflict: "owner_id,id" });
  if (error) throw error;
}
export async function deleteCharacter(ownerId: string, id: string): Promise<void> {
  const { error } = await (await supabase()).from("characters").delete().eq("owner_id", ownerId).eq("id", id);
  if (error) throw error;
}

/** Combine this device's characters with the account's. For each id the newer copy wins.
    upload: the ones the account doesn't have yet, or has an older copy of.
    others: ids that belong to other accounts: the account's copy always wins, and they're never uploaded.
    One the account no longer has (its owner deleted it) is dropped from this device. */
export function mergeCharacters(local: Char[], cloud: Char[], others: Set<string> = new Set()): { merged: Char[]; upload: Char[] } {
  const byId = new Map(cloud.map(c => [c.id, c])), upload: Char[] = [];
  for (const c of local) {
    const o = byId.get(c.id);
    if (others.has(c.id)) continue; // someone else's character (an admin sees them): never yours to upload
    if (!o || stamp(c) > stamp(o)) { byId.set(c.id, c); upload.push(c) }
  }
  return { merged: [...byId.values()].sort((a, b) => stamp(b) - stamp(a)), upload };
}
