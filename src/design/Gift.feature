Feature: Gift

  The address decides the page. With nothing after the "#", it is the setup
  page. With a link, it is the gift page.

  Scenario: An address with no gift opens the setup page
    Given the address ends with ""
    Then the page is "setup"

  Scenario: The gift waits for a click
    Given the link of "Léa", who gives to "Marc"
    Then the page is "gift"
    And the gift is "closed"
    And the page shows "Léa"
    And the page does not hold "Marc"

  Scenario: A click opens the gift
    Given the link of "Léa", who gives to "Marc"
    When I open the gift
    Then the gift is "opening"
    When the animation ends
    Then the gift is "open"
    And the page shows "Marc"

  Scenario: A second click during the animation does nothing
    Given the link of "Léa", who gives to "Marc"
    When I open the gift
    And I open the gift
    Then the gift is "opening"

  Scenario: The animation plays again
    Given the link of "Léa", who gives to "Marc"
    When I open the gift
    And the animation ends
    And I see it again
    Then the gift is "opening"

  Scenario: A person who asks for less motion sees the name immediately
    Given the link of "Léa", who gives to "Marc"
    And the system asks for less motion
    When I open the gift
    Then the gift is "open"

  Scenario: A damaged link says so
    Given the address ends with "#x8Kq"
    Then the page is "broken"

  Scenario: Another link in the same tab shows the other gift
    Given the link of "Léa", who gives to "Marc"
    When the address changes to the link of "Marc", who gives to "Sofia"
    Then the gift is "closed"
    And the page shows "Marc"
    And the page does not hold "Sofia"
