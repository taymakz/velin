import { getEditableProduct } from "../_data/product-store"
import { ProductDetailScreen } from "./_components/product-detail-screen"

// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "جزئیات محصول" }
export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{
    id: string
  }>
}) {
  const { id } = await params
  // Seeded products resolve on the server for the first paint; products
  // created in this browser live in localStorage and resolve inside the
  // client screen.
  const seed = getEditableProduct(id) ?? null
  return <ProductDetailScreen productId={id} initialProduct={seed} />
}
