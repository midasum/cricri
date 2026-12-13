Feature: Cubes

  The cubes of the name stand on the floor, and the wind pushes them. These
  scenarios use the real engine and the real wind. A distance of 1 is the
  width of one pixel.

  Background:
    Given the cubes of "Marc" and the wind with the seed 1984

  Scenario: The cubes grow on the floor, each at its moment
    When 4 seconds pass after the opening
    Then some cubes have their full size, some are smaller, and some are not there
    And each cube stands on the floor

  Scenario: The cubes are all there at the given time
    When 20 seconds pass after the opening
    Then each cube is at less than 0.02 from its place

  Scenario: The growth is irregular, but has no jump
    When the cubes grow
    Then no cube becomes smaller
    And no cube grows by more than one fifth of its full size in 0.1 second

  Scenario: Close cubes grow together
    When the cubes grow
    Then two neighbors are nearer in size than two cubes at a distance of 20, on average

  Scenario: A drop makes waves on the floor
    When one drop lands on the flat water
    Then a wave spreads around it, and gets weaker
    And after 5 seconds, the water is flat again

  Scenario: The rain becomes snow, slowly
    Then it rains with all its force while the cubes grow
    And at 8 seconds, some drops are flakes
    And at 53 seconds, all are flakes
    And after 5 minutes, it snows with the same force

  Scenario: The flakes are all different
    Given 1000 flakes
    Then about 6 in 10 are clumps, 2 in 10 balls of frost, 1 in 10 broken stars and 1 in 10 needles
    And the largest flake is more than 5 times the size of the smallest

  Scenario: A flake melts on the water
    When one flake lands on the flat water
    Then it gets smaller and goes out
    And the wave that it makes is weaker than the wave of a drop

  Scenario: The name is easy to read at first
    When 30 seconds pass
    Then 9 cubes of 10 are at less than 0.5 from their places

  Scenario: The cubes get light
    Then at the start, the weight is 2 times the normal one
    And at 75 seconds, the weight is a quarter of the normal one
    And the weight never goes up

  Scenario: The cubes become old everywhere
    When 60 seconds pass
    Then in each letter, some cubes moved

  Scenario: The wind takes the name
    When 60 seconds pass
    Then half of the cubes are at more than 3 from their places

  Scenario: The cubes turn as they slide
    When 60 seconds pass
    Then half of the cubes turned by more than 10 degrees
    And some turned to the left, and some to the right

  Scenario: The cubes do not spiral
    When 60 seconds pass
    Then 9 cubes of 10 turned by less than one full turn

  Scenario: The heavy cubes stay on the floor
    When 40 seconds pass
    Then no cube left the floor

  Scenario: A light cube leaves the floor, at times
    When 60 seconds pass
    Then some cubes left the floor
    And 8 cubes of 10 did not

  Scenario: I tilt the floor, to read the name better
    Then the tilt is 29 degrees
    When two fingers slide down by 80 pixels
    Then the tilt is 49 degrees
    And all the cubes of the name are on the screen
    When two fingers slide down by 300 pixels
    Then the tilt is 90 degrees

  Scenario: The name is in text when the cubes are there
    When 4 seconds pass after the opening
    Then the name is not in text on the screen
    When 20 seconds pass after the opening
    Then "Marc" is in text at the bottom right of the screen

  Scenario: The time stops when the page is hidden
    When the page is hidden for 10 minutes
    Then each cube is where it was

  Scenario: I see it again
    When 5 minutes pass
    And I see it again
    And 20 seconds pass after the opening
    Then each cube is at less than 0.02 from its place

  Scenario: A browser that cannot draw the cubes shows the name as text
    Then these browsers show the name as
      | WebGL2 and WebAssembly        | cubes |
      | no WebGL2                     | text  |
      | no WebAssembly                | text  |
      | the engine does not arrive    | text  |
      | the system asks less motion   | text  |

  Scenario: The name is not in the page before the click
    Given the link of "Léa", who gives to "Marc"
    Then no cube and no text of the page gives "Marc"
