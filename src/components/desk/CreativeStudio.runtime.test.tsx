import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, render } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-query", () => {
  const queryResult = { data: null, isLoading: false, isSuccess: true, isPending: false, error: null, refetch: vi.fn() };
  const mutationResult = { mutate: vi.fn(), mutateAsync: vi.fn().mockResolvedValue(null), isPending: false, isError: false, isSuccess: false, error: null };
  const queryClient = { invalidateQueries: vi.fn(), setQueryData: vi.fn(), getQueryData: vi.fn(), cancelQueries: vi.fn() };
  return { useQuery: () => queryResult, useMutation: () => mutationResult, useQueryClient: () => queryClient };
});

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
  useNavigate: () => vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: vi.fn() } }));
vi.mock("@/lib/theme", () => ({ applyStudioDesign: vi.fn() }));
vi.mock("@/lib/stable-json", () => ({ stableJson: (value: unknown) => JSON.stringify(value) }));
vi.mock("@/components/app/save-state", () => ({ useUnsavedChangesWarning: vi.fn() }));
vi.mock("@/components/app/SaveFeedback", () => ({ SaveFeedback: () => <div data-testid="save-feedback">Save state</div> }));
vi.mock("./shared", () => ({
  ownerBankQuery: { queryKey: ["owner-bank"] },
  btn: "rounded",
  input: "input",
  APP_LABEL: { romantic: "Romantic", friendship: "Friendship", jar: "Jar", bonus: "Bonus" },
}));
vi.mock("@/lib/bank", () => ({ repliesQuery: { queryKey: ["replies"] } }));

vi.mock("./SettingsEditor", () => ({ SettingsEditor: () => <div>Settings room loaded</div> }));
vi.mock("./QuestionsEditor", () => ({ QuestionsEditor: () => <div>Question room loaded</div> }));
vi.mock("./ArchiveImport", () => ({ ArchiveImport: () => <div>Archive room loaded</div> }));
vi.mock("./BonusGameEditor", () => ({ BonusGameEditor: () => <div>Bonus room loaded</div> }));
vi.mock("./ChaptersEditor", () => ({ ChaptersEditor: () => <div>Chapters room loaded</div> }));
vi.mock("./InterstitialsEditor", () => ({ InterstitialsEditor: () => <div>Interstitial room loaded</div> }));
vi.mock("./Respondents", () => ({ Respondents: () => <div>Respondents room loaded</div> }));
vi.mock("./StudioWorkbench", () => ({ StudioWorkbench: () => <div>Workbench room loaded</div> }));
vi.mock("./ThemeRooms", () => ({
  ThemeAtelier: () => <div>Theme atelier loaded</div>,
  ThemeWardrobe: () => <div>Theme wardrobe loaded</div>,
}));
vi.mock("./ReplyBubbleEditor", () => ({ ReplyBubbleEditor: () => <div>Reply bubble room loaded</div> }));
vi.mock("@/components/keeps/RelationshipHub", () => ({ RelationshipHub: () => <div>Profile room loaded</div> }));
vi.mock("@/components/keeps/SharedKeepsakes", () => ({ SharedKeepsakes: () => <div>Keepsake room loaded</div> }));
vi.mock("./SecretsAccessRoom", () => ({ SecretsAccessRoom: () => <div>Secrets room loaded</div> }));
vi.mock("./AccessibilityInspector", () => ({ AccessibilityInspector: () => <div>Accessibility room loaded</div> }));
vi.mock("./OnboardingEditor", () => ({ OnboardingEditor: () => <div>Onboarding room loaded</div> }));

import { CreativeStudio } from "./CreativeStudio";

const source = readFileSync(resolve(process.cwd(), "src/components/desk/CreativeStudio.tsx"), "utf8");
const roomStart = source.indexOf("const ROOMS = [");
const roomEnd = source.indexOf("] as const;", roomStart);
const roomIds = [...source.slice(roomStart, roomEnd).matchAll(/\bid:\s*"([^"]+)"/g)].map(match => match[1] ?? "");

afterEach(() => cleanup());

describe("Creative Studio workroom runtime", () => {
  it("opens every registered workroom without throwing and selects the requested room", () => {
    expect(roomIds).toHaveLength(36);
    for (const room of roomIds) {
      const { container, unmount } = render(<CreativeStudio room={room} userId="synthetic-owner" />);
      const root = container.querySelector(".creative-studio");
      expect(root).toBeInTheDocument();
      expect(root).toHaveAttribute("data-studio-active-room", room);
      expect(root?.textContent?.trim().length).toBeGreaterThan(0);
      unmount();
    }
  });

  it("safely falls back to the overview for an unknown room key", () => {
    const { container } = render(<CreativeStudio room="not-a-real-room" userId="synthetic-owner" />);
    expect(container.querySelector(".creative-studio")).toHaveAttribute("data-studio-active-room", "overview");
  });
});
