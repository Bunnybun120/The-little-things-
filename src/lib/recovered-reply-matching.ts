export type ArchiveQuestionMatch = { id: string; archived_at: string | null };

export function resolveArchiveQuestion<T extends ArchiveQuestionMatch>(
  savedQuestion: T | undefined,
  exactActiveMatches: T[],
  hasSavedMatch: boolean,
): { question: T | undefined; remapped: boolean } {
  if (savedQuestion && !savedQuestion.archived_at) {
    return { question: savedQuestion, remapped: false };
  }
  if (exactActiveMatches.length === 1) {
    return { question: exactActiveMatches[0], remapped: hasSavedMatch };
  }
  return { question: undefined, remapped: false };
}

export function selectMappingsToPersist<T extends { question_id: string }>(
  reviewOnly: boolean,
  mappings: T[],
  existingQuestionIds: ReadonlySet<string>,
): T[] {
  return reviewOnly ? mappings.filter((mapping) => existingQuestionIds.has(mapping.question_id)) : mappings;
}
