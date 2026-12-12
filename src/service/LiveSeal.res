// AES-GCM, by the Web Crypto of the browser (and of Node, in the tests).
//
//   version (1 byte) | key (16 bytes) | the encrypted bytes and their check
//
// in base64url. Each text has a new key, used one time only, so the nonce can
// be fixed: it is all zeros, and is not in the text.

let seals: Uint8Array.t => promise<string> = %raw(`async bytes => {
  const key = crypto.getRandomValues(new Uint8Array(16))
  const aes = await crypto.subtle.importKey("raw", key, "AES-GCM", false, ["encrypt"])
  const hidden = await crypto.subtle.encrypt({ name: "AES-GCM", iv: new Uint8Array(12) }, aes, bytes)
  const all = new Uint8Array(17 + hidden.byteLength)
  all[0] = 1
  all.set(key, 1)
  all.set(new Uint8Array(hidden), 17)
  return btoa(String.fromCharCode(...all)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "")
}`)

let opens: string => promise<option<Uint8Array.t>> = %raw(`async text => {
  try {
    const all = Uint8Array.from(atob(text.replaceAll("-", "+").replaceAll("_", "/")), c => c.charCodeAt(0))
    if (all[0] !== 1) return undefined
    const aes = await crypto.subtle.importKey("raw", all.slice(1, 17), "AES-GCM", false, ["decrypt"])
    return new Uint8Array(
      await crypto.subtle.decrypt({ name: "AES-GCM", iv: new Uint8Array(12) }, aes, all.slice(17)),
    )
  } catch {
    return undefined
  }
}`)

let make = (): Seal.t => {seals, opens}
