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

export function isCompletedAnswerStatus(status: string | null | undefined): boolean {
  return status === "answered" || status === "skipped" || status === "undisclosed";
}
