Feature: Mushrooms

  The name in mushrooms, one for each pixel, with grass around it. A mushroom
  has a root: the wind bends it, and takes its cap when the cap gets light.

  Background:
    Given the name "Patrick-Emmanuel" in mushrooms, with the seed 1984
    And 8 seconds pass after the opening

  Scenario: The stem comes first, then the cap opens
    When a mushroom has half of its size
    Then its stem has more than half of its height
    And its cap is narrower than at the end

  Scenario: A narrow cap is high and pointed, on a longer stem
    Given the narrowest and the widest mushroom
    Then the narrow one is higher, more pointed, and on a longer stem
    And the wide one is flat

  Scenario: The mushrooms start where the spores fell
    Given the gift opens, and the spores fall on the left of the name
    Then the mushrooms on the left start to grow first
    And the mushrooms that no spore warmed start 6 seconds after the last spore

  Scenario: A mushroom keeps its root
    When the wind blows for 60 seconds
    Then no stem moved from its place on the floor

  Scenario: The wind bends the stems
    When the wind blows for 10 seconds
    Then the stems bend more in the direction of the wind than against it
    And no cap is farther than 0.5 from its root

  Scenario: The caps age 2 times faster than the cubes
    When the wind blows for 23 seconds
    Then about half of the caps came off
    And 8 cubes of 10 are at less than 0.5 from their places

  Scenario: The wind takes the caps, and the stems stay
    When the wind blows for 60 seconds
    Then all the caps came off
    And each stem is still on its root, with a point

  Scenario: The grass leaves the name free
    Then no blade is at less than 0.8 from a mushroom
    And no blade is higher than its distance from a mushroom

  Scenario: On a telephone, the eye comes near the mushrooms
    Given a screen of 390 × 844 pixels
    When 18 seconds pass after the opening
    Then the eye is 2.5 times nearer than the distance that shows the full name

  Scenario: On a telephone, the name comes on the floor
    Given a screen of 390 × 844 pixels
    When the mushrooms are there
    Then the name is on the floor, in front of the mushrooms
    And the name on the floor is on the screen

  Scenario: On a computer, the eye frames the mushrooms and the name on the floor
    Given a screen of 1440 × 900 pixels
    When 25 seconds pass after the opening
    Then the eye is between 0.9 and 1.6 times the distance that shows the full name
    And the full name is on the screen
    And the name is on the floor, in front of the mushrooms
    And the name on the floor is on the screen

  Scenario: On a smaller computer, the mushrooms and the name on the floor fit
    Given a screen of 1024 × 768 pixels
    When 25 seconds pass after the opening
    Then the full name is on the screen
    And the name on the floor is on the screen

  Scenario: The name lights up before the last mushrooms
    Given a screen of 1440 × 900 pixels
    Then the name lights up 4 seconds before all the mushrooms are there

  Scenario: Cubes and mushrooms are mixed
    Given the name "Patrick-Emmanuel" in cubes and mushrooms
    Then about half of the pixels are mushrooms, and the others are cubes
    And a cap that the wind takes can hit a cube
