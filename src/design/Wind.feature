Feature: Wind

  The wind makes the cubes old. At the start it takes one direction, at
  random. Then, all the time, each cube gets small forces of its own: gaussian
  around that direction. The cubes are heavy at first, and the forces do
  nothing. Then they get light, and the same forces move them.

  A force of 1 is the grip of one cube with its normal weight.

  Scenario: The same seed gives the same wind
    Given two winds with the seed 1984
    Then they push each cube with the same forces for 60 seconds

  Scenario: The direction is random, and stays
    Given 100 winds
    Then their directions go all around the floor
    And the direction of each wind is the same after 5 minutes

  Scenario: The forces are gaussian around the direction
    Given the wind with the seed 1984
    Then the mean of the forces is along the direction of the wind
    And some forces go against it

  Scenario: The wind stays the same
    Given the wind with the seed 1984
    Then its mean force in the first minute and in the fifth minute is the same

  Scenario: Close cubes get almost the same part of the force
    Given the wind with the seed 1984, all of it shared by the neighbors
    Then two cubes at a distance of 0.3 get almost the same force
    And two cubes at a distance of 30 do not

  Scenario: Each cube has a part of the force of its own
    Given the wind with the seed 1984, none of it shared by the neighbors
    Then at each moment, two neighbors do not get the same force

  Scenario: The wind goes up and down
    Given the wind with the seed 1984
    Then about half of the forces go up, and half go down
    And the part that goes up is weaker than the part along the floor

  Scenario: The wind never stops
    Given the wind with the seed 1984
    Then in each period of 10 seconds, each cube gets a force
