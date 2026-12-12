/** The address of the page. */
type t = {
  /** The address without its "#" and what follows. */
  base: string,
  /** What follows the "#", or "". */
  hash: unit => string,
  /** Calls at each change of the hash. */
  follows: (string => unit) => unit,
}
