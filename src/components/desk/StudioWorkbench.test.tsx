import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { StudioDesign } from "@/lib/bank";
import { StudioWorkbench, type StudioExtended } from "./StudioWorkbench";

const value = {
  palette: { paper: "#fff8ef", ink: "#573e48", rose: "#c98d9f", berry: "#874d68", gold: "#c6a46a" },
  font: "serif",
  canvas: "comfortable",
  ornaments: "layered",
  motion: true,
  navigation: { home: "Home", romantic: "Romantic", friendship: "Friendship", jar: "Jar", bonus: "Bonus", studio: "Studio" },
  footer: "A little footer ♡",
  animationSettings: { enabled: true, intensity: 65, speed: 100, hover: true, reveal: true },
  responsive: {
    desktop: { width: 1180, padding: 40, typeScale: 100, hideOrnaments: false },
    tablet: { width: 960, padding: 28, typeScale: 96, hideOrnaments: false },
    mobile: { width: 390, padding: 18, typeScale: 92, hideOrnaments: false },
  },
} satisfies StudioDesign & StudioExtended;

describe("StudioWorkbench animation workshop", () => {
  beforeEach(() => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation(() => ({
        matches: false,
        media: "",
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  it("renders ambient motion and real reply-animation previews with replay controls", () => {
    render(
      <StudioWorkbench
        value={value}
        onChange={vi.fn()}
        onSaveDraft={vi.fn()}
        onPublish={vi.fn()}
        onRestore={vi.fn()}
        onLoadDraft={vi.fn()}
        hasDraft={false}
        initialTab="motion"
      />,
    );

    expect(screen.getByText("Animation workshop")).toBeInTheDocument();
    expect(screen.getByText("Little things in motion")).toBeInTheDocument();
    expect(screen.getByText("Visitor reply preview")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Replay both previews/ })).toBeInTheDocument();

    const animationMode = screen.getByRole("combobox", { name: "Animation" });
    fireEvent.change(animationMode, { target: { value: "instant" } });
    expect(animationMode).toHaveValue("instant");
    fireEvent.click(screen.getByRole("button", { name: /Replay both previews/ }));
    expect(screen.getByText(/I have a lot to say, actually/)).toBeInTheDocument();
  });
});
