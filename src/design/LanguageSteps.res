open EpureVitest

// Steps for Language.feature, with the real files of the languages. The
// browser keeps the choice in a text.

external key: string => Language.key = "%identity"

let code = (tag: string): Language.code => tag->Language.read->Option.getOr(#en)

/** The `{values}` of a text, in order. */
let values = (text: string) =>
  text
  ->String.match(/\{\w+\}/g)
  ->Option.getOr([])
  ->Array.filterMap(x => x)
  ->Array.toSorted(String.compare)

let english = () =>
  Language.make(~browser=[], ~store={reads: () => None, keeps: _ => ()}, ~texts=LiveTexts.texts)

given("the languages", ({step}) => {
  step("these browsers read", (rows: array<array<string>>) =>
    rows->Array.forEach(
      row =>
        expect((Language.choose(row->Rows.cell(0)->Rows.cells) :> string)).toEqual(
          row->Rows.cell(1),
        ),
    )
  )

  step("the selector lists", (rows: array<array<string>>) =>
    expect(Language.names->Array.map(((code, name)) => [(code :> string), name])).toEqual(rows)
  )

  step("the directions are", (rows: array<array<string>>) =>
    rows->Array.forEach(
      row => expect(row->Rows.cell(0)->code->Language.direction).toEqual(row->Rows.cell(1)),
    )
  )

  step("each language has the texts of English, with the same values", async () => {
    let keys = Language.english->Dict.keysToArray->Array.toSorted(String.compare)
    for at in 0 to Language.names->Array.length - 1 {
      let (code, _) = Language.names->Array.getUnsafe(at)
      let texts = switch code == #en
        ? Some(Language.english)
        : await LiveTexts.loads((code :> string)) {
      | Some(texts) => texts
      | None => JsError.throwWithMessage(`no texts for ${(code :> string)}`)
      }
      expect((code, texts->Dict.keysToArray->Array.toSorted(String.compare))).toEqual((code, keys))
      keys->Array.forEach(
        key =>
          expect((code, key, texts->Dict.getUnsafe(key)->values)).toEqual((
            code,
            key,
            Language.english->Dict.getUnsafe(key)->values,
          )),
      )
    }
  })

  step("the amounts read", (rows: array<array<string>>) => {
    let language = english()
    rows->Array.forEach(
      row => {
        let number = at => row->Rows.cell(at)->Int.fromString->Option.getOr(0)
        expect(
          language->Language.amount(~min=number(0), ~max=number(1), ~currency=row->Rows.cell(2)),
        ).toEqual(row->Rows.cell(3))
      },
    )
  })

  step("the texts are", async (rows: array<array<string>>) => {
    let french = (await LiveTexts.loads("fr"))->Option.getOr(dict{})
    rows->Array.forEach(
      row => {
        let name = row->Rows.cell(0)
        expect((name, Language.english->Dict.get(name), french->Dict.get(name))).toEqual((
          name,
          Some(row->Rows.cell(1)),
          Some(row->Rows.cell(2)),
        ))
      },
    )
  })
})

given1("a browser in {string}", ({step}, tags: string) => {
  let kept = ref(None)
  let store: Store.t = {reads: () => kept.contents, keeps: code => kept := Some(code)}
  let failing = ref(None)
  let missing = ref([])
  // A language asked while `slow` waits for "the texts come".
  let slow = ref(false)
  let gate = ref(() => ())
  let choosing = ref(Promise.resolve())

  let loads = async code =>
    if failing.contents == Some(code) {
      None
    } else {
      if slow.contents {
        slow := false
        await Promise.make((resolve, _) => gate := (() => resolve()))
      }
      (await LiveTexts.loads(code))->Option.map(texts => {
        let texts = texts->Dict.copy
        missing.contents->Array.forEach(
          ((language, name)) =>
            if language == code {
              texts->Dict.delete(name)
            },
        )
        texts
      })
    }

  let opened = () => Language.make(~browser=tags->Rows.cells, ~store, ~texts={loads: loads})
  let language = ref(opened())

  step("the texts of {string} do not come", (code: string) => failing := Some(code))
  step("the texts of {string} have no {string}", (code: string, name: string) =>
    missing := missing.contents->Array.concat([(code, name)])
  )
  step("the page opens", () => language.contents.starts())
  step("the page opens again", async () => {
    language := opened()
    await language.contents.starts()
  })
  step("I choose {string}", (tag: string) => language.contents.chooses(tag->code))
  step("I choose {string}, and its texts are not there yet", (tag: string) => {
    slow := true
    choosing := language.contents.chooses(tag->code)
  })
  step("the texts come", async () => {
    gate.contents()
    await choosing.contents
  })
  step("the page is in {string}", (tag: string) =>
    expect((language.contents.code :> string)).toEqual(tag)
  )
  step("the page says {string} as {string}", (name: string, text: string) =>
    expect(language.contents->Language.say(name->key)).toEqual(text)
  )
})
