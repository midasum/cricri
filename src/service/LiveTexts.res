// The texts of the languages, in src/lang.

@module("../lang/load.js") external loads: string => promise<option<dict<string>>> = "loads"
let texts: Texts.t = {loads: loads}
