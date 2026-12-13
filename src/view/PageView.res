open TiliaReact

@react.component
let make = leaf((~page: Page.t, ~setup: Setup.t, ~language: Language.t) =>
  switch page.view {
  | Reading => React.null
  | Setup => <SetupView setup language deep={page.deep} look={page.look} other={page.other} />
  | Gift(gift) => <GiftView page gift language />
  | Broken =>
    <main className="gift gift--broken">
      <p className="gift__broken" role="alert">
        {React.string(language->Language.say(GiftBroken))}
      </p>
      <div className="gift__stage">
        <Scene />
        <GiftBox />
      </div>
    </main>
  }
)
