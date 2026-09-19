import Link from "next/link"
import Image from "next/image"

import { ChevronSpreadIcon } from "@workspace/ui/components/button-link"

import type { ChangelogEntry } from "../_content/releases"

/**
 * One changelog row: thumbnail, date, title, summary and a details link.
 * Adapted from ncdai's experience-01 lined layout - one full-width card
 * per row, RTL, on our own tokens (no foreign theme utilities).
 */
export function ChangelogCard({ release }: { release: ChangelogEntry }) {
  return (
    <Link
      href={`/changelog/${release.slug}`}
      className="group/button flex gap-4 rounded-xl border bg-card p-4 transition-colors hover:border-foreground/25"
    >
      {/* Placeholder art via next/image; the picsum hosts are already
          allow-listed in next.config.ts. */}
      <Image
        src={release.image}
        alt=""
        width={176}
        height={99}
        loading="lazy"
        className="aspect-video w-44 shrink-0 rounded-lg border object-cover max-sm:hidden"
      />
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="text-xss text-muted-foreground tabular-nums">
          {release.date}
        </span>
        <span className="text-base font-medium">{release.title}</span>
        <span className="line-clamp-2 text-sm leading-6 text-muted-foreground">
          {release.summary}
        </span>
        <span className="mt-auto flex items-center gap-1 pt-1 text-xs font-medium text-primary">
          مشاهده جزئیات
          <ChevronSpreadIcon size={14} />
        </span>
      </span>
    </Link>
  )
}
