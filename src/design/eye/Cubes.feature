Feature: Cubes

  Checked by eye in the croquis: the graphics card computes these scenarios,
  or the CSS of the page places it. Node has neither, so the tests do not run
  this file.

  Background:
    Given the cubes of "Marc" and the wind with the seed 1984

  Scenario: A drop makes waves on the floor
    When one drop lands on the flat water
    Then a wave spreads around it, and gets weaker
    And after 5 seconds, the water is flat again

  Scenario: The flakes are all different
    Given 1000 flakes
    Then about 6 in 10 are clumps, 2 in 10 balls of frost, 1 in 10 broken stars and 1 in 10 needles
    And the largest flake is more than 5 times the size of the smallest

  Scenario: A flake melts on the water
    When one flake lands on the flat water
    Then it gets smaller and goes out
    And the wave that it makes is weaker than the wave of a drop

  Scenario: The name is in text when the cubes are there
    When 4 seconds pass after the opening
    Then the name is not in text on the screen
    When 20 seconds pass after the opening
    Then "Marc" is in text at the bottom right of the screen
