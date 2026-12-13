// The entry: the services of the browser, then the page the address asks for.

let language = Language.choose(LiveBrowser.languages())
let address = LiveBrowser.address()
let seal = LiveSeal.make()

let page = Page.make(
  ~seal,
  ~motion=LiveBrowser.motion,
  ~depth=LiveBrowser.depth,
  ~screen=LiveBrowser.screen,
  ~path=LiveBrowser.path(),
)
let setup = Setup.make(
  ~dice=LiveDice.make(),
  ~seal,
  ~clipboard=LiveBrowser.clipboard,
  ~base=address.base,
)

let speaks: (string, string) => unit = %raw(`(language, title) => {
  document.documentElement.lang = language
  document.title = title
}`)
speaks((language :> string), language->Language.say(SetupTitle))

address.follows(hash => page.reads(hash)->ignore)
page.reads(address.hash())->ignore

switch ReactDOM.querySelector("#root") {
| Some(root) =>
  ReactDOM.Client.createRoot(root)->ReactDOM.Client.Root.render(<PageView page setup language />)
| None => ()
}
