/** The texts of a language, from its file. None: they did not come. */
type t = {loads: string => promise<option<dict<string>>>}
