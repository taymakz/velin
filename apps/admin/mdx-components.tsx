import type { ComponentProps } from "react"

/**
 * Markdown element mapping for MDX pages (changelog), passed to
 * next-mdx-remote's `components` prop. Persian prose: relaxed line-height,
 * muted body, primary links.
 */
export const changelogComponents = {
  h1: ({ children }: { children?: React.ReactNode }) => (
    <h1 className="text-xl font-semibold">{children}</h1>
  ),
  h2: ({ children }: { children?: React.ReactNode }) => (
    <h2 className="mt-8 text-lg font-medium">{children}</h2>
  ),
  h3: ({ children }: { children?: React.ReactNode }) => (
    <h3 className="mt-6 text-base font-medium">{children}</h3>
  ),
  p: ({ children }: { children?: React.ReactNode }) => (
    <p className="mt-3 text-sm leading-7 text-muted-foreground">{children}</p>
  ),
  ul: ({ children }: { children?: React.ReactNode }) => (
    <ul className="mt-3 flex list-disc flex-col gap-1.5 ps-5 text-sm leading-7 text-muted-foreground">
      {children}
    </ul>
  ),
  ol: ({ children }: { children?: React.ReactNode }) => (
    <ol className="mt-3 flex list-decimal flex-col gap-1.5 ps-5 text-sm leading-7 text-muted-foreground">
      {children}
    </ol>
  ),
  a: ({
    href,
    children,
  }: {
    href?: ComponentProps<"a">["href"]
    children?: React.ReactNode
  }) => (
    <a
      href={href}
      className="font-medium text-primary underline underline-offset-4"
    >
      {children}
    </a>
  ),
  hr: () => <hr className="my-8 border-border" />,
}
