export function isCompletionCheckpoint({
  completed,
  total,
  chapterIndex,
  chapterCount,
  questionIndex,
  questionCount,
}: {
  completed: number;
  total: number;
  chapterIndex: number;
  chapterCount: number;
  questionIndex: number;
  questionCount: number;
}): boolean {
  return total > 0
    && completed === total
    && chapterIndex === chapterCount - 1
    && questionIndex === questionCount - 1;
}
