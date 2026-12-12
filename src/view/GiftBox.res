// The gift: a box, its light, and its lid, in lines of neon. The stylesheet
// moves them, by the stage of the page around them. `onOpened` is the end of
// the lid's flight. The glow is a second, wide line: a filter is slow on a
// telephone while the box moves.

let bow = "M120 68C92 22 52 26 58 50C62 68 98 70 120 68C142 70 178 68 182 50C188 26 148 22 120 68Z"

@react.component
let make = (~onOpened: option<unit => unit>=?) =>
  <svg className="box" viewBox="0 0 240 220" ariaHidden=true>
    <defs>
      <linearGradient id="light" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#36f9f6" stopOpacity="0.85" />
        <stop offset="0.45" stopColor="#ff7edb" stopOpacity="0.4" />
        <stop offset="1" stopColor="#ff7edb" stopOpacity="0" />
      </linearGradient>
    </defs>
    <ellipse className="box__shadow" cx="120" cy="211" rx="92" ry="7" />
    <g className="box__all">
      <path className="box__light" d="M48 104L-30 -130H270L192 104Z" fill="url(#light)" />
      <g className="box__body">
        <rect className="box__glow" x="44" y="100" width="152" height="108" rx="4" />
        <rect className="box__face" x="44" y="100" width="152" height="108" rx="4" />
        <rect className="box__ribbon" x="107" y="101" width="26" height="106" />
      </g>
      <g
        className="box__lid"
        onAnimationEnd={event =>
          switch onOpened {
          | Some(opened) if event->ReactEvent.Animation.animationName == "lid-flies" => opened()
          | _ => ()
          }}
      >
        <path className="box__bow box__bow--glow" d=bow />
        <path className="box__bow" d=bow />
        <rect className="box__glow" x="32" y="68" width="176" height="36" rx="5" />
        <rect className="box__face" x="32" y="68" width="176" height="36" rx="5" />
        <rect className="box__ribbon" x="107" y="69" width="26" height="34" />
        <rect className="box__knot" x="108" y="56" width="24" height="18" rx="5" />
      </g>
    </g>
  </svg>
