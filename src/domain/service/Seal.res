/** Encryption. A sealed text holds its own key, and is safe in a URL. */
type t = {
  seals: Uint8Array.t => promise<string>,
  /** None when the text is damaged, or is not a sealed text. */
  opens: string => promise<option<Uint8Array.t>>,
}
