open Tilia

// The address decides the page: the setup, a gift, or a gift that does not
// open. The name of the person who receives is out of reach until the gift
// is open. The open gift shows the name in 3D, or as text when the address
// asks for it (the path "/text/"). A link gives the other look, when the
// browser can draw in 3D: it loads the page again, with the other address.
// Another link gives the full screen, when the browser can. "Make my own"
// opens the setup at the root, in 3D.

type stage = Closed | Opening | Open

type look = Deep | Flat

type view =
  | Reading
  | Setup
  | Broken
  | Gift(Link.gift)

type t = {
  mutable view: view,
  mutable stage: stage,
  /** Counts the openings: each one has its own confetti. */
  mutable round: int,
  /** The last opening had no animation: the system asks for less motion. */
  mutable calm: bool,
  /** The hash read last: an older one that opens later is dropped. */
  mutable hash: string,
  mutable look: look,
  /** The other look can be asked: the browser can draw in 3D. */
  mutable deep: bool,
  /** The 3D look failed: it is not given again. */
  mutable failed: bool,
  /** In the 3D look, all the mushrooms of the name are there. */
  mutable there: bool,
  /** The address of the other look: the same hash, in the other folder. */
  other: string,
  /** The address of "Make my own": the setup page, at the root. */
  own: string,
  /** The page fills the screen. */
  mutable full: bool,
  /** The link to the full screen shows: the browser can, and it is not full. */
  fillable: bool,
  /** Asks the browser for the full screen. */
  fills: unit => unit,
  /** Only when the gift is open. */
  receiver: option<string>,
  reads: string => promise<unit>,
  /** Opens the gift, or plays the animation again. */
  opens: unit => unit,
  /** The animation is at its end. */
  ends: unit => unit,
  /** The 3D look cannot draw: the text takes its place. */
  fails: unit => unit,
  /** All the mushrooms are there: the name comes as text too. */
  grows: unit => unit,
}

let make = (
  ~seal: Seal.t,
  ~motion: Motion.t,
  ~depth: Depth.t,
  ~screen: Screen.t=Screen.none,
  ~path="/",
): t => {
  let text = path->Address.text
  let page = carve(({derived}) => {
    view: Reading,
    stage: Closed,
    round: 0,
    calm: false,
    hash: "",
    look: depth.can() && !motion.calm() && !text ? Deep : Flat,
    deep: depth.can() && !motion.calm(),
    failed: false,
    there: false,
    other: derived((self: t) => path->Address.at(~text=self.look == Deep, self.hash)),
    own: path->Address.root,
    full: false,
    fillable: derived((self: t) => screen.can() && !self.full),
    fills: () => screen.fills(),
    receiver: derived((self: t) =>
      switch (self.view, self.stage) {
      | (Gift(gift), Open) => Some(gift.receiver)
      | _ => None
      }
    ),
    reads: derived((self: t) =>
      async hash => {
        self.hash = hash
        self.stage = Closed
        if hash == "" {
          self.view = Setup
        } else {
          self.view = Reading
          let gift = await hash->Link.opens(~seal)
          if self.hash == hash {
            self.view = switch gift {
            | Some(gift) => Gift(gift)
            | None => Broken
            }
          }
        }
      }
    ),
    opens: derived((self: t) =>
      () =>
        if self.stage != Opening {
          self.round = self.round + 1
          self.there = false
          self.calm = motion.calm()

          // Less motion: the text, with no 3D.
          self.deep = !self.calm && !self.failed && depth.can()
          if !self.deep {
            self.look = Flat
          }
          self.stage = self.calm ? Open : Opening
        }
    ),
    ends: derived((self: t) =>
      () =>
        if self.stage == Opening {
          self.stage = Open
        }
    ),
    grows: derived((self: t) =>
      () =>
        if self.stage == Open {
          self.there = true
        }
    ),
    fails: derived((self: t) =>
      () => {
        self.failed = true
        self.deep = false
        self.look = Flat
      }
    ),
  })
  screen.follows(full => page.full = full)
  page
}
