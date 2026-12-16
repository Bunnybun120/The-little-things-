import { useRef, useState, type PointerEvent } from "react";
import { GripVertical } from "lucide-react";

export function ReorderHandle({
  id,
  label,
  onMove,
  disabled = false,
}: {
  id: string;
  label: string;
  onMove: (movedId: string, targetId: string) => void;
  disabled?: boolean;
}) {
  const pointerId = useRef<number | null>(null);
  const [dragging, setDragging] = useState(false);

  const start = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    pointerId.current = event.pointerId;
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const finish = (event: PointerEvent<HTMLButtonElement>) => {
    if (pointerId.current !== event.pointerId) return;
    const element = document.elementFromPoint(event.clientX, event.clientY);
    const target = element instanceof Element
      ? element.closest<HTMLElement>("[data-reorder-id]")?.dataset["reorderId"]
      : undefined;
    if (target && target !== id) onMove(id, target);
    pointerId.current = null;
    setDragging(false);
  };

  const cancel = (event: PointerEvent<HTMLButtonElement>) => {
    if (pointerId.current !== event.pointerId) return;
    pointerId.current = null;
    setDragging(false);
  };

  return (
    <button
      type="button"
      className={`reorder-handle${dragging ? " is-dragging" : ""}`}
      aria-label={`Drag to reorder ${label}. Use the move up and down buttons as an alternative.`}
      title={`Drag to reorder ${label}`}
      disabled={disabled}
      onPointerDown={start}
      onPointerUp={finish}
      onPointerCancel={cancel}
      onLostPointerCapture={cancel}
    >
      <GripVertical size={18} aria-hidden="true" />
    </button>
  );
}
