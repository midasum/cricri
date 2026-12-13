// The 3D scene behind the page: the floor, the rain and the grass, and the name
// in mushrooms when it is given. The scene is in JavaScript, in src/scene.

type handle = {opens: string => unit, wraps: (string, unit => unit) => unit, ends: unit => unit}
type options = {onThere: unit => unit, onFail: unit => unit}

@module("../scene/mount.js") external mount: (Dom.element, options) => handle = "mount"

@react.component
let make = (
  ~name: string="",
  ~gift: string="none",
  ~hands=false,
  ~onThere=() => (),
  ~onFail=() => (),
  ~onOpened=() => (),
) => {
  let canvas = React.useRef(Nullable.null)
  let handle = React.useRef(None)
  // The callbacks of the first render: the page gives stable ones.
  React.useEffect0(() => {
    let made =
      canvas.current
      ->Nullable.toOption
      ->Option.map(element => mount(element, {onThere, onFail}))
    handle.current = made
    Some(() => made->Option.forEach(made => made.ends()))
  })
  // The gift first: when it has just opened, the name grows a little later.
  React.useEffect1(() => {
    handle.current->Option.forEach(made => made.wraps(gift, onOpened))
    None
  }, [gift])
  React.useEffect1(() => {
    handle.current->Option.forEach(made => made.opens(name))
    None
  }, [name])
  // The scene always listens; it gets the pointer only with `hands`.
  <canvas className={hands ? "stage stage--hands" : "stage"} ref={ReactDOM.Ref.domRef(canvas)} ariaHidden=true />
}
