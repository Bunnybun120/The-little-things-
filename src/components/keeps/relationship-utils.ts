export const DAILY_QUESTION_PROMPTS = [
  "What's one little thing that made you smile today?",
  "What is something you wish we did together more often?",
  "What's a tiny detail about you that people rarely notice?",
  "If we had an entirely free day, what would you want us to do?",
  "What's a memory you hope you never forget?",
  "What makes you feel most appreciated?",
  "What's something new you'd like us to try together?",
  "What is a small thing that makes a place feel like home?",
  "What's one question you've been hoping I'd ask?",
  "What's a quality you admire in the people closest to you?",
] as const;

export function dailyQuestionForDate(date: string): string {
  const day = Math.floor(new Date(date + "T00:00:00Z").getTime() / 86400000);
  const index = ((day % DAILY_QUESTION_PROMPTS.length) + DAILY_QUESTION_PROMPTS.length) % DAILY_QUESTION_PROMPTS.length;
  return DAILY_QUESTION_PROMPTS[index] ?? DAILY_QUESTION_PROMPTS[0];
}

export function countMutualSharedStreak(
  prompts: Array<{ id: string; prompt_date: string }>,
  answers: Array<{ prompt_id: string; user_id: string; visibility: string }>,
  userId: string,
  today: string,
): number {
  const completed = new Set<string>();
  for (const prompt of prompts) {
    const rows = answers.filter((answer) => answer.prompt_id === prompt.id && answer.visibility === "shared");
    if (rows.some((answer) => answer.user_id === userId) && rows.some((answer) => answer.user_id !== userId)) {
      completed.add(prompt.prompt_date);
    }
  }
  const cursor = new Date(today + "T00:00:00Z");
  let streak = 0;
  while (completed.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}
