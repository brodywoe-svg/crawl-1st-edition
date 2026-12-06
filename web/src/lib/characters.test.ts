import { describe, it, expect, vi } from "vitest";
vi.mock("./auth", () => ({ supabase: async () => null }));
import { mergeCharacters, knownOwners, type Char } from "./characters";

const c = (id: string, edited: number): Char => ({ id, name: id, edited });

describe("mergeCharacters", () => {
  it("keeps the newer copy of each id and uploads local ones the account lacks or has older", () => {
    const { merged, upload } = mergeCharacters([c("a", 5), c("b", 1), c("new", 3)], [c("a", 2), c("b", 4)]);
    expect(merged.map(x => [x.id, x.edited])).toEqual([["a", 5], ["b", 4], ["new", 3]]);
    expect(upload.map(x => x.id)).toEqual(["a", "new"]);
  });
  it("shows other accounts' characters (as an admin) but never uploads them as yours, even if edited here", () => {
    const { merged, upload } = mergeCharacters([c("mine", 2), c("theirs", 9)], [c("mine", 1), c("theirs", 3)], new Set(["theirs"]));
    expect(merged.map(x => [x.id, x.edited])).toEqual([["theirs", 3], ["mine", 2]]);
    expect(upload.map(x => x.id)).toEqual(["mine"]);
  });
  it("drops, never uploads, a player's character this browser still has after the player deleted it", () => {
    // last sign-in: the admin saw the player's "theirs"; since then the player deleted it, so the account no longer returns it
    const { others } = knownOwners({ theirs: "player" }, { mine: "admin" }, "admin");
    const { merged, upload } = mergeCharacters([c("mine", 2), c("theirs", 9)], [c("mine", 1)], others);
    expect(merged.map(x => x.id)).toEqual(["mine"]);
    expect(upload.map(x => x.id)).toEqual(["mine"]);
  });
});

describe("knownOwners", () => {
  it("adds what the account says to what this browser knew, the account winning", () => {
    const { owners, others } = knownOwners({ a: "p1", b: "p2" }, { b: "me", c: "p3" }, "me");
    expect(owners).toEqual({ a: "p1", b: "me", c: "p3" });
    expect([...others].sort()).toEqual(["a", "c"]);
  });
});
