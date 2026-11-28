import type { Metadata } from "next";
import ComingSoon from "@/Components/common/ComingSoon";

export const metadata: Metadata = {
  title: "Privacy Policy | Eventra",
};

export default function PrivacyPage() {
  return (
    <ComingSoon
      title="Privacy Policy"
      description="Our privacy policy is being finalized. Check back soon to see how we protect your data."
    />
  );
}
