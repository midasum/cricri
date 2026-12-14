// What the pages need of the browser.

let copies: string => promise<bool> = %raw(`async text => {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}`)
let clipboard: Clipboard.t = {copies: copies}

let calm: unit => bool = %raw(`() => matchMedia("(prefers-reduced-motion: reduce)").matches`)
let motion: Motion.t = {calm: calm}

let can: unit => bool = %raw(`() => {
  if (typeof WebAssembly !== "object") return false
  try { return !!document.createElement("canvas").getContext("webgl2") } catch { return false }
}`)
let depth: Depth.t = {can: can}

let fullCan: unit => bool = %raw(`() =>
  !!document.fullscreenEnabled && typeof document.documentElement.requestFullscreen === "function"`)
let fills: unit => unit = %raw(`() => {
  document.documentElement.requestFullscreen({ navigationUI: "hide" }).catch(() => {})
}`)
let fullFollows: (bool => unit) => unit = %raw(`calls =>
  addEventListener("fullscreenchange", () => calls(!!document.fullscreenElement))`)
let screen: Screen.t = {can: fullCan, fills, follows: fullFollows}

/** The path of the page: "/", or "/text/" for the text look. */
let path: unit => string = %raw(`() => location.pathname`)

// The links of a draw are at the root, never in "text/": each person chooses
// their own look.
let origin: unit => string = %raw(`() => location.origin`)
let base = () => origin() ++ path()->Address.root
let hash: unit => string = %raw(`() => location.hash.slice(1)`)
let follows: (string => unit) => unit = %raw(`calls =>
  addEventListener("hashchange", () => calls(location.hash.slice(1)))`)
let address = (): Address.t => {base: base(), hash, follows}

let languages: unit => array<
  string,
> = %raw(`() => [...(navigator.languages ?? [navigator.language])]`)

// The chosen language stays in the browser. A browser that refuses to keep it
// (a private window) only forgets it.
let reads: unit => option<string> = %raw(`() => {
  try { return localStorage.getItem("cricri.language") ?? undefined } catch { return undefined }
}`)
let keeps: string => unit = %raw(`code => {
  try { localStorage.setItem("cricri.language", code) } catch {}
}`)
let store: Store.t = {reads, keeps}
