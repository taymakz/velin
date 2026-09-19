import type { MetadataRoute } from "next"

// This is an admin panel - nothing in it belongs in a search index. Buyers
// who add public pages must edit this file (and the root metadata's `robots`
// field) to opt those routes back in. No sitemap: an admin panel has nothing
// to publish, and an empty one is worse than none.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", disallow: "/" },
  }
}
