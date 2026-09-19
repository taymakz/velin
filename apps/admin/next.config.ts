import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  transpilePackages: ["@workspace/ui"],
  // The framework name is a fingerprint buyers don't need to publish.
  poweredByHeader: false,
  // Type errors are enforced by the CI typecheck job, not the build: the
  // preview TypeScript toolchain (see the toolchain note in AGENTS.md) makes
  // Next's own --showConfig probe fail to parse on some hosts (Vercel),
  // aborting otherwise-clean builds.
  typescript: { ignoreBuildErrors: true },
  // Product placeholder photos (picsum) rendered through plain <img>
  // (AvatarImage); declared here so a future next/image swap needs no
  // config change.
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "picsum.photos" },
      // Video thumbnails/posters are picsum too; fastly.picsum is the CDN
      // host picsum redirects optimized requests to.
      { protocol: "https", hostname: "fastly.picsum.photos" },
      // Sample-video posters (none today) and future remote media.
      { protocol: "https", hostname: "storage.googleapis.com" },
    ],
  },
  // Cache Components + partial prefetching are on, but the authenticated
  // area is deliberately dynamic: AuthGate renders null until the client
  // /me handshake settles, so no (app) segment can prerender a shell — that
  // is why every page under (app) exports `instant = false`
  // (see apps/admin/AGENTS.md). The flags stay enabled for the
  // unauthenticated routes (auth, manifest, robots) and for future `use cache`
  // adoption; if the session ever becomes server-readable (cookie/JWT check
  // in `(app)/layout.tsx`), the 51 opt-outs can come off and (app) routes
  // would gain real prerendered shells.
  cacheComponents: true,
  partialPrefetching: true,

  // Proxy the /admin/* namespace to a real backend when API_PROXY_TARGET is
  // set (used together with NEXT_PUBLIC_API_TRANSPORT=http, see lib/api.ts).
  // The app's own /api/** route handlers (the two PDF exports) are
  // deliberately NOT proxied — they stay local. A backend under a different
  // prefix: change the `source` here, not the 50+ service URLs.
  async rewrites() {
    const target = process.env.API_PROXY_TARGET
    // No target → no rewrite: the app runs on the mock transport and the
    // local /api route handlers own their namespace.
    if (!target) return []
    return {
      // beforeFiles: an external destination in the default position answers
      // with a 307 redirect instead of proxying (apps/admin/AGENTS.md).
      beforeFiles: [
        { source: "/admin/:path*", destination: `${target}/admin/:path*` },
      ],
    }
  },

  // Deployment hardening baseline (apps/admin/AGENTS.md deploy checklist).
  // Deliberately no Content-Security-Policy: a strict one needs a nonce on
  // the two inline boot scripts (request-time middleware) — a buyer task.
  // No Strict-Transport-Security either: meaningless over the plain HTTP a
  // local `next start` uses; the deployment that terminates TLS adds it.
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          // Stops MIME sniffing of the exported PDFs and remote media.
          { key: "X-Content-Type-Options", value: "nosniff" },
          // The app links out to the storefront; origin-only referrers.
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // An admin panel has no legitimate framing use (clickjacking
          // baseline). Drop this if a CSP with `frame-ancestors 'none'`
          // replaces it — two sources of the same rule drift apart.
          { key: "X-Frame-Options", value: "DENY" },
          // The app asks for none of these (verified across apps/ and ui/).
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ]
  },
}

export default nextConfig
