/** The clipboard. Answers false when the browser refuses. */
type t = {copies: string => promise<bool>}
