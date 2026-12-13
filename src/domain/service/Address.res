/** The address of the page. */
type t = {
  /** The address without its "#" and what follows. */
  base: string,
  /** What follows the "#", or "". */
  hash: unit => string,
  /** Calls at each change of the hash. */
  follows: (string => unit) => unit,
}

// The text look has its own page, in the folder "text/" at the root of the
// site: "/text/#…" shows the gift as text, "/#…" in 3D.

/** The path asks for the text look: it ends with "/text/", "/text" or
 * "/text/index.html". */
let text = (path: string) => /\/text(\/(index\.html)?)?$/->RegExp.test(path)

/** The root of the site: the path without "text/" and "index.html". */
let root = (path: string) => path->String.replaceRegExp(/\/(text\/?)?(index\.html)?$/, "/")

/** The page in a look, at the same root, with what follows the "#". */
let at = (path: string, ~text: bool, hash: string) =>
  root(path) ++ (text ? "text/" : "") ++ (hash == "" ? "" : "#" ++ hash)
