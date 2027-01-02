import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("public profile privacy field contract", () => {
  const builder = readFileSync(resolve(process.cwd(), "src/components/keeps/ProfileBuilder.tsx"), "utf8");
  const publicRoute = readFileSync(resolve(process.cwd(), "src/routes/u.$username.tsx"), "utf8");
  const relationshipHub = readFileSync(resolve(process.cwd(), "src/components/keeps/RelationshipHub.tsx"), "utf8");
  const migration = readFileSync(resolve(process.cwd(), "supabase/migrations/20270102050100_public_profile_board_activity_collections.sql"), "utf8");
  const privacyBlock = builder.match(/const privacyFields = \[([\s\S]*?)\];/)?.[1] ?? "";
  const privacyFields = [...privacyBlock.matchAll(/"([^"]+)"/g)].map(match => match[1] ?? "");
  const detailBlock = publicRoute.match(/const detailFields: \[string,string\]\[\] = \[([\s\S]*?)\];/)?.[1] ?? "";
  const publicDetailFields = [...detailBlock.matchAll(/\["([^"]+)"/g)].map(match => match[1] ?? "");
  const publicDirectFields = new Set([
    ...publicDetailFields,
    "username",
    "displayName",
    "bio",
    "status",
    "pronouns",
    "location",
    "photoURL",
    "bannerURL",
    "interests",
    "highlights",
    "socialLinks","wishlist","boardItems","activityEntries",
  ]);
  const aliases: Record<string, string> = {
    name: "displayName",
    preferredName: "displayName",
    publicSocialLinks: "socialLinks",
  };

  it("maps every privacy toggle to a visitor-facing field or an explicit public alias", () => {
    const missing = privacyFields.filter(key => !publicDirectFields.has(aliases[key] ?? key));
    expect(missing).toEqual([]);
  });

  it("keeps every privacy-controlled field guarded by the database public-profile function", () => {
    const missing = privacyFields.filter(key => {
      if (key === "name" || key === "preferredName" || key === "displayName") {
        return !migration.includes("array['displayName','name','preferredName']");
      }
      if (key === "publicSocialLinks") return !migration.includes("? 'publicSocialLinks'");
      return !migration.includes(`? '${key}'`) && !migration.includes(`'${key}',case`);
    });
    expect(missing).toEqual([]);
  });

  it("does not offer private storage paths or the always-public username as ordinary sharing toggles", () => {
    expect(privacyFields).not.toContain("photoPath");
    expect(privacyFields).not.toContain("username");
    expect(builder).not.toContain('["photoURL","photoPath","bannerURL","publicSocialLinks"]');
  });
  it("publishes presence presentation only when status is shared and keeps visibility independent", () => {
    const migration = readFileSync(resolve(process.cwd(), "supabase/migrations/20270102043604_unified_public_profile_presence_wishlist_membership.sql"), "utf8");
    expect(migration).toContain("? 'status'");
    expect(migration).toContain("'statusPresenceShape'");
    expect(migration).toContain("'statusPresenceColor'");
    expect(migration).toContain("'statusPresenceVisible'");
    expect(publicRoute).toContain("{p.statusPresence && <PresenceIndicator");
    expect(publicRoute).toContain("p.statusPresenceVisible!==false");
    expect(migration).toContain("'memberSince',(select to_char(u.created_at,'YYYY-MM') from auth.users u where u.id=p.user_id)");
    expect(publicRoute).toContain("Member since");
    expect(relationshipHub).toContain('["wishlist","Wishlist"]');
    expect(relationshipHub).toContain('"favorites","wishlist","music"');
    expect(publicRoute).toContain('search={{ tab: "our-world", hub: "profile" }}');
  });

});