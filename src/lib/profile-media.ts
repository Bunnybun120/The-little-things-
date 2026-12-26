import { supabase } from "@/integrations/supabase/client";

export type PublicProfileImageKind = "avatar" | "banner";

export async function uploadPublicProfileImage(
  file: File,
  kind: PublicProfileImageKind,
  userId: string,
): Promise<{ kind: PublicProfileImageKind; url: string }> {
  if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
    throw new Error("Please choose a JPG, PNG, WebP or GIF image.");
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error("Please keep profile images under 10 MB.");
  }

  const extension = file.type === "image/png" ? "png"
    : file.type === "image/webp" ? "webp"
      : file.type === "image/gif" ? "gif" : "jpg";
  const path = userId + "/" + kind + "-" + crypto.randomUUID() + "." + extension;
  const bucket = "little-things-public-profile-media";
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    contentType: file.type,
    upsert: false,
    cacheControl: "3600",
  });
  if (error) throw error;

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return { kind, url: data.publicUrl };
}
