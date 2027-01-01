import Image from "next/image";

import { backendUrl } from "@/lib/api";
import type { User } from "@/lib/types";

const SIZES = {
  sm: { box: "h-10 w-10 text-sm", px: 40 },
  lg: { box: "h-16 w-16 text-2xl", px: 64 },
  xl: { box: "h-24 w-24 text-3xl", px: 96 },
} as const;

type Props = {
  user: Pick<User, "fullName" | "email" | "avatarUrl">;
  size?: keyof typeof SIZES;
  className?: string;
};

/** The user's profile photo, or their initial when there is none. Decorative: pair it with the name. */
export default function UserAvatar({ user, size = "sm", className = "" }: Props) {
  const { box, px } = SIZES[size];
  const initial = (user.fullName?.trim()?.[0] ?? user.email?.[0] ?? "U").toUpperCase();

  if (user.avatarUrl) {
    return (
      <Image
        src={backendUrl(user.avatarUrl)}
        alt=""
        width={px}
        height={px}
        unoptimized
        className={`${box} shrink-0 rounded-full object-cover ${className}`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`${box} flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-secondary font-bold text-white ${className}`}
    >
      {initial}
    </span>
  );
}
