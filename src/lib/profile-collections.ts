export type ProfileCollectionItem = {
  id: string;
  title: string;
  category: string;
  description: string;
  imageUrl?: string;
  url?: string;
  price?: string;
  priority?: string;
  status?: string;
  date?: string;
  badge?: string;
};

export function safeProfileHttpsUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.trim()) return undefined;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function fromObject(value: unknown, index: number): ProfileCollectionItem | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const item = value as Record<string, unknown>;
  const title = text(item["title"] ?? item["name"]);
  if (!title) return null;
  const imageUrl = safeProfileHttpsUrl(item["imageUrl"] ?? item["image"] ?? item["coverUrl"]);
  const url = safeProfileHttpsUrl(item["url"] ?? item["link"]);
  const price = text(item["price"]);
  const priority = text(item["priority"]);
  const status = text(item["status"]);
  const date = text(item["date"] ?? item["createdAt"]);
  const badge = text(item["badge"]);
  return {
    id: text(item["id"]) || `item-${index}-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    title,
    category: text(item["category"]) || "Little things",
    description: text(item["description"] ?? item["details"]),
    ...(imageUrl ? { imageUrl } : {}),
    ...(url ? { url } : {}),
    ...(price ? { price } : {}),
    ...(priority ? { priority } : {}),
    ...(status ? { status } : {}),
    ...(date ? { date } : {}),
    ...(badge ? { badge } : {}),
  };
}

export function parseProfileCollection(value: unknown, legacyCategory = "Little things"): ProfileCollectionItem[] {
  if (Array.isArray(value)) {
    return value.map(fromObject).filter((item): item is ProfileCollectionItem => Boolean(item));
  }
  if (typeof value !== "string" || !value.trim()) return [];
  const trimmed = value.trim();
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return parsed.map(fromObject).filter((item): item is ProfileCollectionItem => Boolean(item));
    } catch {
      // Keep legacy line-based entries readable when a user has typed ordinary text.
    }
  }
  return trimmed.split("\n").map((line, index) => {
    const parts = line.split("|").map(part => part.trim());
    const title = parts[0] ?? "";
    if (!title) return null;
    const imageIndex = parts.findIndex((part, partIndex) => partIndex > 1 && Boolean(safeProfileHttpsUrl(part)));
    const linkIndex = parts.findIndex((part, partIndex) => partIndex > 1 && partIndex !== imageIndex && Boolean(safeProfileHttpsUrl(part)));
    const parsedFirstUrl = imageIndex >= 0 ? safeProfileHttpsUrl(parts[imageIndex]) : undefined;
    const legacyWishlistLink = legacyCategory === "Wish" && imageIndex >= 0 && linkIndex < 0;
    const imageUrl = legacyWishlistLink ? undefined : parsedFirstUrl;
    const url = legacyWishlistLink ? parsedFirstUrl : linkIndex >= 0 ? safeProfileHttpsUrl(parts[linkIndex]) : undefined;
    const dateIndex = parts.findIndex((part, partIndex) => partIndex > 1 && /^\d{4}-\d{2}-\d{2}$/.test(part));
    const ignored = new Set([0, imageIndex, linkIndex, dateIndex].filter(index => index >= 0));
    const extras = parts.filter((_, partIndex) => !ignored.has(partIndex));
    return {
      id: `legacy-${index}-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      title,
      category: extras[0] || legacyCategory,
      description: extras[1] || "",
      ...(imageUrl ? { imageUrl } : {}),
      ...(url ? { url } : {}),
      ...(dateIndex >= 0 ? { date: parts[dateIndex]! } : {}),
      ...(legacyCategory !== "Wish" && extras[2] ? { badge: extras[2] } : {}),
      ...(legacyCategory === "Wish" && extras[2] ? { price: extras[2] } : legacyCategory !== "Wish" && extras[3] ? { price: extras[3] } : {}),
      ...(legacyCategory === "Wish" && extras[3] ? { priority: extras[3] } : legacyCategory !== "Wish" && extras[4] ? { priority: extras[4] } : {}),
    } satisfies ProfileCollectionItem;
  }).filter((item): item is ProfileCollectionItem => Boolean(item));
}

export function parseActivityEntries(value: unknown): ProfileCollectionItem[] {
  const items = parseProfileCollection(value, "Update");
  return items.sort((a, b) => {
    const aTime = a.date ? Date.parse(a.date) : 0;
    const bTime = b.date ? Date.parse(b.date) : 0;
    return bTime - aTime;
  });
}
