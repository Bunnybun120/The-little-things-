import { beforeEach, describe, expect, it, vi } from "vitest";

const storageMocks = vi.hoisted(() => ({
  from: vi.fn(),
  upload: vi.fn(),
  download: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { storage: { from: storageMocks.from } },
}));

import { legacyPublicProfileImagePath, migrateLegacyPublicProfileImage, uploadPublicProfileImage } from "./profile-media";

beforeEach(() => {
  vi.clearAllMocks();
  storageMocks.upload.mockResolvedValue({ error: null });
  storageMocks.download.mockResolvedValue({ data: new File(["GIF89a"], "old.gif", { type: "image/gif" }), error: null });
  storageMocks.from.mockReturnValue({
    upload: storageMocks.upload,
    download: storageMocks.download,
  });
});

describe("private profile image uploads", () => {
  it.each([
    ["avatar", "avatar.gif"],
    ["banner", "banner.gif"],
  ] as const)("uploads an animated GIF %s to private storage", async (kind, filename) => {
    const file = new File(["GIF89a"], filename, { type: "image/gif" });
    const result = await uploadPublicProfileImage(file, kind, "synthetic-owner");

    expect(result.kind).toBe(kind);
    expect(result.path).toMatch(new RegExp("^synthetic-owner/" + kind + "-[a-f0-9-]+\\.gif$"));
    expect(storageMocks.from).toHaveBeenCalledWith("little-things-profile-media");
    const [path, uploadedFile, options] = storageMocks.upload.mock.calls[0] as [string, File, { contentType: string; upsert: boolean; cacheControl: string }];
    expect(path).toBe(result.path);
    expect(uploadedFile).toBe(file);
    expect(options).toEqual({ contentType: "image/gif", upsert: false, cacheControl: "3600" });
  });

  it("recognizes only legacy public URLs belonging to the current owner", () => {
    expect(legacyPublicProfileImagePath("https://example.test/storage/v1/object/public/little-things-public-profile-media/owner/avatar.gif?x=1", "owner")).toBe("owner/avatar.gif");
    expect(legacyPublicProfileImagePath("https://example.test/storage/v1/object/public/little-things-public-profile-media/other/avatar.gif", "owner")).toBeNull();
    expect(legacyPublicProfileImagePath("https://example.test/other/avatar.gif", "owner")).toBeNull();
  });

  it("copies a legacy image into the private bucket", async () => {
    const path = await migrateLegacyPublicProfileImage("https://example.test/storage/v1/object/public/little-things-public-profile-media/owner/avatar.gif", "avatar", "owner");
    expect(storageMocks.download).toHaveBeenCalledWith("owner/avatar.gif");
    expect(storageMocks.from).toHaveBeenCalledWith("little-things-profile-media");
    expect(path).toMatch(/^owner\\/avatar-migrated-[a-f0-9-]+\\.gif$/);
  });

  it("rejects unsupported image types before contacting storage", async () => {
    const file = new File(["not an image"], "avatar.svg", { type: "image/svg+xml" });
    await expect(uploadPublicProfileImage(file, "avatar", "synthetic-owner")).rejects.toThrow("JPG, PNG, WebP or GIF");
    expect(storageMocks.upload).not.toHaveBeenCalled();
  });

  it("rejects files larger than the profile media limit", async () => {
    const file = new File([new Uint8Array(10 * 1024 * 1024 + 1)], "too-large.gif", { type: "image/gif" });
    await expect(uploadPublicProfileImage(file, "banner", "synthetic-owner")).rejects.toThrow("under 10 MB");
    expect(storageMocks.upload).not.toHaveBeenCalled();
  });

  it("surfaces storage errors instead of returning an unusable preview URL", async () => {
    storageMocks.upload.mockResolvedValue({ error: new Error("Storage unavailable") });
    const file = new File(["GIF89a"], "avatar.gif", { type: "image/gif" });
    await expect(uploadPublicProfileImage(file, "avatar", "synthetic-owner")).rejects.toThrow("Storage unavailable");
  });
});
