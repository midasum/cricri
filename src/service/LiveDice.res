// Fisher and Yates' shuffle, on the random numbers of Web Crypto. A number
// past the last full multiple of `count` is thrown again, so each place has
// the same chance.

let below: int => int = %raw(`count => {
  const limit = 2 ** 32 - (2 ** 32 % count)
  const one = new Uint32Array(1)
  do crypto.getRandomValues(one)
  while (one[0] >= limit)
  return one[0] % count
}`)

let shuffles = items => {
  let items = items->Array.copy
  for last in items->Array.length - 1 downto 1 {
    let at = below(last + 1)
    let item = items->Array.getUnsafe(last)
    items->Array.setUnsafe(last, items->Array.getUnsafe(at))
    items->Array.setUnsafe(at, item)
  }
  items
}

let make = (): Dice.t => {shuffles: shuffles}
