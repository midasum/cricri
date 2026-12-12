// The draw: the persons in a circle, in a random order. Each gives to the
// next one, and the last to the first. So no person draws themselves, and,
// from 3 persons, no two persons give to each other.

type pair = {giver: string, receiver: string}

let make = (names: array<string>, ~dice: Dice.t): array<pair> => {
  let circle = dice.shuffles(names)
  let count = circle->Array.length
  circle->Array.mapWithIndex((giver, at) => {
    giver,
    receiver: circle->Array.getUnsafe(mod(at + 1, count)),
  })
}
