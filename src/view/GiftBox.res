// The gift: a box, its light, and its lid. The stylesheet moves them, by the
// stage of the page around them. `onOpened` is the end of the lid's flight.

@react.component
let make = (~onOpened: option<unit => unit>=?) =>
  <svg className="box" viewBox="0 0 240 220" ariaHidden=true>
    <defs>
      <linearGradient id="light" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#ffe9a8" stopOpacity="0.95" />
        <stop offset="1" stopColor="#ffe9a8" stopOpacity="0" />
      </linearGradient>
    </defs>
    <ellipse className="box__shadow" cx="120" cy="211" rx="92" ry="7" />
    <g className="box__all">
      <path className="box__light" d="M48 104L-30 -130H270L192 104Z" fill="url(#light)" />
      <g className="box__body">
        <rect x="44" y="100" width="152" height="108" rx="6" />
        <rect className="box__side" x="44" y="100" width="152" height="14" />
        <rect className="box__ribbon" x="106" y="100" width="28" height="108" />
      </g>
      <g
        className="box__lid"
        onAnimationEnd={event =>
          switch onOpened {
          | Some(opened) if event->ReactEvent.Animation.animationName == "lid-flies" => opened()
          | _ => ()
          }}
      >
        <path
          className="box__bow"
          d="M120 68C92 22 52 26 58 50C62 68 98 70 120 68C142 70 178 68 182 50C188 26 148 22 120 68Z"
        />
        <rect x="32" y="68" width="176" height="36" rx="7" />
        <rect className="box__ribbon" x="106" y="68" width="28" height="36" />
        <rect className="box__knot" x="108" y="56" width="24" height="18" rx="7" />
      </g>
    </g>
  </svg>
