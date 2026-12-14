Feature: Setup

  The organizer gives an event, an amount, its currency and names. "Validate" makes the
  draw and gives one link for each person. A row of a list of names below
  is a field of the page.

  # ── The form ──────────────────────────────────────────────────────────

  Scenario: The form opens with an amount and one empty line
    Given a new setup
    Then the event reads ""
    And the minimum reads "20"
    And the maximum reads "30"
    And the currency reads ""
    And the lines are "_"

  # There is always one empty line at the end. It shows as "_".

  Scenario: A line that is not empty gives an empty line below it
    Given a new setup
    When I write "L" on line 1
    Then the lines are "L, _"
    When I write "Léa" on line 1
    Then the lines are "Léa, _"
    When I write "Marc" on line 2
    Then the lines are "Léa, Marc, _"

  Scenario: Spaces do not fill a line
    Given a new setup
    When I write "  " on line 1
    Then there is 1 line

  Scenario: A last name that I erase leaves one empty line
    Given a new setup
    When I write "Léa" on line 1
    And I write "Marc" on line 2
    And I write "" on line 2
    Then the lines are "Léa, _"

  Scenario: A name in the middle that I erase keeps its line
    Given a new setup
    When I write "Léa" on line 1
    And I write "Marc" on line 2
    And I write "Sofia" on line 3
    And I write "" on line 2
    Then the lines are "Léa, _, Sofia, _"

  Scenario: A person is removed
    Given the names
      | Léa   |
      | Marc  |
      | Sofia |
      | Noé   |
    When I remove "Marc"
    Then the lines are "Léa, Sofia, Noé, _"

  # ── What is refused ───────────────────────────────────────────────────

  Scenario: The event has no name
    Given a correct setup
    And the event is ""
    When I validate
    Then the event is refused with "event-missing"
    And there are no links

  Scenario: Two names are too few
    Given a correct setup
    And the names
      | Léa  |
      | Marc |
      |      |
    When I validate
    Then the names are refused with "too-few"

  Scenario: The same name is there two times, with other capitals and spaces
    Given a correct setup
    And the names
      | Léa   |
      | Marc  |
      | léa   |
      | Sofia |
    When I validate
    Then the names are refused with "duplicate: léa"

  Scenario: The minimum is more than the maximum
    Given a correct setup
    And the minimum is "40"
    When I validate
    Then the amount is refused with "min-over-max"

  Scenario: An amount is not a whole number
    Given a correct setup
    And the maximum is "thirty"
    When I validate
    Then the amount is refused with "not-a-number"

  Scenario: The minimum and the maximum are the same
    Given a correct setup
    And the minimum is "30"
    When I validate
    Then nothing is refused

  Scenario: A correction removes the refusal
    Given a correct setup
    And the event is ""
    When I validate
    And the event is "Christmas 2026"
    Then nothing is refused

  # ── The links ─────────────────────────────────────────────────────────

  Scenario: The links hold the currency, with no space around it
    Given a correct setup
    And the currency is " € "
    When I validate
    Then the link of "Léa" holds the currency "€"

  Scenario: Each person has a link, in the order of the form
    Given a correct setup
    And the names
      | Léa   |
      |       |
      | Marc  |
      | Sofia |
    When I validate
    Then the links are for "Léa, Marc, Sofia"

  Scenario: A link is copied
    Given a correct setup
    When I validate
    And I copy the link of "Léa"
    Then the clipboard holds the link of "Léa"
    And "Léa" is marked as copied

  Scenario: All the links are copied, one line for each person
    Given a correct setup
    When I validate
    And I copy all the links
    Then the clipboard holds one line for each of "Léa, Marc, Sofia"

  Scenario: A change of the list asks first
    Given a correct setup
    When I validate
    And I change the list
    Then the page warns that the links will change
    When I confirm
    Then the form shows with the names "Léa, Marc, Sofia"
    And there are no links

  Scenario: The links stay when I do not confirm
    Given a correct setup
    When I validate
    And I change the list
    And I cancel
    Then the links are for "Léa, Marc, Sofia"
