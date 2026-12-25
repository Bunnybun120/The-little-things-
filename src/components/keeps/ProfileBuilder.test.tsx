import { useState, type ComponentProps } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ProfileBuilder } from "./ProfileBuilder";

type ProfileDraft = ComponentProps<typeof ProfileBuilder>["profile"];

function ProfileBuilderHarness({ onUploadAvatar = vi.fn() }: { onUploadAvatar?: (file: File) => void }) {
  const [profile, setProfile] = useState<ProfileDraft>({
    username: "first_user",
    displayName: "First User",
    bio: "A little introduction that belongs to me.",
    privateFields: [] as string[],
  });
  const [visibility, setVisibility] = useState("private");
  return (
    <ProfileBuilder
      profile={profile}
      setProfile={setProfile}
      visibility={visibility}
      setVisibility={setVisibility}
      avatarPreview=""
      bannerPreview=""
      onUploadAvatar={onUploadAvatar}
      onUploadBanner={vi.fn()}
      onUploadGallery={vi.fn()}
      galleryPreviews={[]}
      onSave={vi.fn()}
      saving={false}
      profileLoaded
      onRetryLoad={vi.fn()}
    />
  );
}

describe("ProfileBuilder social profile experience", () => {
  it("shows identity, a live profile preview, and visual appearance choices", () => {
    render(<ProfileBuilderHarness />);

    expect(screen.getByRole("heading", { name: "Make yourself at home." })).toBeInTheDocument();
    expect(screen.getByText("@first_user")).toBeInTheDocument();
    expect(screen.getByText("A little introduction that belongs to me.", { selector: "p" })).toBeInTheDocument();

    fireEvent.change(screen.getByRole("textbox", { name: /Username/ }), { target: { value: "new_person" } });
    expect(screen.getByText("@new_person")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Appearance/ }));
    const lavender = screen.getByRole("button", { name: /Lavender letter/ });
    fireEvent.click(lavender);
    expect(lavender).toHaveAttribute("aria-pressed", "true");
  });

  it("hides a profile field from the live visitor preview when it is marked private", () => {
    render(<ProfileBuilderHarness />);

    fireEvent.click(screen.getByRole("button", { name: /Privacy/ }));
    const biographyVisibility = screen.getByRole("checkbox", { name: "Biography" });
    expect(biographyVisibility).toBeChecked();
    fireEvent.click(biographyVisibility);

    expect(screen.queryByText("A little introduction that belongs to me.", { selector: "p" })).not.toBeInTheDocument();
  });

  it("passes a selected avatar file to the persistent upload handler", () => {
    const onUploadAvatar = vi.fn();
    render(<ProfileBuilderHarness onUploadAvatar={onUploadAvatar} />);

    const file = new File(["avatar"], "portrait.png", { type: "image/png" });
    fireEvent.change(screen.getByLabelText(/Upload avatar/), { target: { files: [file] } });

    expect(onUploadAvatar).toHaveBeenCalledWith(file);
  });
});
