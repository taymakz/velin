import { PageHeader } from "@/components/layout/page-header"

import { CreatePostButton } from "./_components/create-post-button"
import { PostsTable } from "./_components/posts-table"

// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "نوشته‌ها" }

export default function BlogListPage() {
  return (
    <div className="flex min-h-full flex-col gap-6">
      <PageHeader title="نوشته‌ها">
        <CreatePostButton />
      </PageHeader>
      <div className="min-w-0">
        <div className="px-4 pb-6 lg:px-6">
          <PostsTable />
        </div>
      </div>
    </div>
  )
}
