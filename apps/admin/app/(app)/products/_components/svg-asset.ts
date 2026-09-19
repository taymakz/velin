/** Vector-only: a raster version would need one file per rendered size. */
export const SVG_ACCEPT = ".svg,image/svg+xml"
export const MAX_SVG_BYTES = 256 * 1024

/** How a stored vector asset looks in the local registries. */
export type SvgAsset = {
  dataUrl: string
  /** Original file name, shown in the upload list. */
  name: string
  /** Bytes. */
  size: number
}

export function isSvgFile(file: File): boolean {
  return (
    file.type === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg")
  )
}

/** Rebuilds a `File` from a stored asset so the upload list can show it. */
export function svgAssetToFile(asset: SvgAsset): File {
  const [meta = "", encoded = ""] = asset.dataUrl.split(",")
  const mime = /data:([^;]+)/.exec(meta)?.[1] ?? "image/svg+xml"
  const binary = atob(encoded)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return new File([bytes], asset.name, { type: mime })
}
