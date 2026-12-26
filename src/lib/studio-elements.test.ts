import { describe, expect, it } from "vitest";
import { applyStudioElementOverrides, findStudioElement, registerStudioElements } from "./studio-elements";

describe("studio element identity", () => {
  it("preserves explicit component IDs", () => {
    const doc = document.implementation.createHTMLDocument();
    doc.body.innerHTML = '<main><h1 data-studio-id="porch-title">Hello</h1></main>';
    const registry = registerStudioElements(doc);
    expect(registry.some((entry) => entry.id === "porch-title")).toBe(true);
    expect(findStudioElement(doc, "porch-title")?.textContent).toBe("Hello");
  });

  it("assigns the same fallback identity to unchanged legacy markup", () => {
    const first = document.implementation.createHTMLDocument();
    const second = document.implementation.createHTMLDocument();
    first.body.innerHTML = "<main><section><h2>A letter</h2></section></main>";
    second.body.innerHTML = "<main><section><h2>A letter</h2></section></main>";
    const firstId = registerStudioElements(first).find((entry) => entry.tag === "h2")?.id;
    const secondId = registerStudioElements(second).find((entry) => entry.tag === "h2")?.id;
    expect(firstId).toBeTruthy();
    expect(secondId).toBe(firstId);
  });

  it("applies stored style and leaf-text overrides by stable ID", () => {
    const doc = document.implementation.createHTMLDocument();
    doc.body.innerHTML = '<p data-studio-id="welcome-copy">Before</p>';
    applyStudioElementOverrides(doc, { "welcome-copy": { color: "rgb(80, 20, 40)", padding: "12px" } }, { "welcome-copy": "After" });
    const paragraph = findStudioElement(doc, "welcome-copy");
    expect(paragraph?.textContent).toBe("After");
    expect(paragraph?.style.color).toBe("rgb(80, 20, 40)");
    expect(paragraph?.style.padding).toBe("12px");
  });


  it("keeps text, surface and border gradients independently on a visitor element", () => {
    const doc = document.implementation.createHTMLDocument();
    doc.body.innerHTML = '<article data-studio-id="gradient-card"><h2>Gradient title</h2></article>';
    const textGradient = "linear-gradient(90deg, #ff8aa8 0%, #a78bfa 100%)";
    const surfaceGradient = "radial-gradient(circle, #fff0f5 0%, #c4b5fd 100%)";
    const borderGradient = "linear-gradient(45deg, #fda4af 0%, #818cf8 100%)";
    applyStudioElementOverrides(doc, { "gradient-card": { color: textGradient, backgroundColor: surfaceGradient, borderColor: borderGradient } });
    const card = findStudioElement(doc, "gradient-card");
    expect(card?.style.backgroundImage).toContain("linear-gradient");
    expect(card?.style.backgroundImage).toContain("radial-gradient");
    expect(card?.style.backgroundClip).toBe("text, border-box");
    expect(card?.style.borderImageSource).toContain("linear-gradient");
  });

  it("limits registration and overrides to a newly inserted subtree", () => {
    const doc = document.implementation.createHTMLDocument();
    doc.body.innerHTML = '<main><p data-studio-id="existing">Keep</p><section><p>Inserted</p></section></main>';
    const inserted = doc.querySelector("section");
    if (!inserted) throw new Error("Test section was not created.");

    const registered = registerStudioElements(doc, inserted);
    applyStudioElementOverrides(inserted, { existing: { color: "red" } }, { existing: "Changed" });

    expect(registered).toHaveLength(2);
    expect(registered.some((entry) => entry.tag === "section")).toBe(true);
    expect(inserted.querySelector("p")?.dataset["studioId"]).toBeTruthy();
    expect(doc.querySelector('[data-studio-id="existing"]')?.textContent).toBe("Keep");
  });
});
