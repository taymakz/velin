import { readFile } from "node:fs/promises"
import path from "node:path"
import { notFound } from "next/navigation"
import { MDXRemote } from "next-mdx-remote/rsc"

import { Spacer } from "@workspace/ui/components/spacer"
import { ButtonLink } from "@workspace/ui/components/button-link"
import { PageHeader } from "@/components/layout/page-header"
import { CHANGELOG_ENTRIES } from "../_content/releases"
import { changelogComponents } from "@/mdx-components"
import { BackChevron } from "../_components/back-chevron"

// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false

export function generateStaticParams() {
  return CHANGELOG_ENTRIES.map((release) => ({ slug: release.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const release = CHANGELOG_ENTRIES.find((entry) => entry.slug === slug)
  return { title: release ? release.title : "گزارش تغییرات" }
}

export default async function ChangelogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const release = CHANGELOG_ENTRIES.find((entry) => entry.slug === slug)
  if (!release) notFound()

  let source: string
  try {
    source = await readFile(
      path.join(
        process.cwd(),
        "app",
        "(app)",
        "changelog",
        "_content",
        `${slug}.mdx`
      ),
      "utf8"
    )
  } catch {
    notFound()
  }

  return (
    <div className="flex min-h-full flex-col">
      {/* Sticky header on all sizes (carries the sidebar toggle). Direct
          flex child so sticky tracks the whole scroll container. */}
      <PageHeader title={release.title} />
      <div className="px-4 pb-6 lg:px-6">
      {/* Same column as profile pages: centered max-w-2xl with 64 air on
            top - the MDX h1 is the page title, so no shell header here. */}
      <div className="mx-auto w-full max-w-2xl pb-8">
        <Spacer height={64} />
        <ButtonLink
          href="/changelog"
          variant="link"
          size="sm"
          className="mb-6 h-auto text-xs text-muted-foreground hover:text-foreground"
          leadingIcon={BackChevron}
        >
          بازگشت به گزارش تغییرات
        </ButtonLink>
        <p className="mb-2 text-xs text-muted-foreground tabular-nums">
          {release.date}
        </p>
        <MDXRemote source={source} components={changelogComponents} />
        </div>
      </div>
    </div>
  )
}
