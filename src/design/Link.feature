Feature: Link

  A link holds one gift, encrypted: the event, who gives, who receives, the
  amount and its currency. These scenarios use the real encryption.

  Background:
    Given the gifts of "Christmas 2026", from 20 to 30 "CHF"
      | Léa -> Marc             |
      | Marc -> Maximilienne    |
      | Maximilienne -> Léa     |

  Scenario: A link gives its gift back
    When the gifts are sealed
    Then the link of "Léa" opens on "Léa gives to Marc, Christmas 2026, 20 to 30 CHF"

  Scenario: A link shows no name
    When the gifts are sealed
    Then no link holds "Léa", "Marc" or "Maximilienne", as plain text or encoded

  Scenario: The length of a link tells nothing
    When the gifts are sealed
    Then all the links have the same length

  Scenario: The same gift never gives the same link
    When the gifts are sealed two times
    Then the two links of "Léa" are different

  Scenario: A damaged link does not open
    When the gifts are sealed
    Then the link of "Léa" without its last character does not open
    And the link of "Léa" with one character changed does not open

  Scenario: Accents, signs and emoji stay correct
    Given the gifts of "Noël & Cie 🎄", from 5 to 10 "€"
      | Zoë -> Jean-François |
      | Jean-François -> 李   |
      | 李 -> Zoë             |
    When the gifts are sealed
    Then the link of "Zoë" opens on "Zoë gives to Jean-François, Noël & Cie 🎄, 5 to 10 €"

  Scenario: A link with no currency keeps it empty
    Given the gifts of "Christmas 2026", from 20 to 30 ""
      | Léa -> Marc             |
      | Marc -> Maximilienne    |
      | Maximilienne -> Léa     |
    When the gifts are sealed
    Then the link of "Léa" opens on "Léa gives to Marc, Christmas 2026, 20 to 30"

  Scenario: A link made before the currency opens in CHF
    When the gift of "Léa" is sealed as before the currency
    Then the link of "Léa" opens on "Léa gives to Marc, Christmas 2026, 20 to 30 CHF"
