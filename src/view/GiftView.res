open TiliaReact

// The page of the person who gives: a closed gift, then the name that comes
// out of it. The name is in the page only when the gift is open.

@react.component
let make = leaf((~page: Page.t, ~gift: Link.gift, ~language: Language.t) => {
  let say = (key, values) => React.string(language->Language.say(key, ~values))
  let stage = switch page.stage {
  | Closed => "closed"
  | Opening => "opening"
  | Open => "open"
  }
  let min = gift.min->Int.toString
  let max = gift.max->Int.toString

  <main className={`gift gift--${stage}`}>
    <div className="gift__words" ariaLive=#polite>
      <h1 className="gift__hello"> {say(GiftHello, [("name", gift.giver)])} </h1>
      {switch page.receiver {
      | None => <p className="gift__event"> {React.string(gift.event)} </p>
      | Some(receiver) =>
        <div className="gift__reveal">
          <p className="gift__for"> {say(GiftFor, [("event", gift.event)])} </p>
          <p className={receiver->String.length > 9 ? "gift__name gift__name--long" : "gift__name"}>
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
      {page.stage == Closed
        ? <button className="gift__button" onClick={_ => page.opens()}>
            <GiftBox />
            <span className="pill"> {say(GiftOpen, [])} </span>
          </button>
        : <>
            <GiftBox onOpened={() => page.ends()} />
            {page.calm ? React.null : <Confetti key={page.round->Int.toString} />}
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
  </main>
})
