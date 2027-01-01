import { Suspense } from "react";
import { ContentApprovalSegment } from "@/components/dashboard/segments/ContentApprovalSegment";
import { TaskManagementSegment } from "@/components/dashboard/segments/TaskManagementSegment";
import { EventManagementSegment } from "@/components/dashboard/segments/EventManagementSegment";
import { PostSchedulingSegment } from "@/components/dashboard/segments/PostSchedulingSegment";
import { AnalyticsSegment } from "@/components/dashboard/segments/AnalyticsSegment";
import { ContentCalendarSegment } from "@/components/dashboard/segments/ContentCalendarSegment";
import { ContentOrganizationSegment } from "@/components/dashboard/segments/ContentOrganizationSegment";
import { ContentIdeasSegment } from "@/components/dashboard/segments/ContentIdeasSegment";
import { ParticipantManagementSegment } from "@/components/dashboard/segments/ParticipantManagementSegment";
import { NotificationsSegment } from "@/components/dashboard/segments/NotificationsSegment";
import { UserManagementSegment } from "@/components/dashboard/segments/UserManagementSegment";
import { OrganizationVerificationSegment } from "@/components/dashboard/segments/OrganizationVerificationSegment";
import { SettingsSegment } from "@/components/dashboard/segments/SettingsSegment";
import { GenericSegmentView } from "@/components/dashboard/segments/GenericSegmentView";

// The admin layout's AdminGuard renders nothing on the server (the session lives in
// sessionStorage), so Next.js cannot validate instant navigation here. Opt out.
export const instant = false;

interface SlugPageProps {
  params: Promise<{
    slug: string[];
  }>;
}

async function SectionContent({ params }: SlugPageProps) {
  const { slug } = await params;
  const mainSegment = slug[0] || "";
  const subpath = slug.slice(1).join("/");
  const currentPath = `/admin/${slug.join("/")}`;
  const sectionName = slug
    .map((s) => s.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()))
    .join(" › ");

  switch (mainSegment) {
    case "content-calendar":
      return <ContentCalendarSegment />;
    case "content-ideas":
      return <ContentIdeasSegment />;
    case "content-organization":
      return <ContentOrganizationSegment />;
    case "content-approval":
      return <ContentApprovalSegment />;
    case "task-management":
      return <TaskManagementSegment />;
    case "events":
      return <EventManagementSegment subpath={subpath} />;
    case "participants":
      return <ParticipantManagementSegment />;
    case "notifications":
      return <NotificationsSegment />;
    case "post-scheduling":
      return <PostSchedulingSegment />;
    case "analytics":
      return <AnalyticsSegment />;
    case "user-management":
      return <UserManagementSegment />;
    case "verification":
      return <OrganizationVerificationSegment />;
    case "settings":
      return <SettingsSegment />;
    default:
      return (
        <GenericSegmentView
          segmentKey={mainSegment}
          title={sectionName}
          path={currentPath}
        />
      );
  }
}

export default function DashboardSectionPage(props: SlugPageProps) {
  return (
    <div className="p-4 sm:p-6 md:p-8 lg:p-10 max-w-[1600px] mx-auto">
      <Suspense
        fallback={
          <div className="rounded-2xl border border-[#E8E1D7] bg-white p-8 shadow-xs animate-pulse">
            <div className="h-4 w-28 bg-stone-200 rounded mb-2" />
            <div className="h-8 w-56 bg-stone-200 rounded mb-4" />
            <div className="h-4 w-64 bg-stone-100 rounded" />
          </div>
        }
      >
        <SectionContent params={props.params} />
      </Suspense>
    </div>
  );
}
