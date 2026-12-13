Feature: Tornado

  Checked by eye in the croquis: the graphics card computes these scenarios.
  Node has none, so the tests do not run this file.

  Background:
    Given the name "ALISA ET LOU" in cubes, with the seed 1984
    And all the cubes are there

  Scenario: The tornado takes the snow
    When I hold the button down for 3 seconds
    Then the flakes near the place turn around it, in the same way as the cubes
    And the flakes far from it fall as before

  Scenario: The tornado makes no wave on the water
    When I hold the button down on the floor
    Then the water stays as the rain makes it
