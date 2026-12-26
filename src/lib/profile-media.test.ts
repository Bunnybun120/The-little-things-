import { beforeEach, describe, expect, it, vi } from "vitest";

const storageMocks = vi.hoisted(() => ({
  from: vi.fn(),
  upload: vi.fn(),
  getPublicUrl: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { storage: { from: storageMocks.from } },
}));

import { uploadPublicProfileImage } from "./profile-media";

beforeEach(() => {
  vi.clearAllMocks();
  storageMocks.upload.mockResolvedValue({ error: null });
  storageMocks.getPublicUrl.mockReturnValue({ data: { publicUrl: "https://cdn.example.test/profile-image.gif" } });
  storageMocks.from.mockReturnValue({
    upload: storageMocks.upload,
    getPublicUrl: storageMocks.getPublicUrl,
  });
});

describe("public profile image uploads", () => {
  it.each([
    ["avatar", "avatar.gif"],
    ["banner", "banner.gif"],
  ] as const)("uploads an animated GIF %s with the correct MIME type", async (kind, filename) => {
    const file = new File(["GIF89a"], filename, { type: "image/gif" });
    const result = await uploadPublicProfileImage(file, kind, "synthetic-owner");

    expect(result).toEqual({ kind, url: "https://cdn.example.test/profile-image.gif" });
    expect(storageMocks.from).toHaveBeenCalledWith("little-things-public-profile-media");
    const [path, uploadedFile, options] = storageMocks.upload.mock.calls[0] as [string, File, { contentType: string; upsert: boolean; cacheControl: string }];
    expect(path).toMatch(new RegExp("^synthetic-owner/" + kind + "-[a-f0-9-]+\\.gif$"));
    expect(uploadedFile).toBe(file);
    expect(options).toEqual({ contentType: "image/gif", upsert: false, cacheControl: "3600" });
    expect(storageMocks.getPublicUrl).toHaveBeenCalledWith(path);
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

  it("surfaces a storage upload error instead of returning a preview URL", async () => {
    storageMocks.upload.mockResolvedValue({ error: new Error("Storage unavailable") });
    const file = new File(["GIF89a"], "avatar.gif", { type: "image/gif" });
    await expect(uploadPublicProfileImage(file, "avatar", "synthetic-owner")).rejects.toThrow("Storage unavailable");
    expect(storageMocks.getPublicUrl).not.toHaveBeenCalled();
  });
});
