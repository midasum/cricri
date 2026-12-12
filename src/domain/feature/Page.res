open Tilia

// The address decides the page: the setup, a gift, or a gift that does not
// open. The name of the person who receives is out of reach until the gift
// is open.

type stage = Closed | Opening | Open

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
  /** Only when the gift is open. */
  receiver: option<string>,
  reads: string => promise<unit>,
  /** Opens the gift, or plays the animation again. */
  opens: unit => unit,
  /** The animation is at its end. */
  ends: unit => unit,
}

let make = (~seal: Seal.t, ~motion: Motion.t): t =>
  carve(({derived}) => {
    view: Reading,
    stage: Closed,
    round: 0,
    calm: false,
    hash: "",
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
          self.calm = motion.calm()
          self.stage = self.calm ? Open : Opening
        }
    ),
    ends: derived((self: t) =>
      () =>
        if self.stage == Opening {
          self.stage = Open
        }
    ),
  })
