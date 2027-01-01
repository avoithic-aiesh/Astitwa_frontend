import type { ReactNode } from "react";

import {
  ORGANIZATION_TYPE_LABELS,
  type OrganizationApplication,
} from "@/lib/organization";

const NOT_GIVEN = "Not provided";

/** Read-only view of the details an organization gave for verification. */
export default function ApplicationDetails({ application }: { application: OrganizationApplication }) {
  const rows: { label: string; value: ReactNode }[] = [
    {
      label: "Organization type",
      value: application.organizationType ? ORGANIZATION_TYPE_LABELS[application.organizationType] : NOT_GIVEN,
    },
    { label: "Registration number", value: application.registrationNumber ?? NOT_GIVEN },
    { label: "PAN number", value: application.panNumber ?? NOT_GIVEN },
    { label: "Contact phone", value: application.contactPhone ?? NOT_GIVEN },
    { label: "Address", value: application.address ?? NOT_GIVEN },
    {
      label: "Website",
      value: application.website ? (
        <a
          href={application.website}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="break-all text-primary hover:underline"
        >
          {application.website}
        </a>
      ) : (
        NOT_GIVEN
      ),
    },
  ];

  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
      {rows.map((row) => (
        <div key={row.label}>
          <dt className="text-muted">{row.label}</dt>
          <dd className="font-medium text-foreground">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
