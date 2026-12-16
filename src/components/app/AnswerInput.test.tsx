import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AnswerInput } from "./AnswerInput";

describe("AnswerInput shared conversational controls", () => {
  it.each(["yesno", "rating", "multiple", "this_or_that", "multiple_explain", "select_all"])(
    "renders %s answers in the shared touch-friendly choice group",
    (qtype) => {
      render(
        <AnswerInput
          question={{ qtype, options: ["One", "Two"] }}
          inputId="answer"
          value=""
          onChange={vi.fn()}
        />,
      );

      expect(screen.getByRole("group", { name: "Your answer choices" })).toHaveClass("answer-choice-group");
      expect(screen.getAllByRole("button")).toHaveLength(qtype === "yesno" ? 3 : qtype === "rating" ? 10 : 2);
      if (qtype === "rating") expect(screen.getByRole("group")).toHaveClass("is-rating");
    },
  );

  it.each(["short", "social", "date", "long", "private", "hypothetical"])(
    "keeps %s writing answers in a full-width text control",
    (qtype) => {
      render(
        <AnswerInput
          question={{ qtype, options: [] }}
          inputId="answer"
          value=""
          onChange={vi.fn()}
        />,
      );

      const input = screen.getByRole("textbox");
      expect(input.tagName.toLowerCase()).toBe(["short", "social", "date"].includes(qtype) ? "input" : "textarea");
      expect(input).toHaveClass("w-full");
    },
  );

  it("updates the selected choice when activated", () => {
    const onChange = vi.fn();
    render(
      <AnswerInput
        question={{ qtype: "multiple", options: ["One", "Two"] }}
        inputId="answer"
        value=""
        onChange={onChange}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "One" }));
    expect(onChange).toHaveBeenCalledWith("One");
  });
});
