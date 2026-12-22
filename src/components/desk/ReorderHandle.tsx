import { useEffect, useRef, useState, type PointerEvent } from "react";
import { GripVertical } from "lucide-react";

export function ReorderHandle({
  id,
  label,
  onMove,
  disabled = false,
}: {
  id: string;
  label: string;
  onMove: (movedId: string, targetId: string, placement: "before" | "after") => void;
  disabled?: boolean;
}) {
  const pointerId = useRef<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;

  useEffect(() => {
    if (!dragging) return;

    const finish = (event: globalThis.PointerEvent) => {
      if (pointerId.current !== event.pointerId) return;
      const element = document.elementFromPoint(event.clientX, event.clientY);
      const row = element instanceof Element
        ? element.closest<HTMLElement>("[data-reorder-id]")
        : null;
      const target = row?.dataset["reorderId"];
      if (target && target !== id) {
        const rect = row.getBoundingClientRect();
        onMoveRef.current(id, target, event.clientY < rect.top + rect.height / 2 ? "before" : "after");
      }
      pointerId.current = null;
      setDragging(false);
    };

    const cancel = (event: globalThis.PointerEvent) => {
      if (pointerId.current !== event.pointerId) return;
      pointerId.current = null;
      setDragging(false);
    };

    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", cancel);
    return () => {
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", cancel);
    };
  }, [dragging, id]);

  const start = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    pointerId.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  };

  return (
    <button
      type="button"
      className={`reorder-handle${dragging ? " is-dragging" : ""}`}
      style={{ touchAction: "none", userSelect: "none", WebkitUserSelect: "none" }}
      aria-label={`Drag to reorder ${label}. Use the move up and down buttons as an alternative.`}
      title={`Drag to reorder ${label}`}
      disabled={disabled}
      onPointerDown={start}
      onLostPointerCapture={(event) => { if (pointerId.current === event.pointerId) { pointerId.current = null; setDragging(false); } }}
    >
      <GripVertical size={18} aria-hidden="true" />
    </button>
  );
}
