Feature: Gift

  The address decides the page. With nothing after the "#", it is the setup
  page. With a link, it is the gift page. In the folder "/text/", the page
  is in the text look.

  Scenario: An address with no gift opens the setup page
    Given the address ends with ""
    Then the page is "setup"

  Scenario: The address asks for the text, and the setup page has no 3D background
    Given the address ends with "", at "/text/"
    Then the page is "setup"
    And the look is "text"
    And there is another look
    And the other look opens "/", with the same hash

  Scenario: The setup page removes its 3D background in the folder of the text
    Given the address ends with ""
    Then the look is "3D"
    And the other look opens "/text/", with the same hash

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

  Scenario: A click anywhere on the page opens the gift
    Given the link of "Léa", who gives to "Marc"
    When I click anywhere on the page
    Then the gift is "opening"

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
    And the look is "text"
    And there is no other look

  Scenario: The open gift shows the name in 3D, then in text when it is there
    Given the link of "Léa", who gives to "Marc"
    When I open the gift
    And the animation ends
    Then the look is "3D"
    And the name in text is not there
    When the mushrooms are there
    Then the name in text is there

  Scenario: The address asks for the text, and a link gives the 3D again
    Given the link of "Léa", who gives to "Marc", at "/text/"
    When I open the gift
    And the animation ends
    Then the look is "text"
    And there is another look
    And the other look opens "/", with the same hash

  Scenario: A link gives the same gift as text
    Given the link of "Léa", who gives to "Marc"
    When I open the gift
    And the animation ends
    Then the look is "3D"
    And the other look opens "/text/", with the same hash

  Scenario: The look stays when I see it again
    Given the link of "Léa", who gives to "Marc", at "/text/"
    When I open the gift
    And the animation ends
    And I see it again
    Then the look is "text"

  Scenario: A link makes a draw of my own
    Given the link of "Léa", who gives to "Marc"
    When I open the gift
    And the animation ends
    And the address changes to ""
    Then the page is "setup"

  Scenario: "Make my own" in the text look opens the setup at the root
    Given the link of "Léa", who gives to "Marc", at "/text/"
    When I open the gift
    And the animation ends
    Then "Make my own" opens "/"

  Scenario: A link gives the full screen, when the browser can
    Given the link of "Léa", who gives to "Marc"
    When I open the gift
    And the animation ends
    Then there is a link to the full screen
    When I ask for the full screen
    Then the page fills the screen
    And there is no link to the full screen

  Scenario: A browser with no full screen has no link for it
    Given the link of "Léa", who gives to "Marc"
    And the browser cannot show a page in full screen
    When I open the gift
    And the animation ends
    Then there is no link to the full screen

  Scenario: A browser that cannot draw in 3D shows the text, with no button
    Given the link of "Léa", who gives to "Marc"
    And the browser cannot draw the "3D" look
    When I open the gift
    And the animation ends
    Then the look is "text"
    And there is no other look

  Scenario: The 3D look that fails gives the text
    Given the link of "Léa", who gives to "Marc"
    When I open the gift
    And the animation ends
    And the "3D" look fails
    Then the look is "text"
    And there is no other look

  Scenario: A damaged link says so
    Given the address ends with "#x8Kq"
    Then the page is "broken"

  Scenario: Another link in the same tab shows the other gift
    Given the link of "Léa", who gives to "Marc"
    When the address changes to the link of "Marc", who gives to "Sofia"
    Then the gift is "closed"
    And the page shows "Marc"
    And the page does not hold "Sofia"
