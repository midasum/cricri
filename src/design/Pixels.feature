Feature: Pixels

  A name is drawn very small. Each pixel of the drawing is one cube on the
  floor. A row of a table below is a row of pixels, and "#" is a full one.

  Scenario: Each full pixel is a cube, and the name is in the middle
    Given the pixels
      | #.# |
      | .#. |
    Then the cubes are at "-1 0.5, 1 0.5, 0 -0.5"

  Scenario: Empty rows and columns around the name do not move it
    Given the pixels
      | ..... |
      | .#.#. |
      | ..... |
    Then the cubes are at "-1 0, 1 0"

  Scenario: A short name is on one line
    Given the name "Léa"
    Then the lines are "LÉA"

  Scenario: The cubes write the name in capitals, with its accents
    Then the lines of these names are
      | lou      | LOU      |
      | Éloïse   | ÉLOÏSE   |
      | François | FRANÇOIS |

  Scenario: A long name is on two lines, cut at a space or a hyphen
    Then the lines of these names are
      | Marie-Antoinette | MARIE- / ANTOINETTE |
      | Jean François    | JEAN / FRANÇOIS     |
      | Maximilienne     | MAXIMILIENNE        |

  Scenario: Each cube has one of the 8 inner colors, at random
    Given 800 cubes
    Then each of the 8 inner colors is on at least 60 cubes
    And two cubes with the same inner color do not show the same moment of it
