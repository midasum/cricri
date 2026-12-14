/** A value that the browser keeps between visits, on this computer only. */
type t = {reads: unit => option<string>, keeps: string => unit}
