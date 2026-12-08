@lists
Feature: The menu, the sections and their lists
  As a visitor of a generated site
  I want to find its sections from its menu and page through their lists
  So that I can reach every page the site has

  The test site has seven posts: five published, a draft and one dated in the future. Its lists show two at a time,
  newest first.

  Scenario: The main menu leads to the posts
    Given I am on the homepage
    Then the main menu should list "Posts", "Tags" and "About"
    When I open the main menu item "Posts"
    Then the list should show 2 pages
    And the list should show "Shortcodes" and "Fifth post"
    And the list should be on page 1 of 3

  Scenario: The second page of the list
    Given I am on "/posts/"
    When I go to page 2 of the list
    Then the list should be on page 2 of 3
    And the list should show "Fourth post" and "Third post"
    And the list should not show "Draft post"
