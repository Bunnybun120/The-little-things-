import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getSession, rpc, onAuthStateChange } = vi.hoisted(() => ({
  getSession: vi.fn(),
  rpc: vi.fn(),
  onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { getSession, onAuthStateChange },
    rpc,
  },
}));

import { AuthProvider, useAuth } from "./auth";

function AuthStatus() {
  const auth = useAuth();
  return <div>{auth.ready ? "ready" : "loading"}:{auth.error ?? "no error"}</div>;
}

describe("AuthProvider", () => {
  beforeEach(() => {
    getSession.mockReset();
    rpc.mockReset();
    onAuthStateChange.mockImplementation(() => ({ data: { subscription: { unsubscribe: vi.fn() } } }));
  });

  it("reports session bootstrap failures instead of remaining on the loading screen", async () => {
    getSession.mockRejectedValue(new Error("Missing Supabase environment variables"));

    render(
      <AuthProvider>
        <AuthStatus />
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByText(/ready:Account services are unavailable/)).toBeInTheDocument());
  });

  it("shows a configuration error when Supabase is missing before session bootstrap", async () => {
    onAuthStateChange.mockImplementation(() => {
      throw new Error("Missing SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY");
    });

    render(
      <AuthProvider>
        <AuthStatus />
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByText(/ready:Account services are unavailable/)).toBeInTheDocument());
    expect(getSession).not.toHaveBeenCalled();
  });

  it("reports Supabase session errors and completes initialization", async () => {
    getSession.mockResolvedValue({
      data: { session: null },
      error: new Error("Session storage is unavailable"),
    });

    render(
      <AuthProvider>
        <AuthStatus />
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByText(/ready:Account services are unavailable/)).toBeInTheDocument());
  });

  it("reports role-verification failures instead of treating them as a successful check", async () => {
    getSession.mockResolvedValue({
      data: { session: { user: { id: "respondent", email: "visitor@example.test" } } },
      error: null,
    });
    rpc.mockResolvedValue({ data: null, error: new Error("Role lookup failed") });

    render(
      <AuthProvider>
        <AuthStatus />
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByText(/ready:We couldn't verify this account's access/)).toBeInTheDocument());
  });
});
