open EpureVitest

// Steps for Language.feature.

external key: string => Language.key = "%identity"

given("the two languages", ({step}) => {
  step("these browsers read", (rows: array<array<string>>) =>
    rows->Array.forEach(
      row =>
        expect((Language.choose(row->Rows.cell(0)->Rows.cells) :> string)).toEqual(
          row->Rows.cell(1),
        ),
    )
  )

  step("the texts are", (rows: array<array<string>>) =>
    rows->Array.forEach(
      row =>
        expect(Language.both(row->Rows.cell(0)->key)).toEqual((
          row->Rows.cell(1),
          row->Rows.cell(2),
        )),
    )
  )
})
