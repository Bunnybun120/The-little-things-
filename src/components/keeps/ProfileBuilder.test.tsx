import { useState, type ComponentProps } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ProfileBuilder } from "./ProfileBuilder";

type ProfileDraft = ComponentProps<typeof ProfileBuilder>["profile"];

function ProfileBuilderHarness({ onUploadAvatar = vi.fn(), onUploadBanner = vi.fn(), media = {} }: { onUploadAvatar?: (file: File) => void; onUploadBanner?: (file: File) => void; media?: { avatar?: string; banner?: string; status?: string; privateFields?: string[]; defaultPrivacy?: boolean } }) {
  const [profile, setProfile] = useState<ProfileDraft>({
    username: "first_user",
    displayName: "First User",
    bio: "A little introduction that belongs to me.",
    status: media.status ?? "",
    ...(media.defaultPrivacy ? {} : { privateFields: media.privateFields ?? [] }),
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
      onUploadBanner={onUploadBanner}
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

    expect(screen.getByRole("heading", { name: "Your profile, at a glance" })).toBeInTheDocument();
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


  it("keeps the presence dot attached to the avatar and updates when presence changes", () => {
    render(<ProfileBuilderHarness media={{ status: "Here for a little while" }} />);
    fireEvent.click(screen.getByRole("button", { name: /Edit profile/ }));

    expect(screen.getByRole("img", { name: /online presence/ })).toBeInTheDocument();
    expect(screen.getByText("Here for a little while")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Advanced editor/ }));
    fireEvent.click(screen.getByRole("button", { name: /Style/ }));
    fireEvent.click(screen.getByText("Discord-style status bubble").closest("summary")!);
    fireEvent.change(screen.getByRole("combobox", { name: "Presence" }), { target: { value: "dnd" } });
    expect(screen.getByRole("img", { name: "dnd presence" })).toBeInTheDocument();
  });

  it("shows uploaded avatar and banner in the owner's preview even when visitor sharing is disabled", () => {
    render(<ProfileBuilderHarness media={{ avatar: "https://cdn.example.test/avatar.gif", banner: "https://cdn.example.test/banner.gif", privateFields: ["photoURL", "bannerURL"] }} />);
    fireEvent.click(screen.getByRole("button", { name: /Edit profile/ }));

    const previewLabel = screen.getByText("PROFILE PREVIEW");
    const banner = previewLabel.parentElement;
    expect(banner?.getAttribute("style")).toContain("banner.gif");
    expect(screen.getAllByRole("img", { name: "Avatar preview" })).toHaveLength(1);
    expect(screen.getByRole("img", { name: "Avatar preview" })).toHaveAttribute("src", "https://cdn.example.test/avatar.gif");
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

  it("offers gradient controls in the advanced style editor", () => {
    render(<ProfileBuilderHarness />);
    fireEvent.click(screen.getByRole("button", { name: /Edit profile/ }));
    fireEvent.click(screen.getByRole("button", { name: /Advanced editor/ }));
    fireEvent.click(screen.getByRole("button", { name: /Style/ }));
    fireEvent.click(screen.getByText("Custom profile colors & gradients").closest("summary")!);
    const background = screen.getByRole("group", { name: /Page background/ });
    fireEvent.click(within(background).getByRole("button", { name: "Gradient" }));
    expect(within(background).getByRole("slider", { name: /Page background gradient angle/ })).toBeInTheDocument();
    expect(within(background).getByLabelText(/Page background gradient HEX 3/)).toBeInTheDocument();
  });



  it("applies a custom HEX status bubble color immediately in the advanced style editor", () => {
    render(<ProfileBuilderHarness media={{ status: "A little status" }} />);
    fireEvent.click(screen.getByRole("button", { name: /Edit profile/ }));
    fireEvent.click(screen.getByRole("button", { name: /Advanced editor/ }));
    fireEvent.click(screen.getByRole("button", { name: /Style/ }));
    fireEvent.click(screen.getByText("Discord-style status bubble").closest("summary")!);
    const bubble = screen.getByRole("group", { name: "Bubble background" });
    fireEvent.change(within(bubble).getByLabelText("Bubble background HEX value"), { target: { value: "#123456" } });
    expect(screen.getByText("A little status").closest("[data-bubble-style]")?.getAttribute("style")).toContain("rgb(18, 52, 86)");
  });

  it("accepts animated GIF files for both avatar and banner uploads", () => {
    const onUploadAvatar = vi.fn();
    const onUploadBanner = vi.fn();
    render(<ProfileBuilderHarness onUploadAvatar={onUploadAvatar} onUploadBanner={onUploadBanner} />);
    fireEvent.click(screen.getByRole("button", { name: /Edit profile/ }));
    fireEvent.click(screen.getByRole("button", { name: /Advanced editor/ }));

    const avatar = new File(["GIF89a"], "avatar.gif", { type: "image/gif" });
    const banner = new File(["GIF89a"], "banner.gif", { type: "image/gif" });
    fireEvent.change(screen.getByLabelText(/Upload avatar/), { target: { files: [avatar] } });
    fireEvent.change(screen.getByLabelText(/Upload banner/), { target: { files: [banner] } });

    expect(onUploadAvatar).toHaveBeenCalledWith(avatar);
    expect(onUploadBanner).toHaveBeenCalledWith(banner);
  });

  it("keeps every personal detail private by default and does not offer a misleading username privacy toggle", () => {
    render(<ProfileBuilderHarness media={{ defaultPrivacy: true }} />);
    fireEvent.click(screen.getByRole("button", { name: /Edit profile/ }));
    fireEvent.click(screen.getByRole("button", { name: /Advanced editor/ }));
    fireEvent.click(screen.getByRole("button", { name: /Privacy/ }));

    for (const label of ["Status", "Biography", "Age", "Anniversary", "Views on conversion", "Views on abortion", "Views on LGBTQ+ topics"]) {
      expect(screen.getByRole("checkbox", { name: label })).not.toBeChecked();
    }
    expect(screen.queryByRole("checkbox", { name: "Username" })).not.toBeInTheDocument();
  });

  it("lets the owner customize the presence indicator shape and color", () => {
    render(<ProfileBuilderHarness />);
    fireEvent.click(screen.getByRole("button", { name: /Edit profile/ }));
    fireEvent.click(screen.getByRole("button", { name: /Advanced editor/ }));
    fireEvent.click(screen.getByRole("button", { name: /Style/ }));
    fireEvent.click(screen.getByText("Discord-style status bubble").closest("summary")!);

    const shapeSelect = screen.getByRole("combobox", { name: "Presence shape" });
    const colorInput = screen.getByLabelText("Presence color");
    expect(shapeSelect).not.toBeNull();
    expect(colorInput).not.toBeNull();
    fireEvent.change(shapeSelect!, { target: { value: "star" } });
    fireEvent.change(colorInput!, { target: { value: "#a855f7" } });
    expect(shapeSelect).toHaveValue("star");
    expect(colorInput).toHaveValue("#a855f7");
  });

  it("keeps the editor fluid below desktop width for phone and tablet layouts", () => {
    render(<ProfileBuilderHarness />);
    fireEvent.click(screen.getByRole("button", { name: /Edit profile/ }));
    const layout = document.querySelector(".profile-editor-layout");
    expect(layout).toHaveClass("grid", "min-w-0", "gap-5");
    expect(layout?.className).toContain("xl:grid-cols-[minmax(0,1fr)_minmax(300px,.82fr)]");
    expect(layout?.className).not.toMatch(/grid-cols-\\[[^\\]]+\\]/);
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
  it("exposes presence visibility in quick edit", () => {
    render(<ProfileBuilderHarness media={{ status: "A little status" }} />);
    fireEvent.click(screen.getByRole("button", { name: /Edit profile/ }));
    expect(screen.getByRole("checkbox", { name: "Show presence indicator" })).toBeChecked();
  });

  it("lets the owner hide the presence indicator from quick edit without changing its state", () => {
    render(<ProfileBuilderHarness media={{ status: "A little status" }} />);
    fireEvent.click(screen.getByRole("button", { name: /Edit profile/ }));
    const visibility = screen.getByRole("checkbox", { name: "Show presence indicator" });
    expect(visibility).toBeChecked();
    fireEvent.click(visibility);
    expect(screen.queryByRole("img", { name: /online presence/ })).not.toBeInTheDocument();
    fireEvent.click(visibility);
    expect(screen.getByRole("img", { name: /online presence/ })).toBeInTheDocument();
  });

  it("renders the thought-cloud status style with its own silhouette and tail treatment", () => {
    render(<ProfileBuilderHarness media={{ status: "Thinking…" }} />);
    fireEvent.click(screen.getByRole("button", { name: /Edit profile/ }));
    fireEvent.click(screen.getByRole("button", { name: /Advanced editor/ }));
    fireEvent.click(screen.getByRole("button", { name: /Style/ }));
    fireEvent.click(screen.getByText("Discord-style status bubble").closest("summary")!);
    fireEvent.change(screen.getByLabelText("Bubble style"), { target: { value: "thinking" } });
    const bubbleText = screen.getByText("Thinking…");
    expect(bubbleText.closest("[data-bubble-style]")).toHaveAttribute("data-bubble-style", "thinking");
    expect(bubbleText.closest("[data-bubble-style]")).toHaveClass("is-thinking");
  });

  it("provides add, edit, reorder, and remove controls for profile collections", () => {
    render(<ProfileBuilderHarness />);
    fireEvent.click(screen.getByRole("button", { name: /Edit profile/ }));
    fireEvent.click(screen.getByRole("button", { name: /Advanced editor/ }));
    fireEvent.click(screen.getByRole("button", { name: /About me/ }));

    fireEvent.click(screen.getByText("Board collections").closest("summary")!);
    fireEvent.click(screen.getByRole("button", { name: /Add Board item/i }));
    const title = screen.getByRole("textbox", { name: "Title" });
    fireEvent.change(title, { target: { value: "A favorite game" } });
    expect(title).toHaveValue("A favorite game");
    fireEvent.click(screen.getByRole("button", { name: /Remove/ }));
    expect(screen.queryByRole("textbox", { name: "Title" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByText("Visual collection of things you want").closest("summary")!);
    fireEvent.click(screen.getByRole("button", { name: /Add Wishlist item/i }));
    expect(screen.getByRole("textbox", { name: "Artwork image HTTPS URL" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Price (optional)" })).toBeInTheDocument();

    fireEvent.click(screen.getByText("Share to Activity").closest("summary")!);
    fireEvent.click(screen.getByRole("button", { name: /Add Activity update/i }));
    expect(screen.getByLabelText("Activity date")).toBeInTheDocument();
  });

  it("exposes separate privacy switches for Board, Activity, and Wishlist", () => {
    render(<ProfileBuilderHarness media={{ defaultPrivacy: true }} />);
    fireEvent.click(screen.getByRole("button", { name: /Edit profile/ }));
    fireEvent.click(screen.getByRole("button", { name: /Advanced editor/ }));
    fireEvent.click(screen.getByRole("button", { name: /Privacy/ }));
    fireEvent.click(screen.getByText("Collections").closest("summary")!);
    for (const field of ["Board", "Activity", "Wishlist"]) {
      expect(screen.getByRole("checkbox", { name: field })).not.toBeChecked();
    }
  });

});
