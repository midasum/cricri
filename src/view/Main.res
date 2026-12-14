// The entry: the services of the browser, then the page the address asks for.

let language = Language.make(
  ~browser=LiveBrowser.languages(),
  ~store=LiveBrowser.store,
  ~texts=LiveTexts.texts,
)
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

// The document follows the language: its code, its direction and the title.
let speaks: (string, string, string) => unit = %raw(`(code, direction, title) => {
  document.documentElement.lang = code
  document.documentElement.dir = direction
  document.title = title
}`)
Tilia.observe(() =>
  speaks(
    (language.code :> string),
    language.code->Language.direction,
    language->Language.say(SetupTitle),
  )
)->ignore

address.follows(hash => page.reads(hash)->ignore)
page.reads(address.hash())->ignore

// The page shows when the texts of its language are there.
language.starts()
->Promise.thenResolve(() =>
  switch ReactDOM.querySelector("#root") {
  | Some(root) =>
    ReactDOM.Client.createRoot(root)->ReactDOM.Client.Root.render(<PageView page setup language />)
  | None => ()
  }
)
->ignore
