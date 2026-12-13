/** The full screen. `can` is true when the browser can give it to the page:
 * not on an iPhone. `fills` asks for it. `follows` calls back each time the
 * page gets it or leaves it, also by the way of the browser (back, Esc). */
type t = {can: unit => bool, fills: unit => unit, follows: (bool => unit) => unit}

/** A browser with no full screen. */
let none: t = {can: () => false, fills: () => (), follows: _ => ()}
