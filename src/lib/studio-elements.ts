/**
 * Stable keys for the visual editor.
 * Explicit data-studio-id values authored in components always win. For legacy
 * markup, a deterministic structural key is assigned so edits survive reloads
 * while the page structure remains unchanged.
 */
export type StudioElementStyle = {
  color?: string;
  backgroundColor?: string;
  fontSize?: string;
  borderRadius?: string;
  padding?: string;
  textAlign?: string;
  borderColor?: string;
};

export type StudioElementRegistryEntry = {
  id: string;
  tag: string;
  label: string;
  text: string;
};

const EDITABLE_SELECTOR = "h1,h2,h3,h4,p,span,a,button,article,section,label";

function scopedElements(root: ParentNode, selector: string): HTMLElement[] {
  const elements = Array.from(root.querySelectorAll<HTMLElement>(selector));
  if (root instanceof HTMLElement && root.matches(selector)) elements.unshift(root);
  return elements;
}

function hashString(value: string): string {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function structuralPath(element: Element): string {
  const parts: string[] = [];
  let node: Element | null = element;
  while (node && node !== node.ownerDocument.body && parts.length < 12) {
    const explicit = node.getAttribute("data-studio-id");
    if (explicit) {
      parts.unshift(`id:${explicit}`);
      break;
    }
    const parent: Element | null = node.parentElement;
    const siblings = parent
      ? Array.from(parent.children).filter((sibling) => sibling.tagName === node!.tagName)
      : [];
    const position = Math.max(1, siblings.indexOf(node) + 1);
    parts.unshift(`${node.tagName.toLowerCase()}:${position}`);
    node = parent;
  }
  return parts.join("/");
}

export function registerStudioElements(doc: Document, scope: ParentNode = doc): StudioElementRegistryEntry[] {
  const elements = scopedElements(scope, EDITABLE_SELECTOR);
  const seen = new Map<string, number>();
  return elements
    .filter((element) => !element.closest(".house-sidebar, [data-studio-ignore='true']"))
    .map((element) => {
      const existing = element.dataset["studioId"];
      const path = structuralPath(element);
      const base = existing || `legacy-${hashString(path)}`;
      const count = seen.get(base) ?? 0;
      seen.set(base, count + 1);
      const id = count === 0 ? base : `${base}-${count + 1}`;
      element.dataset["studioId"] = id;
      return {
        id,
        tag: element.tagName.toLowerCase(),
        label: element.getAttribute("aria-label") || element.textContent?.trim().replace(/\s+/g, " ").slice(0, 72) || element.tagName.toLowerCase(),
        text: element.children.length === 0 ? element.textContent?.trim().slice(0, 500) ?? "" : "",
      };
    });
}

export function findStudioElement(root: ParentNode | null | undefined, id: string): HTMLElement | null {
  if (!root) return null;
  return scopedElements(root, "[data-studio-id]").find((element) => element.dataset["studioId"] === id) ?? null;
}

export function applyStudioElementOverrides(
  root: ParentNode,
  styles: Record<string, StudioElementStyle> = {},
  texts: Record<string, string> = {},
): void {
  const elements = new Map(
    scopedElements(root, "[data-studio-id]")
      .map((element) => [element.dataset["studioId"], element] as const)
      .filter((entry): entry is readonly [string, HTMLElement] => !!entry[0]),
  );
  for (const [id, style] of Object.entries(styles)) {
    const element = elements.get(id);
    if (!element) continue;
    for (const [key, value] of Object.entries(style)) {
      if (typeof value !== "string" || !value.trim()) continue;
      const isGradient = /^(?:linear|radial|conic)-gradient\(/i.test(value.trim());
      if (key === "color" && isGradient) {
        continue;
      } else if (key === "backgroundColor" && isGradient) {
        continue;
      } else if (key === "borderColor" && isGradient) {
        element.style.borderColor = "transparent";
        element.style.borderImageSource = value;
        element.style.borderImageSlice = "1";
      } else {
        (element.style as unknown as Record<string, string>)[key] = value;
      }
    }
    const textColor = style.color;
    const backgroundColor = style.backgroundColor;
    const textGradient = typeof textColor === "string" && /^(?:linear|radial|conic)-gradient\(/i.test(textColor.trim());
    const backgroundGradient = typeof backgroundColor === "string" && /^(?:linear|radial|conic)-gradient\(/i.test(backgroundColor.trim());
    if (textGradient) {
      element.style.backgroundImage = backgroundGradient ? `${textColor}, ${backgroundColor}` : textColor;
      element.style.backgroundClip = "text, border-box";
      element.style.setProperty("-webkit-background-clip", "text, border-box");
      element.style.color = "transparent";
      element.style.setProperty("-webkit-text-fill-color", "transparent");
    } else if (backgroundGradient) {
      element.style.background = backgroundColor;
    }
  }
  for (const [id, text] of Object.entries(texts)) {
    const element = elements.get(id);
    if (element && element.children.length === 0 && element.textContent !== text) element.textContent = text;
  }
}
