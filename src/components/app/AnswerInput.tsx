import type { Question } from "@/lib/bank";

const field = "mt-1 w-full rounded-2xl border bg-card p-3.5 leading-relaxed outline-hidden focus:border-ring focus:ring-3 focus:ring-ring/20";

/** Renders the right input for a question type; every type stores its answer as text. */
export function AnswerInput({ question, inputId, value, onChange }: { question: Question; inputId: string; value: string; onChange: (v: string) => void }) {
  const options = Array.isArray(question.options) ? (question.options as unknown[]).map(String) : [];
  const [head, ...rest] = value.split("\n— ");
  const explain = rest.join("\n— ");
  const setChoice = (c: string) => onChange(explain ? `${c}\n— ${explain}` : c);
  const setExplain = (e: string) => onChange(e ? `${head ?? ""}\n— ${e}` : head ?? "");

  const chips = (list: string[], multi = false) => (
    <div id={inputId} role="group" aria-label="Your answer choices" tabIndex={-1} className="mt-2 flex flex-wrap gap-2">
      {list.map((o) => {
        const picked = multi ? (head ?? "").split(", ").includes(o) : head === o;
        return (
          <button type="button" key={o} aria-pressed={picked}
            onClick={() => {
              if (!multi) return setChoice(o);
              const cur = (head ?? "").split(", ").filter(Boolean);
              setChoice((picked ? cur.filter((x) => x !== o) : [...cur, o]).join(", "));
            }}
            className={`rounded-full border px-4 py-1.5 text-sm ${picked ? "border-primary bg-primary text-primary-foreground" : "bg-card"}`}>{o}</button>
        );
      })}
    </div>
  );
  const explainBox = <textarea aria-label="Explanation" value={explain} onChange={(e) => setExplain(e.target.value)} placeholder="Want to explain? (optional)" className={`${field} min-h-[70px]`} />;

  switch (question.qtype) {
    case "short": case "social": case "date":
      return <input id={inputId} value={value} onChange={(e) => onChange(e.target.value)} className={field} placeholder={question.qtype === "social" ? "@username or link" : "Your answer"} />;
    case "yesno":
      return <>{chips(["Yes", "No", "It's complicated"])}{explainBox}</>;
    case "rating":
      return <>{chips(["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"])}{explainBox}</>;
    case "multiple": case "this_or_that":
      return chips(options.length ? options : ["This", "That"]);
    case "multiple_explain":
      return <>{chips(options)}{explainBox}</>;
    case "select_all":
      return <>{chips(options, true)}{explainBox}</>;
    default:
      return <textarea id={inputId} value={value} onChange={(e) => onChange(e.target.value)} placeholder="Don't worry about making it sound perfect. Just tell me what you think." className={`${field} min-h-[120px]`} />;
  }
}
