import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ColorStyleField } from "./ColorStyleField";

function Harness() {
  const [value, setValue] = useState("#f6cbd9");
  return <ColorStyleField label="Background" value={value} onChange={setValue}/>;
}

describe("ColorStyleField", () => {
  it("switches from a solid HEX color to a three-stop linear gradient", () => {
    render(<Harness/>);
    fireEvent.click(screen.getByRole("button", { name: "Gradient" }));
    expect(screen.getByLabelText("Background gradient color 3")).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Background gradient angle" })).toBeInTheDocument();
    expect(screen.getByLabelText("Background preview").getAttribute("style")).toContain("linear-gradient");
  });

  it("supports radial gradients and custom color stops", () => {
    render(<Harness/>);
    fireEvent.click(screen.getByRole("button", { name: "Gradient" }));
    fireEvent.change(screen.getByRole("combobox", { name: "Background gradient type" }), { target: { value: "radial" } });
    expect(screen.getByLabelText("Background preview").getAttribute("style")).toContain("radial-gradient");
    fireEvent.change(screen.getByLabelText("Background gradient color 2"), { target: { value: "#123456" } });
    expect(screen.getByLabelText("Background preview").getAttribute("style")).toContain("rgb(18, 52, 86)");
  });
});
