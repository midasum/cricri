Feature: Mushrooms

  Checked by eye in the croquis: the graphics card draws the name on the
  floor, and the CSS of the page hides the name in text. Node has neither, so the tests do not run this file.

  Background:
    Given the name "Patrick-Emmanuel" in mushrooms, with the seed 1984

  Scenario: On a telephone, the name lights up under the water
    Given a screen of 390 × 844 pixels
    When the mushrooms are there
    Then the name lights up on the floor in 3 seconds, 4 seconds before the last mushrooms
    And its letters are cyan, just under the water, as the lines of the floor
    And the rain makes its waves over them
    And the name in text is not at the bottom right

  Scenario: On a computer, the name lights up under the water too
    Given a screen of 1440 × 900 pixels
    When the mushrooms are there
    Then the eye looks a little lower, and the full name stays on the screen
    And the name lights up on the floor, in front of the mushrooms
    And the name in text is not at the bottom right

  Scenario: A pinch stops the eye on its way
    Given a screen of 390 × 844 pixels
    When 10 seconds pass after the opening
    And two fingers go apart over the name
    Then the eye does not come nearer by itself
