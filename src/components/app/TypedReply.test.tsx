import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TypedReply } from "./TypedReply";

describe("TypedReply", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }),
    });
  });

  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("shows instant replies without a typing delay", () => {
    const { container } = render(<TypedReply text="A little answer ♡" mode="instant" charDelayMs={10} indicatorMs={1000} />);
    expect(container.textContent).toContain("A little answer ♡");
    expect(screen.queryByText("typing…")).toBeNull();
  });

  it("plays a visual fade after the indicator delay", () => {
    const { container } = render(<TypedReply text="A soft little reveal." mode="fade" charDelayMs={10} indicatorMs={100} />);
    expect(screen.getByText("typing…")).toBeTruthy();
    act(() => { vi.advanceTimersByTime(100); });
    expect(container.querySelector(".reply-reveal-fade")).toBeTruthy();
    expect(container.textContent).toContain("A soft little reveal.");
  });

  it("restarts when the selected animation changes", () => {
    const { rerender, container } = render(<TypedReply text="A changing reply." mode="instant" charDelayMs={10} indicatorMs={100} />);
    expect(container.textContent).toContain("A changing reply.");
    rerender(<TypedReply text="A changing reply." mode="slide" charDelayMs={10} indicatorMs={100} />);
    expect(screen.getByText("typing…")).toBeTruthy();
    act(() => { vi.advanceTimersByTime(100); });
    expect(container.querySelector(".reply-reveal-slide")).toBeTruthy();
  });

  it("respects the visitor's reduced-motion preference", () => {
    vi.mocked(window.matchMedia).mockReturnValue({ matches: true } as MediaQueryList);
    const { container } = render(<TypedReply text="No motion needed." mode="typing" charDelayMs={10} indicatorMs={1000} />);
    expect(container.textContent).toContain("No motion needed.");
    expect(screen.queryByText("typing…")).toBeNull();
  });
});
