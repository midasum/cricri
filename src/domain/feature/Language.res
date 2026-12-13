// The two languages of the pages, and their texts.

type t = [#en | #fr]

/** The first language of the browser that is one of the two, or English. */
let choose = (browser: array<string>): t =>
  browser
  ->Array.filterMap(tag =>
    switch tag->String.toLowerCase->String.split("-")->Array.get(0) {
    | Some("fr") => Some(#fr)
    | Some("en") => Some(#en)
    | _ => None
    }
  )
  ->Array.get(0)
  ->Option.getOr(#en)

type key =
  | @as("setup.title") SetupTitle
  | @as("setup.event") SetupEvent
  | @as("setup.min") SetupMin
  | @as("setup.max") SetupMax
  | @as("setup.person") SetupPerson
  | @as("setup.remove") SetupRemove
  | @as("setup.submit") SetupSubmit
  | @as("event-missing") EventMissing
  | @as("too-few") TooFew
  | @as("duplicate") Duplicate
  | @as("min-over-max") MinOverMax
  | @as("not-a-number") NotANumber
  | @as("links.title") LinksTitle
  | @as("links.help") LinksHelp
  | @as("links.copy") LinksCopy
  | @as("links.copied") LinksCopied
  | @as("links.all") LinksAll
  | @as("links.change") LinksChange
  | @as("links.warning") LinksWarning
  | @as("links.confirm") LinksConfirm
  | @as("links.cancel") LinksCancel
  | @as("gift.hello") GiftHello
  | @as("gift.open") GiftOpen
  | @as("gift.for") GiftFor
  | @as("gift.amount") GiftAmount
  | @as("gift.exact") GiftExact
  | @as("gift.limit") GiftLimit
  | @as("gift.secret") GiftSecret
  | @as("gift.again") GiftAgain
  | @as("gift.flat") GiftFlat
  | @as("gift.deep") GiftDeep
  | @as("gift.own") GiftOwn
  | @as("gift.whole") GiftWhole
  | @as("setup.flat") SetupFlat
  | @as("setup.deep") SetupDeep
  | @as("gift.broken") GiftBroken

/** A text in English, then in French. */
let both = (key: key): (string, string) =>
  switch key {
  | SetupTitle => ("Who gives to whom?", "Qui offre à qui ?")
  | SetupEvent => ("Name of the event", "Nom de l'événement")
  | SetupMin => ("Minimum, in francs", "Minimum, en francs")
  | SetupMax => ("Maximum, in francs", "Maximum, en francs")
  | SetupPerson => ("Person {n}", "Personne {n}")
  | SetupRemove => ("Remove {name}", "Retirer {name}")
  | SetupSubmit => ("Validate", "Valider")
  | EventMissing => ("Give the event a name.", "Donne un nom à l'événement.")
  | TooFew => ("The draw needs 3 people or more.", "Il faut au moins 3 personnes.")
  | Duplicate => (
      `"{name}" is in the list two times. Give each person a different name.`,
      "« {name} » est deux fois dans la liste. Donne un nom différent à chaque personne.",
    )
  | MinOverMax => ("The minimum is more than the maximum.", "Le minimum dépasse le maximum.")
  | NotANumber => ("Write the amount as a whole number.", "Écris le montant en nombre entier.")
  | LinksTitle => ("{event}: the links are ready", "{event} : les liens sont prêts")
  | LinksHelp => (
      "Send each link to its person. Keep this page open until you finish: the site does not save the links.",
      "Envoie à chaque personne son lien. Garde cette page ouverte jusqu'à la fin : le site n'enregistre pas les liens.",
    )
  | LinksCopy => ("Copy", "Copier")
  | LinksCopied => ("Copied", "Copié")
  | LinksAll => ("Copy all the links", "Copier tous les liens")
  | LinksChange => ("Change the list", "Modifier la liste")
  | LinksWarning => (
      "A change makes a new draw. The links you sent still show the old one: send the new links to everybody.",
      "Une modification refait le tirage. Les liens déjà envoyés montrent encore l'ancien : envoie les nouveaux à tout le monde.",
    )
  | LinksConfirm => ("Make a new draw", "Refaire le tirage")
  | LinksCancel => ("Keep these links", "Garder ces liens")
  | GiftHello => ("Yoo-hoo, {name}!", "Youhou, {name} !")
  | GiftOpen => ("Open the gift", "Ouvrir le cadeau")
  | GiftFor => ("For {event}, you give a present to", "Pour {event}, tu offres un cadeau à")
  | GiftAmount => ("{min} to {max} francs", "De {min} à {max} francs")
  | GiftExact => ("{min} francs", "{min} francs")
  | GiftLimit => ("No more, no less", "Ni plus, ni moins")
  | GiftSecret => ("Shh! Keep it secret.", "Chut ! Garde le secret.")
  | GiftAgain => ("See it again", "Revoir")
  | GiftFlat => ("See as text", "Voir en texte")
  | GiftDeep => ("See in 3D", "Voir en 3D")
  | GiftOwn => ("Make my own", "Créer le mien")
  | GiftWhole => ("Full screen", "Plein écran")
  | SetupFlat => ("Remove background", "Enlever le fond")
  | SetupDeep => ("Show background", "Afficher le fond")
  | GiftBroken => (
      "Oh no! This gift does not open. Ask the organizer for your link again.",
      "Oh non ! Ce cadeau ne s'ouvre pas. Redemande ton lien à la personne qui organise.",
    )
  }

/** French keeps its signs on the line of their word. */
let binds = text =>
  [
    (" ?", " ?"),
    (" !", " !"),
    (" :", " :"),
    (" »", " »"),
    ("« ", "« "),
  ]->Array.reduce(text, (text, (from, to)) => text->String.replaceAll(from, to))

/** A text in the language, with a value in place of each `{name}`. */
let say = (language: t, key: key, ~values: array<(string, string)>=[]): string => {
  let (en, fr) = both(key)
  let text = language == #fr ? fr->binds : en
  // split and join: a "$" in a value is only a "$".
  values->Array.reduce(text, (text, (name, value)) =>
    text->String.split(`{${name}}`)->Array.join(value)
  )
}
