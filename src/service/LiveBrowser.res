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

let base: unit => string = %raw(`() => location.href.split("#")[0]`)
let hash: unit => string = %raw(`() => location.hash.slice(1)`)
let follows: (string => unit) => unit = %raw(`calls =>
  addEventListener("hashchange", () => calls(location.hash.slice(1)))`)
let address = (): Address.t => {base: base(), hash, follows}

let languages: unit => array<
  string,
> = %raw(`() => [...(navigator.languages ?? [navigator.language])]`)
