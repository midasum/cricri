// Behind the gift: the sun on the horizon, and the floor, a grid in
// perspective. All its lines go to one point, under the sun. The units are
// pixels, so the floor is sharp at each size of the page.

let depth = 900.

let fan = Array.fromInitializer(~length=61, at => {
  let x = (at - 30)->Int.toFloat *. 190.
  `M0 0L${x->Float.toString} ${depth->Float.toString}`
})

let rows = Array.fromInitializer(~length=34, at => {
  let y = (depth /. (1. +. at->Int.toFloat *. 0.62))->Float.toFixed(~digits=1)
  `M-5700 ${y}H5700`
})

let grid = fan->Array.concat(rows)->Array.join("")

@react.component
let make = () =>
  <div className="scene" ariaHidden=true>
    <i className="scene__sun" />
    <svg className="scene__floor" width="1" height={depth->Float.toString}>
      <defs>
        <linearGradient id="ground" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="420">
          <stop offset="0" stopColor="#51256f" />
          <stop offset="1" stopColor="#171520" />
        </linearGradient>
        // The lines fade toward the horizon, where they are too close.
        <linearGradient id="lines" gradientUnits="userSpaceOnUse" x1="0" y1="25" x2="0" y2="210">
          <stop offset="0" stopColor="#c65bd8" stopOpacity="0" />
          <stop offset="1" stopColor="#c65bd8" stopOpacity="0.7" />
        </linearGradient>
      </defs>
      <rect x="-5700" y="0" width="11400" height={depth->Float.toString} fill="url(#ground)" />
      <path d=grid fill="none" stroke="url(#lines)" strokeWidth="1.2" />
      <path className="scene__horizon" d="M-5700 0H5700" />
    </svg>
  </div>
