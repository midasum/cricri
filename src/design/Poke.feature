Feature: Tornado

  The mouse or a finger cannot take a cube. Where it touches, it makes a
  tornado, which follows it and grows while it stays down. Two fingers move
  the view.

  Background:
    Given the name "ALISA ET LOU" in cubes, with the seed 1984
    And all the cubes are there

  Scenario: A click makes a tornado
    When I click between two cubes
    Then the cubes near the place turn around it
    And a cube at more than 3 sizes of the eye from the place gets no force from the tornado

  Scenario: The tornado grows while I hold
    When I hold the button down for 1 second, then for 4 seconds
    Then the tornado is wider and stronger after 4 seconds
    And it never gets wider or stronger than its most

  Scenario: The tornado follows the pointer
    When I hold the button down and drag to the right
    Then the tornado goes to the right with the pointer
    And the view does not turn

  Scenario: The tornado calms down slowly when I let go
    When I hold the button down for 2 seconds, then let it go
    Then the tornado stays where it is
    And its force loses the same part in each second, with no jump
    And no thing gets a force from it after 6 seconds

  Scenario: A strong tornado lifts the things
    When I hold the button down on the name for 5 seconds
    Then some cubes and caps leave the floor

  Scenario: A mushroom springs back
    Given the name in mushrooms
    When I click on a mushroom one time
    Then its stem bends around the place of the click
    And its cap is still on its stem after 3 seconds

  Scenario: Two fingers turn the view and make no tornado
    When two fingers slide together over the name
    Then the view turns
    And the tornado stops when the second finger touches

  Scenario: Two fingers on a trackpad turn the view
    When two fingers slide on the trackpad
    Then the view turns

  Scenario: A pinch moves the eye toward the fingers
    When two fingers go apart over the first letter
    Then the eye comes nearer
    And the place between the two fingers stays under them
    But never nearer than 5 times the distance that shows the full name

  Scenario: A pinch on a trackpad moves the eye toward the pointer
    When I pinch on the trackpad over the first letter
    Then the eye comes nearer
    And the place under the pointer stays under it

  Scenario: A double tap puts the view back
    When I turn the view
    And two fingers go apart over the first letter
    And I tap two times quickly
    Then the tilt is 41 degrees and the turn is -18 degrees
    And the eye shows the full name
