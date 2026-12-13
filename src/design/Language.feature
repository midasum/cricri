Feature: Language

  The pages are in French and English. The first language of the browser
  that is one of the two wins. With none of the two, the page is in English.
  The language is not in the link: each person reads their own.

  Background:
    Given the two languages

  Scenario: The page follows the browser
    Then these browsers read
      | fr-CH, en     | fr |
      | en-GB, fr     | en |
      | de-CH, fr, en | fr |
      | de, it        | en |
      |               | en |

  Scenario: The texts of the setup page
    Then the texts are
      | setup.title   | Who gives to whom?                  | Qui offre à qui ?                        |
      | setup.event   | Name of the event                   | Nom de l'événement                       |
      | setup.min     | Minimum, in francs                  | Minimum, en francs                       |
      | setup.max     | Maximum, in francs                  | Maximum, en francs                       |
      | setup.person  | Person {n}                          | Personne {n}                             |
      | setup.remove  | Remove {name}                       | Retirer {name}                           |
      | setup.submit  | Validate                            | Valider                                  |

  Scenario: The texts of the refusals
    Then the texts are
      | event-missing | Give the event a name.              | Donne un nom à l'événement.              |
      | too-few       | The draw needs 3 people or more.    | Il faut au moins 3 personnes.            |
      | duplicate     | "{name}" is in the list two times. Give each person a different name. | « {name} » est deux fois dans la liste. Donne un nom différent à chaque personne. |
      | min-over-max  | The minimum is more than the maximum. | Le minimum dépasse le maximum.         |
      | not-a-number  | Write the amount as a whole number. | Écris le montant en nombre entier.       |

  Scenario: The texts of the links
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
    Then the texts are
      | gift.hello    | Yoo-hoo, {name}!                    | Youhou, {name} !                         |
      | gift.open     | Open the gift                       | Ouvrir le cadeau                         |
      | gift.for      | For {event}, you give a present to  | Pour {event}, tu offres un cadeau à      |
      | gift.amount   | {min} to {max} francs               | De {min} à {max} francs                  |
      | gift.exact    | {min} francs                        | {min} francs                             |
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
