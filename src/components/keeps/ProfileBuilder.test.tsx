import { useState, type ComponentProps } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ProfileBuilder } from "./ProfileBuilder";

type ProfileDraft = ComponentProps<typeof ProfileBuilder>["profile"];

function ProfileBuilderHarness({ onUploadAvatar = vi.fn(), media = {} }: { onUploadAvatar?: (file: File) => void; media?: { avatar?: string; banner?: string; privateFields?: string[] } }) {
  const [profile, setProfile] = useState<ProfileDraft>({
    username: "first_user",
    displayName: "First User",
    bio: "A little introduction that belongs to me.",
    privateFields: media.privateFields ?? [],
  });
  const [visibility, setVisibility] = useState("private");
  return (
    <ProfileBuilder
      profile={profile}
      setProfile={setProfile}
      visibility={visibility}
      setVisibility={setVisibility}
      avatarPreview={media.avatar ?? ""}
      bannerPreview={media.banner ?? ""}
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
    fireEvent.click(screen.getByRole("button", { name: /Edit profile/ }));

    expect(screen.getByRole("heading", { name: "The little essentials" })).toBeInTheDocument();
    expect(screen.getByText("@first_user")).toBeInTheDocument();
    expect(screen.getByText("A little introduction that belongs to me.", { selector: "p" })).toBeInTheDocument();

    fireEvent.change(screen.getByRole("textbox", { name: /Username/ }), { target: { value: "new_person" } });
    expect(screen.getByText("@new_person")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Advanced editor/ }));
    fireEvent.click(screen.getByRole("button", { name: /Style/ }));
    const lavender = screen.getByRole("button", { name: /Lavender letter/ });
    fireEvent.click(lavender);
    expect(lavender).toHaveAttribute("aria-pressed", "true");
  });


  it("shows uploaded avatar and banner in the owner's preview even when visitor sharing is disabled", () => {
    render(<ProfileBuilderHarness media={{ avatar: "https://cdn.example.test/avatar.jpg", banner: "https://cdn.example.test/banner.jpg", privateFields: ["photoURL", "bannerURL"] }} />);
    fireEvent.click(screen.getByRole("button", { name: /Edit profile/ }));

    const previewLabel = screen.getByText("PROFILE PREVIEW");
    const banner = previewLabel.parentElement;
    expect(banner?.getAttribute("style")).toContain("banner.jpg");
    expect(screen.getAllByRole("img", { name: "Avatar preview" })).toHaveLength(1);
    expect(screen.getByRole("img", { name: "Avatar preview" })).toHaveAttribute("src", "https://cdn.example.test/avatar.jpg");
  });

  it("shows private text in the owner's preview while clearly marking it private", () => {
    render(<ProfileBuilderHarness />);
    fireEvent.click(screen.getByRole("button", { name: /Edit profile/ }));

    fireEvent.click(screen.getByRole("button", { name: /Advanced editor/ }));
    fireEvent.click(screen.getByRole("button", { name: /Privacy/ }));
    const biographyVisibility = screen.getByRole("checkbox", { name: "Biography" });
    expect(biographyVisibility).toBeChecked();
    fireEvent.click(biographyVisibility);

    expect(screen.getByText("A little introduction that belongs to me.", { selector: "p" })).toBeInTheDocument();
    expect(screen.getByText("Private · only you can see this")).toBeInTheDocument();
  });

  it("renders all populated shared text fields in the live preview as they are edited", () => {
    render(<ProfileBuilderHarness />);
    fireEvent.click(screen.getByRole("button", { name: /Edit profile/ }));

    fireEvent.click(screen.getByRole("button", { name: /Advanced editor/ }));
    fireEvent.click(screen.getByRole("button", { name: /About me/ }));
    fireEvent.change(screen.getByRole("textbox", { name: /Hobbies/ }), { target: { value: "Drawing, gaming and reading" } });
    expect(screen.getByText("Drawing, gaming and reading", { selector: "p" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Personal details/ }));
    fireEvent.change(screen.getByRole("textbox", { name: /Love language/i }), { target: { value: "Quality time" } });
    expect(screen.getByText("Quality time", { selector: "p" })).toBeInTheDocument();
  });


  it("keeps the profile read-only until the pencil is pressed and cancels unsaved edits", () => {
    render(<ProfileBuilderHarness />);
    expect(screen.queryByRole("textbox", { name: /Username/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Edit profile/ }));
    fireEvent.change(screen.getByRole("textbox", { name: /Display name/ }), { target: { value: "Temporary name" } });
    fireEvent.click(screen.getByRole("button", { name: /^Cancel$/ }));
    expect(screen.getByText("First User")).toBeInTheDocument();
    expect(screen.queryByText("Temporary name")).not.toBeInTheDocument();
  });

  it("offers gradient controls for profile colors in the simplified editor", () => {
    render(<ProfileBuilderHarness />);
    fireEvent.click(screen.getByRole("button", { name: /Edit profile/ }));
    const background = screen.getByRole("group", { name: /Page background/ });
    fireEvent.click(within(background).getByRole("button", { name: "Gradient" }));
    expect(within(background).getByRole("slider", { name: /Page background gradient angle/ })).toBeInTheDocument();
    expect(within(background).getByLabelText(/Page background gradient HEX 3/)).toBeInTheDocument();
  });

  it("passes a selected avatar file to the persistent upload handler", () => {
    const onUploadAvatar = vi.fn();
    render(<ProfileBuilderHarness onUploadAvatar={onUploadAvatar} />);
    fireEvent.click(screen.getByRole("button", { name: /Edit profile/ }));
    fireEvent.click(screen.getByRole("button", { name: /Advanced editor/ }));

    const file = new File(["avatar"], "portrait.png", { type: "image/png" });
    fireEvent.change(screen.getByLabelText(/Upload avatar/), { target: { files: [file] } });

    expect(onUploadAvatar).toHaveBeenCalledWith(file);
  });
});
