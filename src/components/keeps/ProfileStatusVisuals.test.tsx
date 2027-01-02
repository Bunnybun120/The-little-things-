import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PresenceIndicator, StatusBubble } from "./ProfileStatusVisuals";

describe("profile presence and status primitives", () => {
  it.each(["online", "idle", "dnd", "invisible"])("renders the %s presence state independently from its shape", (presence) => {
    const { container } = render(<PresenceIndicator presence={presence} shape="moon" color="#a94d70" />);
    expect(screen.getByRole("img", { name: `${presence} presence` })).toBeInTheDocument();
    expect(container.querySelector(".profile-presence-decoration")).toHaveTextContent("☾");
    expect(container.querySelector(".profile-presence-core")).toBeInTheDocument();
    if (presence === "invisible") expect(container.querySelector(".profile-presence-core")).toHaveClass("is-invisible");
  });

  it.each(["dot", "moon", "heart", "star", "sparkle", "diamond"])("renders the %s decorative shape", (shape) => {
    const { container } = render(<PresenceIndicator presence="idle" shape={shape} />);
    expect(screen.getByRole("img", { name: "idle presence" })).toBeInTheDocument();
    if (shape === "dot") expect(container.querySelector(".profile-presence-dot")).toBeInTheDocument();
    else expect(container.querySelector(".profile-presence-decoration")).toBeInTheDocument();
  });

  it.each(["speech", "talking", "whispering", "thinking", "excited", "shouting", "pill", "soft", "outline", "glass", "minimal"])("renders the %s bubble as its own visual shape", (style) => {
    const { container } = render(<StatusBubble text="A little status" emoji="♡" style={style} />);
    const bubble = container.querySelector("[data-bubble-style]");
    expect(bubble).toHaveAttribute("data-bubble-style", style);
    expect(screen.getByText("A little status")).toBeInTheDocument();
    expect(container.querySelector(".profile-status-copy")).toBeInTheDocument();
    if (style === "thinking") expect(container.querySelector(".profile-status-thought")).toBeInTheDocument();
    if (style === "speech" || style === "talking" || style === "whispering") expect(container.querySelector(".profile-status-tail")).toBeInTheDocument();
  });

  it("keeps long status text wrapped inside the bubble", () => {
    const message = "A long status that should wrap instead of stretching across the whole profile header.";
    const { container } = render(<StatusBubble text={message} style="thinking" />);
    expect(screen.getByText(message)).toBeInTheDocument();
    expect(container.querySelector(".profile-status-bubble")).toHaveClass("is-thinking");
  });

  it("applies the configured bubble text and outline colors", () => {
    const { container } = render(<StatusBubble text="Color check" background="#112233" textColor="#fefefe" borderColor="#aabbcc" />);
    const bubble = container.querySelector(".profile-status-bubble");
    const copy = container.querySelector(".profile-status-copy");
    expect((bubble as HTMLElement | null)?.style.borderColor).toBe("rgb(170, 187, 204)");
    expect((copy as HTMLElement | null)?.style.color).toBe("rgb(254, 254, 254)");
  });

  it("does not render an empty status bubble", () => {
    const { container } = render(<StatusBubble text="   " />);
    expect(container.firstChild).toBeNull();
  });
});
