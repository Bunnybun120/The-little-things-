import { supabase } from "@/integrations/supabase/client";

export type PublicProfileImageKind = "avatar" | "banner";
const PRIVATE_PROFILE_BUCKET = "little-things-profile-media";
const LEGACY_PUBLIC_BUCKET = "little-things-public-profile-media";

function extensionFor(file: File) {
  return file.type === "image/png" ? "png"
    : file.type === "image/webp" ? "webp"
      : file.type === "image/gif" ? "gif" : "jpg";
}

export function legacyPublicProfileImagePath(url: string | undefined, userId: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const marker = `/storage/v1/object/public/${LEGACY_PUBLIC_BUCKET}/`;
    const index = parsed.pathname.indexOf(marker);
    if (index < 0) return null;
    const path = decodeURIComponent(parsed.pathname.slice(index + marker.length));
    return path.startsWith(userId + "/") ? path : null;
  } catch {
    return null;
  }
}

/** Copies a legacy public image into the owner's private profile bucket. */
export async function migrateLegacyPublicProfileImage(
  url: string | undefined,
  kind: PublicProfileImageKind,
  userId: string,
): Promise<string | null> {
  const oldPath = legacyPublicProfileImagePath(url, userId);
  if (!oldPath) return null;

  const { data: file, error: downloadError } = await supabase.storage.from(LEGACY_PUBLIC_BUCKET).download(oldPath);
  if (downloadError) throw downloadError;
  if (!file) throw new Error("The existing profile image could not be downloaded for privacy migration.");

  const extension = oldPath.split(".").pop()?.toLowerCase() || "jpg";
  const path = userId + "/" + kind + "-migrated-" + crypto.randomUUID() + "." + extension;
  const contentType = file.type || (extension === "gif" ? "image/gif" : extension === "png" ? "image/png" : extension === "webp" ? "image/webp" : "image/jpeg");
  const { error: uploadError } = await supabase.storage.from(PRIVATE_PROFILE_BUCKET).upload(path, file, {
    contentType,
    upsert: false,
    cacheControl: "3600",
  });
  if (uploadError) throw uploadError;
  return path;
}

export async function uploadPublicProfileImage(
  file: File,
  kind: PublicProfileImageKind,
  userId: string,
): Promise<{ kind: PublicProfileImageKind; path: string }> {
  if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
    throw new Error("Please choose a JPG, PNG, WebP or GIF image.");
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error("Please keep profile images under 10 MB.");
  }

  const path = userId + "/" + kind + "-" + crypto.randomUUID() + "." + extensionFor(file);
  const { error } = await supabase.storage.from(PRIVATE_PROFILE_BUCKET).upload(path, file, {
    contentType: file.type,
    upsert: false,
    cacheControl: "3600",
  });
  if (error) throw error;
  return { kind, path };
}
