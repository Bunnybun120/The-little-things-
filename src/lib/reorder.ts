export function moveBefore(ids: string[], movedId: string, targetId: string | null): string[] {
  const from = ids.indexOf(movedId);
  if (from < 0 || movedId === targetId) return [...ids];

  const next = [...ids];
  next.splice(from, 1);
  const target = targetId === null ? -1 : next.indexOf(targetId);
  next.splice(target < 0 ? next.length : target, 0, movedId);
  return next;
}

export function moveToPosition(
  ids: string[],
  movedId: string,
  targetId: string,
  placement: "before" | "after",
): string[] {
  const from = ids.indexOf(movedId);
  const target = ids.indexOf(targetId);
  if (from < 0 || target < 0 || movedId === targetId) return [...ids];

  const next = [...ids];
  next.splice(from, 1);
  const targetIndex = next.indexOf(targetId);
  next.splice(targetIndex + (placement === "after" ? 1 : 0), 0, movedId);
  return next;
}

export function moveVisibleToPosition(
  ids: string[],
  visibleIds: string[],
  movedId: string,
  targetId: string,
  placement: "before" | "after",
): string[] {
  const visibleOrder = moveToPosition(visibleIds, movedId, targetId, placement);
  let visibleIndex = 0;
  const visible = new Set(visibleIds);
  return ids.map((id) => visible.has(id) ? visibleOrder[visibleIndex++] ?? id : id);
}
