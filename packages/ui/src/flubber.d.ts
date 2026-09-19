declare module "flubber" {
  export function interpolate(
    from: string,
    to: string,
    options?: unknown
  ): (t: number) => string
  export function interpolateAll(
    from: string[],
    to: string[],
    options?: unknown
  ): (t: number) => string[]
}
