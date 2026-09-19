import { createApiStack } from "@workspace/ui/lib/api-core"

import { httpTransport, resolveTransportMode } from "@/lib/http-transport"
import { mockTransport } from "@/lib/mock/server"

/**
 * The client is real, the transport is swappable: by default everything goes
 * through the local mock transport (localStorage DB + simulated latency).
 * `NEXT_PUBLIC_API_TRANSPORT=http` (build time) talks to your real backend
 * through the `/admin` rewrite in `next.config.ts` instead. The `apiClient`
 * call surface is unchanged, so services read exactly like their
 * real-backend counterparts either way.
 */

// Literal member expression: Next inlines NEXT_PUBLIC_* only in this shape.
const mode = resolveTransportMode(process.env.NEXT_PUBLIC_API_TRANSPORT)

export const apiClient = createApiStack({
  transport: mode === "http" ? httpTransport : mockTransport,
}).createApiClient()
