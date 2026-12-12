// Pieces of paper that fly out of the box and fall. Each has its own way,
// counted from its number, so nothing is kept.

let count = 70

/** A number from 0 to 1 that looks random, for a piece and one of its traits. */
let trait = (piece: int, which: int): float => {
  let wave = Math.sin(piece->Int.toFloat *. 12.9898 +. which->Int.toFloat *. 78.233) *. 43758.5453
  wave -. Math.floor(wave)
}

external style: dict<string> => JsxDOM.style = "%identity"

@react.component
let make = () =>
  <div className="confetti" ariaHidden=true>
    {Array.fromInitializer(~length=count, at => {
      let between = (which, from, to) => from +. trait(at, which) *. (to -. from)
      let px = number => `${number->Float.toFixed(~digits=0)}px`
      <i
        key={at->Int.toString}
        className={`confetti__piece confetti__piece--${mod(at, 4)->Int.toString}`}
        style={style(
          dict{
            "--x": between(1, -230., 230.)->px,
            "--up": between(2, -420., -150.)->px,
            "--turn": `${between(3, -900., 900.)->Float.toFixed(~digits=0)}deg`,
            "--late": `${between(4, 0., 180.)->Float.toFixed(~digits=0)}ms`,
            "--time": `${between(5, 2200., 3600.)->Float.toFixed(~digits=0)}ms`,
          },
        )}
      />
    })->React.array}
  </div>
