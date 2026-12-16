export function moveBefore(ids: string[], movedId: string, targetId: string | null): string[] {
  const from = ids.indexOf(movedId);
  if (from < 0 || movedId === targetId) return [...ids];

  const next = [...ids];
  next.splice(from, 1);
  const target = targetId === null ? -1 : next.indexOf(targetId);
  next.splice(target < 0 ? next.length : target, 0, movedId);
  return next;
}
