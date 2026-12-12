// A link holds one gift, encrypted. All the gifts of a draw are filled to
// the same length before the encryption: if not, a short link would tell of
// a short name.

type gift = {event: string, giver: string, receiver: string, min: int, max: int}

type encoder
type decoder
@new external encoder: unit => encoder = "TextEncoder"
@send external encode: (encoder, string) => Uint8Array.t = "encode"
@new external decoder: unit => decoder = "TextDecoder"
@send external decode: (decoder, Uint8Array.t) => string = "decode"
@send external set: (Uint8Array.t, Uint8Array.t) => unit = "set"

let writes = (gift: gift): string =>
  JSON.stringify(
    Array([
      String(gift.event),
      String(gift.giver),
      String(gift.receiver),
      Number(gift.min->Int.toFloat),
      Number(gift.max->Int.toFloat),
    ]),
  )

let reads = (text: string): option<gift> =>
  switch JSON.parseOrThrow(text) {
  | Array([String(event), String(giver), String(receiver), Number(min), Number(max)]) =>
    Some({event, giver, receiver, min: min->Float.toInt, max: max->Float.toInt})
  | _ => None
  | exception _ => None
  }

/** The bytes, with spaces after them up to the length: JSON ignores them. */
let fills = (bytes: Uint8Array.t, length: int): Uint8Array.t => {
  let filled = Uint8Array.fromLength(length)
  filled->TypedArray.fillAll(32)->ignore
  filled->set(bytes)
  filled
}

/** The gifts, sealed, in the same order. */
let seals = (gifts: array<gift>, ~seal: Seal.t): promise<array<string>> => {
  let texts = gifts->Array.map(gift => encoder()->encode(gift->writes))
  let length = texts->Array.reduce(0, (most, bytes) => Math.Int.max(most, bytes->TypedArray.length))
  texts->Array.map(bytes => seal.seals(bytes->fills(length)))->Promise.all
}

let opens = async (text: string, ~seal: Seal.t): option<gift> =>
  (await seal.opens(text))->Option.flatMap(bytes => decoder()->decode(bytes)->reads)
