import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { inflateRawSync } from "node:zlib";

const archivePath = resolve("The_Little_Things_Between_Us_Complete_Recovered_Archive_Celebrity_References_No_Em_Dashes.docx");
const outputPath = resolve("src/data/bonus-game.generated.ts");
const zip = readFileSync(archivePath);

function findDocumentXml(buffer) {
  let eocd = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65558); i -= 1) {
    if (buffer.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error("The recovered archive is not a readable DOCX/ZIP file.");
  const entries = buffer.readUInt16LE(eocd + 10);
  let cursor = buffer.readUInt32LE(eocd + 16);
  for (let i = 0; i < entries; i += 1) {
    if (buffer.readUInt32LE(cursor) !== 0x02014b50) throw new Error("The archive's central directory is invalid.");
    const method = buffer.readUInt16LE(cursor + 10);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const nameLength = buffer.readUInt16LE(cursor + 28);
    const extraLength = buffer.readUInt16LE(cursor + 30);
    const commentLength = buffer.readUInt16LE(cursor + 32);
    const localOffset = buffer.readUInt32LE(cursor + 42);
    const name = buffer.toString("utf8", cursor + 46, cursor + 46 + nameLength);
    if (name === "word/document.xml") {
      const localNameLength = buffer.readUInt16LE(localOffset + 26);
      const localExtraLength = buffer.readUInt16LE(localOffset + 28);
      const start = localOffset + 30 + localNameLength + localExtraLength;
      const payload = buffer.subarray(start, start + compressedSize);
      if (method === 0) return payload.toString("utf8");
      if (method === 8) return inflateRawSync(payload).toString("utf8");
      throw new Error(`Unsupported DOCX compression method: ${method}`);
    }
    cursor += 46 + nameLength + extraLength + commentLength;
  }
  throw new Error("The archive does not contain word/document.xml.");
}

function decodeXml(value) {
  return value.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

function paragraphText(xml) {
  const withBreaks = xml.replace(/<w:br\b[^>]*\/>/g, "\n").replace(/<w:tab\b[^>]*\/>/g, "  ");
  return [...withBreaks.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)]
    .map((match) => decodeXml(match[1])).join("").trim();
}

const documentXml = findDocumentXml(zip);
const paragraphs = [...documentXml.matchAll(/<w:p(?:\s[^>]*)?>([\s\S]*?)<\/w:p>/g)]
  .map((match) => ({ xml: match[1], text: paragraphText(match[1]) }))
  .filter((paragraph) => paragraph.text);
const rounds = [];
let current = null;
let phase = "outside";

for (const paragraph of paragraphs) {
  const heading = paragraph.text.match(/^Round\s+(\d+)\.\s*(.*)$/i);
  if (heading) {
    if (current) rounds.push(current);
    current = {
      number: Number(heading[1]),
      title: heading[2].trim(),
      promptParts: [],
      options: [],
      originalParts: [],
      answerParts: [],
    };
    phase = "prompt";
    continue;
  }
  if (!current) continue;
  if (paragraph.text === "Original response:") { phase = "original"; continue; }
  if (paragraph.text === "Answer:") { phase = "answer"; continue; }
  if (phase === "prompt") {
    if (/<w:numPr\b/.test(paragraph.xml)) current.options.push(paragraph.text);
    else current.promptParts.push(paragraph.text);
  } else if (phase === "original") current.originalParts.push(paragraph.text);
  else if (phase === "answer") current.answerParts.push(paragraph.text);
}
if (current) rounds.push(current);

const normalized = rounds.map((round) => ({
  number: round.number,
  title: round.title,
  prompt: round.promptParts.join("\n"),
  options: round.options,
  originalResponse: round.originalParts.join("\n"),
  answer: round.answerParts.join("\n"),
}));

if (normalized.length !== 322 || normalized.some((round, index) =>
  round.number !== index + 1 || !round.prompt || !round.originalResponse || !round.answer
)) {
  throw new Error(`Archive validation failed: expected 322 complete, sequential rounds; found ${normalized.length}.`);
}

const questionArchive = [];
let currentQuestion = null;
let questionPhase = "outside";
for (const paragraph of paragraphs) {
  const heading = paragraph.text.match(/^Question\s+(\d+)\.\s*(.*)$/i);
  if (heading) {
    if (currentQuestion) questionArchive.push(currentQuestion);
    currentQuestion = {
      number: Number(heading[1]),
      text: heading[2].trim(),
      originalParts: [],
      answerParts: [],
    };
    questionPhase = "prompt";
    continue;
  }
  if (/^Round\s+1\./i.test(paragraph.text)) break;
  if (/^Chapter\s+\d+\b/i.test(paragraph.text) || /^\d+\.\s+(?:Romantic Quiz|Friendship Quiz|Question Jar|Bonus Game)/i.test(paragraph.text)) continue;
  if (!currentQuestion) continue;
  if (paragraph.text === "Original response:") { questionPhase = "original"; continue; }
  if (paragraph.text === "Answer:") { questionPhase = "answer"; continue; }
  if (questionPhase === "original") currentQuestion.originalParts.push(paragraph.text);
  else if (questionPhase === "answer") currentQuestion.answerParts.push(paragraph.text);
}
if (currentQuestion) questionArchive.push(currentQuestion);

const recoveredQuestions = questionArchive.map((question) => {
  const body = question.answerParts.join("\n").trim();
  const missing = !body || /^(?:No (?:direct )?answer recovered|Intentionally skipped)/i.test(body);
  return {
    number: question.number,
    text: question.text,
    originalResponse: question.originalParts.join("\n").trim(),
    answer: body,
    importable: !missing,
  };
});
if (recoveredQuestions.length !== 903 || recoveredQuestions.some((question, index) =>
  question.number !== index + 1 || !question.text
)) {
  throw new Error(`Question archive validation failed: expected 903 sequential questions; found ${recoveredQuestions.length}.`);
}
const importableReplies = recoveredQuestions.filter((question) => question.importable);

const originalResponseStats = { romantic: 0, friendship: 0, jar: 0, missing: 0, intentionallySkipped: 0 };
for (const question of recoveredQuestions) {
  const app = question.number <= 565 ? "romantic" : question.number <= 813 ? "friendship" : "jar";
  const original = question.originalResponse.trim();
  if (!original || /^(?:No (?:direct )?answer recovered)/i.test(original)) {
    originalResponseStats.missing += 1;
  } else if (/^Intentionally skipped/i.test(original)) {
    originalResponseStats.intentionallySkipped += 1;
  } else {
    originalResponseStats[app] += 1;
  }
}
console.log(
  `Recovered personal responses: romantic ${originalResponseStats.romantic}, friendship ${originalResponseStats.friendship}, jar ${originalResponseStats.jar}; intentionally skipped ${originalResponseStats.intentionallySkipped}; no original response ${originalResponseStats.missing}.`
);

const mappingAuditTargets = [
  ["friendship", "What’s your sense of humour?"],
  ["friendship", "What’s your eye color?"],
  ["friendship", "What’s your natural hair color?"],
  ["friendship", "What behavior makes you lose respect for a friend?"],
  ["romantic", "What are your pronouns?"],
  ["romantic", "Do you want children?"],
  ["romantic", "What’s your sense of humour like?"],
  ["romantic", "What’s your sexuality?"],
  ["romantic", "Would you relocate for a relationship?"],
  ["romantic", "How important is career ambition?"],
  ["romantic", "How would you handle a partner who didn’t get along with your family?"],
  ["romantic", "What behavior during arguments is unacceptable to you?"],
  ["romantic", "What’s your natural hair color?"],
  ["romantic", "Do you currently have a different hair color or hairstyle?"],
  ["romantic", "What’s a behavior you’ve consciously worked to change?"],
  ["romantic", "What are your views on contraception?"],
  ["romantic", "What behavior would make you lose respect for someone?"],
];
const normalizeAudit = (value) => value.toLocaleLowerCase()
  .replace(/[’‘]/g, "'").replace(/\bcolour\b/g, "color")
  .replace(/\bbehaviour\b/g, "behavior").replace(/\bhumour\b/g, "humor")
  .replace(/[^\p{L}\p{N}']+/gu, " ").replace(/\s+/g, " ").trim();
function editDistance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    let diagonal = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const previous = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = previous;
    }
  }
  return row[b.length];
}
for (const [app, target] of mappingAuditTargets) {
  const normalizedTarget = normalizeAudit(target);
  const belongsToApp = (item) => app === "romantic" ? item.number <= 565 : item.number > 565 && item.number <= 813;
  const exact = recoveredQuestions.filter((item) => belongsToApp(item) && normalizeAudit(item.text) === normalizedTarget);
  const close = exact.length ? [] : recoveredQuestions
    .map((item) => ({ item, score: 1 - editDistance(normalizedTarget, normalizeAudit(item.text)) / Math.max(normalizedTarget.length, normalizeAudit(item.text).length, 1) }))
    .filter(({ item, score }) => belongsToApp(item) && score >= 0.68)
    .sort((a, b) => b.score - a.score).slice(0, 3);
  const result = exact.length
    ? exact.map((item) => `#${item.number} answer=${Boolean(item.answer.trim())}`).join(", ")
    : close.map(({ item, score }) => `#${item.number} ${score.toFixed(2)} ${item.text}`).join(" | ") || "no close candidate";
  console.log(`ARCHIVE MATCH AUDIT [${app}] ${target}: ${result}`);
}

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath,
  `// Generated from the recovered archive at build time. Do not edit by hand.\n` +
  `export type BonusRound = { number: number; title: string; prompt: string; options: string[]; originalResponse: string; answer: string };\n` +
  `export const bonusRounds: BonusRound[] = ${JSON.stringify(normalized, null, 2)};\n`,
);
const repliesPath = resolve("src/data/recovered-replies.generated.ts");
const replySource = [
  "// Generated from the recovered archive at build time. Do not edit by hand.",
  "export type RecoveredReply = { number: number; text: string; answer: string };",
  `export const recoveredReplies: RecoveredReply[] = ${JSON.stringify(importableReplies.map(({ number, text, answer }) => ({ number, text, answer })), null, 2)};`,
].join("\n");
writeFileSync(repliesPath, `${replySource}\n`);
console.log(`Validated ${recoveredQuestions.length} question entries and prepared ${importableReplies.length} non-missing replies, plus ${normalized.length} Bonus Game rounds.`);
