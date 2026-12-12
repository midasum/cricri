Feature: Draw

  The draw puts the persons in a circle, in a random order. Each person
  gives to the next one, and the last gives to the first.

  Scenario: Each person gives to the next one in the circle
    Given the shuffle gives "Sofia, Léa, Noé, Marc"
    When the draw is made
    Then the gifts are
      | Sofia -> Léa   |
      | Léa -> Noé     |
      | Noé -> Marc    |
      | Marc -> Sofia  |

  Scenario: The rules hold for each draw
    Given the real shuffle and the names "Léa, Marc, Sofia, Noé, Inès"
    When the draw is made 1000 times
    Then each person gives one gift
    And each person receives one gift
    And no person gives to themselves
    And no two persons give to each other

  Scenario: Each person can give to each other person
    Given the real shuffle and the names "Léa, Marc, Sofia, Noé, Inès"
    When the draw is made 1000 times
    Then "Léa" gives to each of "Marc, Sofia, Noé, Inès" at least 150 times
