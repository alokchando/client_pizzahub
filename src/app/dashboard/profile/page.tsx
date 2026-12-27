import type { Metadata } from "next";

import { ProfileSettings } from "@/components/dashboard/profile-settings";

export const metadata: Metadata = {
  title: "Profile Settings",
  description:
    "Update your PizzaHub display name, profile photo, and vendor business name.",
};

export default function ProfileSettingsPage() {
  return <ProfileSettings />;
}
