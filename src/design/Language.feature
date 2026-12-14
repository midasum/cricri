Feature: Language

  The pages are in 17 languages. The page opens in the language that I
  chose before, else in the first language of the browser that the site
  has, else in English. A selector on the setup page changes it, and the
  browser keeps the choice for the next visit. The language is not in the
  link: each person reads their own.

  Each language has its texts in a file, src/lang/<code>.json. The page
  downloads only the file of its language. A text that a language does not
  have shows in English.

  # ── The choice ────────────────────────────────────────────────────────

  Scenario: The page follows the browser
    Given the languages
    Then these browsers read
      | fr-CH, en     | fr |
      | en-GB, fr     | en |
      | de-CH, fr, en | de |
      | he, it        | it |
      | es-419        | es |
      | pt-PT         | pt |
      | pt-BR         | pt |
      | nl-BE         | nl |
      | sv-SE         | sv |
      | no            | nb |
      | nn-NO         | nb |
      | nb            | nb |
      | pl            | pl |
      | uk-UA         | uk |
      | ru            | ru |
      | tr            | tr |
      | ja-JP         | ja |
      | zh-CN         | zh |
      | zh-Hant-TW    | zh |
      | ko-KR         | ko |
      | ar-EG         | ar |
      | he, fi        | en |
      |               | en |

  Scenario: The selector shows each language in its own name
    Given the languages
    Then the selector lists
      | en | English    |
      | fr | Français   |
      | de | Deutsch    |
      | it | Italiano   |
      | es | Español    |
      | pt | Português  |
      | nl | Nederlands |
      | sv | Svenska    |
      | nb | Norsk      |
      | pl | Polski     |
      | uk | Українська |
      | ru | Русский    |
      | tr | Türkçe     |
      | ja | 日本語      |
      | zh | 中文        |
      | ko | 한국어      |
      | ar | العربية    |

  Scenario: The page opens in the language of the browser
    Given a browser in "ja-JP, en"
    When the page opens
    Then the page is in "ja"
    And the page says "gift.open" as "プレゼントを開ける"

  Scenario: A choice changes the language of the page
    Given a browser in "fr-CH"
    When the page opens
    And I choose "de"
    Then the page is in "de"
    And the page says "setup.submit" as "Bestätigen"

  Scenario: The choice stays for the next visit
    Given a browser in "fr-CH"
    When the page opens
    And I choose "uk"
    And the page opens again
    Then the page is in "uk"

  Scenario: The page keeps its texts until the new ones are there
    Given a browser in "fr-CH"
    When the page opens
    And I choose "de", and its texts are not there yet
    Then the page is in "fr"
    When the texts come
    Then the page is in "de"

  Scenario: Texts that do not come give English
    Given a browser in "ja"
    And the texts of "ja" do not come
    When the page opens
    Then the page is in "en"
    And the page says "gift.open" as "Open the gift"

  Scenario: A text that a language does not have shows in English
    Given a browser in "fr-CH"
    And the texts of "fr" have no "gift.open"
    When the page opens
    Then the page is in "fr"
    And the page says "gift.open" as "Open the gift"

  Scenario: Arabic reads from right to left
    Given the languages
    Then the directions are
      | ar | rtl |
      | fr | ltr |
      | ja | ltr |

  # ── The files ─────────────────────────────────────────────────────────

  Scenario: Each language has every text, with the same values
    Given the languages
    Then each language has the texts of English, with the same values

  Scenario: The amount shows with its currency
    Given the languages
    Then the amounts read
      | 20 | 30 | CHF | 20 to 30 CHF |
      | 20 | 30 |     | 20 to 30     |
      | 25 | 25 | €   | 25 €         |
      | 25 | 25 |     | 25           |

  Scenario: The texts of the setup page
    Given the languages
    Then the texts are
      | setup.title    | Who gives to whom?                  | Qui offre à qui ?                        |
      | setup.event    | Name of the event                   | Nom de l'événement                       |
      | setup.min      | Minimum                             | Minimum                                  |
      | setup.max      | Maximum                             | Maximum                                  |
      | setup.currency | Currency                            | Monnaie                                  |
      | setup.person   | Person {n}                          | Personne {n}                             |
      | setup.remove   | Remove {name}                       | Retirer {name}                           |
      | setup.submit   | Validate                            | Valider                                  |
      | setup.language | Language                            | Langue                                   |

  Scenario: The texts of the refusals
    Given the languages
    Then the texts are
      | event-missing | Give the event a name.              | Donne un nom à l'événement.              |
      | too-few       | The draw needs 3 people or more.    | Il faut au moins 3 personnes.            |
      | duplicate     | "{name}" is in the list two times. Give each person a different name. | « {name} » est deux fois dans la liste. Donne un nom différent à chaque personne. |
      | min-over-max  | The minimum is more than the maximum. | Le minimum dépasse le maximum.         |
      | not-a-number  | Write the amount as a whole number. | Écris le montant en nombre entier.       |

  Scenario: The texts of the links
    Given the languages
    Then the texts are
      | links.title   | {event}: the links are ready        | {event} : les liens sont prêts           |
      | links.help    | Send each link to its person. Keep this page open until you finish: the site does not save the links. | Envoie à chaque personne son lien. Garde cette page ouverte jusqu'à la fin : le site n'enregistre pas les liens. |
      | links.copy    | Copy                                | Copier                                   |
      | links.copied  | Copied                              | Copié                                    |
      | links.all     | Copy all the links                  | Copier tous les liens                    |
      | links.change  | Change the list                     | Modifier la liste                        |
      | links.warning | A change makes a new draw. The links you sent still show the old one: send the new links to everybody. | Une modification refait le tirage. Les liens déjà envoyés montrent encore l'ancien : envoie les nouveaux à tout le monde. |
      | links.confirm | Make a new draw                     | Refaire le tirage                        |
      | links.cancel  | Keep these links                    | Garder ces liens                         |

  Scenario: The texts of the gift page
    Given the languages
    Then the texts are
      | gift.hello    | Yoo-hoo, {name}!                    | Youhou, {name} !                         |
      | gift.open     | Open the gift                       | Ouvrir le cadeau                         |
      | gift.for      | For {event}, you give a present to  | Pour {event}, tu offres un cadeau à      |
      | gift.amount   | {min} to {max} {currency}           | De {min} à {max} {currency}              |
      | gift.exact    | {min} {currency}                    | {min} {currency}                         |
      | gift.limit    | No more, no less                    | Ni plus, ni moins                        |
      | gift.secret   | Shh! Keep it secret.                | Chut ! Garde le secret.                  |
      | gift.again    | See it again                        | Revoir                                   |
      | gift.flat     | See as text                         | Voir en texte                            |
      | gift.deep     | See in 3D                           | Voir en 3D                               |
      | gift.own      | Make my own                         | Créer le mien                            |
      | gift.whole    | Full screen                         | Plein écran                              |
      | setup.flat    | Remove background                   | Enlever le fond                          |
      | setup.deep    | Show background                     | Afficher le fond                         |
      | gift.broken   | Oh no! This gift does not open. Ask the organizer for your link again. | Oh non ! Ce cadeau ne s'ouvre pas. Redemande ton lien à la personne qui organise. |
