open TiliaReact

// The page of the person who gives: a closed gift, then the name that comes
// out of it. The name is in the page only when the gift is open. In the 3D
// look, the name grows on the floor in mushrooms, and comes as text at the
// bottom right when they are there. A button at the bottom left gives the
// other look.

external style: dict<string> => JsxDOM.style = "%identity"

/** The same gift, in the text look or not: the page loads again. The setup
 * page is the address with nothing more. */
let looks: bool => string = %raw(`text => location.pathname + (text ? "?text" : "") + location.hash`)
let own: unit => string = %raw(`() => location.pathname + location.search`)

/** The letters that one line must hold: the longest word, or half of a long
 * name, which then takes two lines. The stylesheet makes the name fit. */
let fits = (name: string) => {
  let word =
    name
    ->String.splitByRegExp(/[\s-]/)
    ->Array.reduce(4, (most, word) => Math.Int.max(most, word->Option.getOr("")->String.length))
  style(dict{"--letters": Math.Int.max(word, (name->String.length + 1) / 2)->Int.toString})
}

@react.component
let make = leaf((~page: Page.t, ~gift: Link.gift, ~language: Language.t) => {
  let say = (key, values) => React.string(language->Language.say(key, ~values))
  let deep = page.look == Deep
  let name = page.receiver->Option.getOr("")
  let stage = switch page.stage {
  | Closed => "closed"
  | Opening => "opening"
  | Open => "open"
  }
  let min = gift.min->Int.toString
  let max = gift.max->Int.toString

  // A click anywhere opens the closed gift.
  <main
    className={`gift gift--${stage}${deep ? " gift--deep" : ""}`}
    onClick={_ =>
      if page.stage == Closed {
        page.opens()
      }}
  >
    {deep
      ? <Stage
          name
          gift={stage}
          hands={page.stage == Open}
          onThere={page.grows}
          onFail={page.fails}
          onOpened={page.ends}
        />
      : React.null}
    <div className="gift__words" ariaLive=#polite>
      <h1 className="gift__hello"> {say(GiftHello, [("name", gift.giver)])} </h1>
      {switch page.receiver {
      | None => <p className="gift__event"> {React.string(gift.event)} </p>
      | Some(receiver) =>
        <div className="gift__reveal">
          <p className="gift__for"> {say(GiftFor, [("event", gift.event)])} </p>
          <p
            className={deep
              ? `gift__name gift__name--deep${page.there ? " gift__name--there" : ""}`
              : "gift__name"}
            style={receiver->fits}
          >
            {React.string(receiver)}
          </p>
          <p className="gift__amount">
            <strong>
              {gift.min == gift.max
                ? say(GiftExact, [("min", min)])
                : say(GiftAmount, [("min", min), ("max", max)])}
            </strong>
            <span> {say(GiftLimit, [])} </span>
          </p>
        </div>
      }}
    </div>
    <div className="gift__stage">
      {deep ? React.null : <Scene />}
      {page.stage == Closed
      // The click of the button goes up to the page, which opens the gift.
        ? <button className="gift__button">
            {deep ? <span className="gift__space" /> : <GiftBox />}
            <span className="pill"> {say(GiftOpen, [])} </span>
          </button>
        : deep
        ? <span className="gift__space" />
        : <>
            <GiftBox onOpened={() => page.ends()} />
            {page.calm || deep ? React.null : <Confetti key={page.round->Int.toString} />}
          </>}
    </div>
    <div className="gift__foot">
      {page.stage == Open
        ? <>
            <p> {say(GiftSecret, [])} </p>
            {page.calm
              ? React.null
              : <button className="quiet" onClick={_ => page.opens()}>
                  {say(GiftAgain, [])}
                </button>}
          </>
        : React.null}
    </div>
    // At the bottom left: the other look, and a draw of one's own. The empty
    // address is the setup page.
    {page.stage == Open
      ? <nav className="gift__corner">
          {page.deep
            ? <a className="second" href={looks(deep)}> {say(deep ? GiftFlat : GiftDeep, [])} </a>
            : React.null}
          <a className="second" href={own()}> {say(GiftOwn, [])} </a>
          {page.fillable
            ? <button className="second" onClick={_ => page.fills()}> {say(GiftWhole, [])} </button>
            : React.null}
        </nav>
      : React.null}
  </main>
})
