// What the steps share: lists, tables and gifts.

let cells = (text: string): array<string> =>
  text->String.split(",")->Array.map(String.trim)->Array.filter(name => name != "")

/** A cell of a row, or "". */
let cell = (row: array<string>, at: int) => row->Array.get(at)->Option.getOr("")

/** The first cell of each row. */
let firsts = (rows: array<array<string>>) => rows->Array.map(row => row->cell(0))

/** Rows of `Léa -> Marc`. */
let pairs = (rows: array<array<string>>): array<Draw.pair> =>
  rows->Array.map((row): Draw.pair => {
    let sides = row->cell(0)->String.split("->")->Array.map(String.trim)
    {giver: sides->cell(0), receiver: sides->cell(1)}
  })
