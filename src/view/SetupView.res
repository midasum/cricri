open TiliaReact

// The organizer's page: the form, then the links in its place.

let typed = (event): string => ReactEvent.Form.target(event)["value"]

/** Goes to the next name field, if there is one. */
let next: ReactEvent.Keyboard.t => unit = %raw(`event => {
  const fields = [...event.currentTarget.form.querySelectorAll("input[name=person]")]
  fields[fields.indexOf(event.currentTarget) + 1]?.focus()
}`)

let selects: ReactEvent.Focus.t => unit = %raw(`event => event.currentTarget.select()`)

module Refusal = {
  @react.component
  let make = leaf((~id: string, ~refusal: option<Setup.refusal>, ~language: Language.t) => {
    let say = (key, values) => language->Language.say(key, ~values)
    switch refusal {
    | None => React.null
    | Some(refusal) =>
      <p className="refusal" id role="alert">
        {React.string(
          switch refusal {
          | EventMissing => say(EventMissing, [])
          | NotANumber => say(NotANumber, [])
          | MinOverMax => say(MinOverMax, [])
          | TooFew => say(TooFew, [])
          | Duplicate(name) => say(Duplicate, [("name", name)])
          },
        )}
      </p>
    }
  })
}

module Form = {
  @react.component
  let make = leaf((~setup: Setup.t, ~language: Language.t) => {
    let say = (key, values) => language->Language.say(key, ~values)
    <form
      className="card"
      noValidate=true
      onSubmit={event => {
        event->ReactEvent.Form.preventDefault
        setup.validates()->ignore
      }}
    >
      <h1> {React.string(say(SetupTitle, []))} </h1>
      <label className="field">
        <span> {React.string(say(SetupEvent, []))} </span>
        <input
          value={setup.event}
          autoComplete="off"
          ariaInvalid={setup.eventRefusal == None ? #"false" : #"true"}
          ariaDescribedby="event-refusal"
          onChange={event => setup.event = event->typed}
        />
      </label>
      <Refusal id="event-refusal" refusal=setup.eventRefusal language />
      <div className="amounts">
        <label className="field">
          <span> {React.string(say(SetupMin, []))} </span>
          <input
            value={setup.min}
            inputMode="numeric"
            autoComplete="off"
            ariaInvalid={setup.amountRefusal == None ? #"false" : #"true"}
            ariaDescribedby="amount-refusal"
            onChange={event => setup.min = event->typed}
          />
        </label>
        <label className="field">
          <span> {React.string(say(SetupMax, []))} </span>
          <input
            value={setup.max}
            inputMode="numeric"
            autoComplete="off"
            ariaInvalid={setup.amountRefusal == None ? #"false" : #"true"}
            ariaDescribedby="amount-refusal"
            onChange={event => setup.max = event->typed}
          />
        </label>
        <label className="field">
          <span> {React.string(say(SetupCurrency, []))} </span>
          <input
            value={setup.currency}
            autoComplete="off"
            onChange={event => setup.currency = event->typed}
          />
        </label>
      </div>
      <Refusal id="amount-refusal" refusal=setup.amountRefusal language />
      <div className="people">
        {setup.people
        ->Array.mapWithIndex((person, at) => {
          let label = say(SetupPerson, [("n", (at + 1)->Int.toString)])
          <div className="person" key={person.id->Int.toString}>
            <label className="field">
              <span> {React.string(label)} </span>
              <input
                name="person"
                value={person.name}
                autoComplete="off"
                ariaDescribedby="names-refusal"
                onChange={event => setup.writes(person.id, event->typed)}
                onKeyDown={event =>
                  if event->ReactEvent.Keyboard.key == "Enter" {
                    event->ReactEvent.Keyboard.preventDefault
                    next(event)
                  }}
              />
            </label>
            {at < setup.people->Array.length - 1
              ? <button
                  type_="button"
                  className="remove"
                  // Tab goes to the next line. To erase the name does the same as the ×.
                  tabIndex={-1}
                  ariaLabel={say(
                    SetupRemove,
                    [("name", person.name->String.trim == "" ? label : person.name)],
                  )}
                  onClick={_ => setup.removes(person.id)}
                >
                  {React.string("×")}
                </button>
              : React.null}
          </div>
        })
        ->React.array}
      </div>
      <Refusal id="names-refusal" refusal=setup.namesRefusal language />
      <div className="actions">
        <button type_="submit" className="pill" disabled={setup.busy}>
          {React.string(say(SetupSubmit, []))}
        </button>
      </div>
    </form>
  })
}

module Links = {
  @react.component
  let make = leaf((~setup: Setup.t, ~language: Language.t) => {
    let say = (key, values) => React.string(language->Language.say(key, ~values))
    <section className="card">
      <h1> {say(LinksTitle, [("event", setup.event->String.trim)])} </h1>
      <p> {say(LinksHelp, [])} </p>
      <ul className="links">
        {setup.links
        ->Array.map(link =>
          <li key={link.name}>
            <label className="field">
              <span> {React.string(link.name)} </span>
              <input readOnly=true value={link.url} onFocus=selects />
            </label>
            <button
              className={link.copied ? "second second--done" : "second"}
              ariaLabel={`${language->Language.say(
                  link.copied ? LinksCopied : LinksCopy,
                )}, ${link.name}`}
              onClick={_ => setup.copies(link)->ignore}
            >
              {say(link.copied ? LinksCopied : LinksCopy, [])}
            </button>
          </li>
        )
        ->React.array}
      </ul>
      {setup.warned
        ? <div className="warning" role="alert">
            <p> {say(LinksWarning, [])} </p>
            <div className="actions">
              <button className="second" onClick={_ => setup.confirms()}>
                {say(LinksConfirm, [])}
              </button>
              <button className="pill" onClick={_ => setup.cancels()}>
                {say(LinksCancel, [])}
              </button>
            </div>
          </div>
        : <div className="actions">
            <button className="second" onClick={_ => setup.changes()}>
              {say(LinksChange, [])}
            </button>
            <button className="pill" onClick={_ => setup.copiesAll()->ignore}>
              {say(setup.allCopied ? LinksCopied : LinksAll, [])}
            </button>
          </div>}
    </section>
  })
}

// The language of the page, at the top: each language in its own name. A
// choice stays in the browser.
module Choice = {
  @react.component
  let make = leaf((~language: Language.t) =>
    <nav className="setup__top">
      <select
        className="setup__language"
        value={(language.code :> string)}
        ariaLabel={language->Language.say(SetupLanguage)}
        onChange={event =>
          event->typed->Language.read->Option.forEach(code => language.chooses(code)->ignore)}
      >
        {Language.names
        ->Array.map(((code, name)) => {
          let code = (code :> string)
          <option key=code value=code lang=code> {React.string(name)} </option>
        })
        ->React.array}
      </select>
    </nav>
  )
}

// Behind the form, when the browser can draw it and the address does not ask
// for the text ("/text/"): the rain on the floor, and the grass. A link at the
// bottom left removes it, or shows it again: the page loads again at the
// other address.
@react.component
let make = leaf((
  ~setup: Setup.t,
  ~language: Language.t,
  ~deep: bool,
  ~look: Page.look,
  ~other: string,
) => {
  let shown = deep && look == Deep
  <main className={shown ? "setup setup--deep" : "setup"}>
    {shown ? <Stage /> : React.null}
    <Choice language />
    {setup.links->Array.length == 0 ? <Form setup language /> : <Links setup language />}
    {deep
      ? <nav className="setup__corner">
          <a className="second" href={other}>
            {React.string(language->Language.say(shown ? SetupFlat : SetupDeep))}
          </a>
        </nav>
      : React.null}
  </main>
})
