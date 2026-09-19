// Mock media library for the رسانه section - deterministic (seeded) so every
// reload shows the same items. Images come from picsum.photos (free, no key,
// seed-stable per URL); videos are the public Google sample bucket MP4s, with
// a picsum poster as the thumbnail. Sizes/dimensions are generated metadata,
// not real file headers.

function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = seed ^ (seed >>> 15)
    t = Math.imul(t, 1 | t)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export type MediaType = "image" | "video"

export type MediaItem = {
  id: string
  type: MediaType
  /** Display name (Persian). */
  name: string
  /** Author/uploader shown in the detail dialog. */
  author: string
  /** Thumbnail URL (always an image, even for videos). */
  thumb: string
  /** Full-resolution URL - the source MP4 for videos. */
  url: string
  width: number
  height: number
  /** File size in bytes (generated metadata). */
  bytes: number
  /** Tiny deterministic SVG data URL used as next/image blur placeholder. */
  blurDataURL: string
  createdAt: Date
}

// Public Google sample videos - no key, CORS-friendly, stable for years.
const SAMPLE_VIDEOS = [
  { file: "BigBuckBunny.mp4", name: "خرگوش بیگ‌باک" },
  { file: "ElephantsDream.mp4", name: "رؤیای فیل‌ها" },
  { file: "ForBiggerBlazes.mp4", name: "شعله‌های بزرگ‌تر" },
  { file: "ForBiggerEscapes.mp4", name: "فرارهای بزرگ‌تر" },
  { file: "ForBiggerFun.mp4", name: "fun بزرگ‌تر" },
  { file: "ForBiggerJoyrides.mp4", name: "تفریحات بزرگ‌تر" },
  { file: "ForBiggerMeltdowns.mp4", name: "فروپاشی بزرگ‌تر" },
  { file: "Sintel.mp4", name: "سینتل" },
  { file: "SubaruOutbackOnStreetAndDirt.mp4", name: "سوبارو در خاک" },
  { file: "TearsOfSteel.mp4", name: "اشک‌های فولاد" },
] as const

const VIDEO_URL_BASE =
  "https://storage.googleapis.com/gtv-videos-bucket/sample/"

const MEDIA_NAMES = [
  "کارت پستال کوهستان",
  "نمای شهری در غروب",
  "کافه‌ای در باران",
  "جاده جنگلی",
  "ساحل شمال",
  "معماری مدرن",
  "گل‌های صحرایی",
  "شب‌های تهران",
  "پرنده مهاجر",
  "کوچه‌بازار قدیمی",
  "آسمان‌خراش‌ها",
  "جنگل مه‌آلود",
  "دریاچه یخی",
  "بیابان لوت",
  "آبشار نلسون",
]

const AUTHORS = [
  "استودیو نگاتیو",
  "مریم عکاس",
  "کالکتیو دوربین",
  "رضا فیلم‌ساز",
  "آرشیو رسانه نُه",
]

const ASPECTS: [number, number][] = [
  [1200, 800],
  [1200, 900],
  [1200, 675],
  [1200, 1200],
]

/** Deterministic per-item blur placeholder: an 8×8 SVG in a muted tone
    derived from the item's seed - enough for next/image's blur-up without a
    roundtrip to generate real LQIPs. */
function blurPlaceholder(rand: () => number): string {
  const hue = Math.floor(rand() * 360)
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='8' height='8'><rect width='8' height='8' fill='hsl(${hue},22%,78%)'/></svg>`
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`
}

export const MEDIA_TOTAL = 480

/** Shared filter predicate for the library - the mock server route filters
    with this before slicing pages, so the browser only ever downloads the
    matches it will actually render. */
export function filterMedia(
  items: MediaItem[],
  params: {
    q?: string | null
    qneg?: boolean
    type?: MediaType[] | null
    smin?: number | null
    smax?: number | null
  }
): MediaItem[] {
  return items.filter((item) => {
    if (params.q) {
      const haystack = `${item.name} ${item.author}`.toLowerCase()
      const hit = haystack.includes(params.q.toLowerCase())
      if (params.qneg ? hit : !hit) return false
    }
    if (
      params.type &&
      params.type.length > 0 &&
      !params.type.includes(item.type)
    )
      return false
    if (
      params.smin !== null &&
      params.smin !== undefined &&
      item.bytes <= params.smin
    )
      return false
    if (
      params.smax !== null &&
      params.smax !== undefined &&
      item.bytes >= params.smax
    )
      return false
    return true
  })
}

function buildMediaItem(i: number): MediaItem {
  const rand = mulberry32((i + 1) * 7919)
  const type: MediaType = rand() < 0.72 ? "image" : "video"
  const [width, height] = ASPECTS[Math.floor(rand() * ASPECTS.length)]!
  const seed = `media-${i}`
  const name =
    type === "video"
      ? SAMPLE_VIDEOS[i % SAMPLE_VIDEOS.length]!.name
      : MEDIA_NAMES[Math.floor(rand() * MEDIA_NAMES.length)]!
  return {
    id: `media-${String(i + 1).padStart(4, "0")}`,
    type,
    name,
    author: AUTHORS[Math.floor(rand() * AUTHORS.length)]!,
    thumb: `https://picsum.photos/seed/${seed}/${Math.round(width / 2)}/${Math.round(height / 2)}`,
    url:
      type === "image"
        ? `https://picsum.photos/seed/${seed}/${width}/${height}`
        : VIDEO_URL_BASE + SAMPLE_VIDEOS[i % SAMPLE_VIDEOS.length]!.file,
    width,
    height,
    bytes: Math.round((0.4 + rand() * 8) * 1024 * 1024),
    blurDataURL: blurPlaceholder(rand),
    createdAt: new Date(Date.now() - Math.floor(rand() * 365) * 24 * 3600_000),
  }
}

export const mediaItems: MediaItem[] = Array.from(
  { length: MEDIA_TOTAL },
  (_, i) => buildMediaItem(i)
)

/** Transport shape - `Date` cannot cross JSON, so the mock sends ISO strings. */
export type WireMedia = Omit<MediaItem, "createdAt"> & { createdAt: string }

export function serializeMedia(item: MediaItem): WireMedia {
  return { ...item, createdAt: item.createdAt.toISOString() }
}

const FA_FORMATTER = new Intl.NumberFormat("fa-IR", {
  maximumFractionDigits: 1,
})

const FA_UNITS = ["بایت", "کیلوبایت", "مگابایت", "گیگابایت"] as const

/** «2.4 مگابایت» - human-readable size with Persian digits. */
export function formatBytes(bytes: number): string {
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < FA_UNITS.length - 1) {
    value /= 1024
    unit++
  }
  const rounded = unit === 0 ? value : Math.round(value * 10) / 10
  return `${FA_FORMATTER.format(rounded)} ${FA_UNITS[unit]}`
}

/** Trigger a real download by blobbing the URL (cross-origin `download`
    attributes are ignored by browsers, so fetch → objectURL → click). */
export async function downloadMedia(item: MediaItem) {
  const res = await fetch(item.url)
  if (!res.ok) {
    throw new Error(`دانلود رسانه ناموفق بود (${res.status})`)
  }
  const blob = await res.blob()
  const objectUrl = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = objectUrl
  a.download = `${item.name}.${item.type === "video" ? "mp4" : "jpg"}`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(objectUrl)
}
