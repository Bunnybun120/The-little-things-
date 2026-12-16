import { useOnlineStatus } from "./save-state";

export type SaveStatus = "idle" | "unsaved" | "saving" | "saved" | "error";

export function SaveFeedback({
  status,
  lastSavedAt,
  error,
}: {
  status: SaveStatus;
  lastSavedAt?: string | null;
  error?: string | null | undefined;
}) {
  const online = useOnlineStatus();
  const pending = status === "unsaved" || status === "saving" || status === "error";
  const currentStatus = online ? status : status === "saved" ? "saved" : "error";
  if (currentStatus === "idle" && !lastSavedAt) return null;

  const message = !online
    ? pending ? `Offline · changes have not reached Supabase${error ? ` · ${error}` : ""}` : lastSavedAt ? "Offline · your last confirmed save is still safe" : "Offline · connection interrupted"
    : currentStatus === "unsaved"
      ? "Unsaved changes"
      : currentStatus === "saving"
        ? "Saving…"
        : currentStatus === "error"
          ? `Save failed${error ? ` · ${error}` : " · changes are still here"}`
          : currentStatus === "saved"
            ? "Saved successfully"
            : "No unsaved changes";
  const savedLabel = lastSavedAt
    ? new Date(lastSavedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    : null;

  return (
    <p
      className={`save-feedback save-feedback-${!online ? "error" : currentStatus}`}
      role={!online || currentStatus === "error" ? "alert" : "status"}
      aria-live={!online || currentStatus === "error" ? "assertive" : "polite"}
    >
      <span className="save-feedback-dot" aria-hidden="true" />
      <span>{message}</span>
      {savedLabel && <span className="save-feedback-time">Last successful save at {savedLabel}</span>}
    </p>
  );
}
