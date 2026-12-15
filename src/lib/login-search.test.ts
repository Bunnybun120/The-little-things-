import { describe, expect, it } from "vitest";
import { loginSearchSchema } from "@/lib/login-search";

describe("login search parameters", () => {
  it("parses recovery=false as false so the expired-link action can leave recovery mode", () => {
    expect(loginSearchSchema.parse({ recovery: "false" }).recovery).toBe(false);
  });

  it("parses recovery=true as true for the password-reset callback", () => {
    expect(loginSearchSchema.parse({ recovery: "true" }).recovery).toBe(true);
  });
});
