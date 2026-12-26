import { useState, type ComponentProps } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import { ProfileBuilder } from "@/components/keeps/ProfileBuilder";

function ProfileEditorSmoke() {
  const [profile, setProfile] = useState<ComponentProps<typeof ProfileBuilder>["profile"]>({
    username: "responsive_preview",
    displayName: "A little preview",
    bio: "A sample profile used only to check the editor layout on phones and tablets.",
    status: "Testing the little details ♡",
    statusBubbleStyle: "thinking",
    statusBubbleBackgroundColor: "linear-gradient(135deg, #f7b5cc 0%, #c6b8f4 50%, #f4dfb4 100%)",
    statusBubbleTextColor: "#35283a",
    statusBubbleBorderColor: "#a94d70",
    profileBackgroundColor: "linear-gradient(135deg, #fbe4e9 0%, #e9e4fb 50%, #fff8f7 100%)",
    profileSurfaceColor: "#fffaf7",
    profileAccentColor: "#a94d70",
    profileTextColor: "#35283a",
    privateFields: [] as string[],
  });
  const [visibility, setVisibility] = useState("public");
  return (
    <main className="mx-auto w-full max-w-7xl p-3 sm:p-5">
      <ProfileBuilder
        profile={profile}
        setProfile={setProfile}
        visibility={visibility}
        setVisibility={setVisibility}
        onUploadAvatar={() => undefined}
        onUploadBanner={() => undefined}
        onUploadGallery={() => undefined}
        galleryPreviews={[]}
        onSave={() => undefined}
        saving={false}
        profileLoaded
        onRetryLoad={() => undefined}
        firstSetup={false}
      />
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<ProfileEditorSmoke />);
