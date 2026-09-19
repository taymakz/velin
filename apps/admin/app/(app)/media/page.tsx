import { PageHeader } from "@/components/layout/page-header"

import { MediaGallery } from "./_components/media-gallery"

// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "رسانه ها" }

export default function MediaPage() {
  return (
    <div className="flex min-h-full flex-col gap-6">
      {/* Early connection setup for the image/video origins so the first
          thumbnails don't pay DNS+TLS on the critical path. */}
      <link rel="preconnect" href="https://picsum.photos" />
      <link
        rel="preconnect"
        href="https://fastly.picsum.photos"
        crossOrigin=""
      />
      <link
        rel="preconnect"
        href="https://storage.googleapis.com"
        crossOrigin=""
      />
      <PageHeader title="رسانه ها" />
      <div className="min-w-0 px-4 pb-6 lg:px-6">
        <MediaGallery />
      </div>
    </div>
  )
}
