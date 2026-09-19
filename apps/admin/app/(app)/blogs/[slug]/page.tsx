import {
  findSeedPost,
  toEditablePost,
  type EditablePost,
} from "../_data/post-store"
import { PostEditorScreen } from "../_components/post-editor-screen"

// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  // Seeded posts resolve on the server for the first paint; drafts created in
  // this browser live in localStorage and resolve inside the client screen.
  const seed = findSeedPost(slug)
  const initialPost: EditablePost | null = seed ? toEditablePost(seed) : null
  return <PostEditorScreen postId={slug} initialPost={initialPost} />
}
