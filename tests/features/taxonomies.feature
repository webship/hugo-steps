@taxonomies
Feature: Tags and categories
  As a visitor of a generated site
  I want to find the pages of a tag or a category
  So that I can read what belongs together

  Scenario: A post's tags and category, and the page of a tag
    Given I am on "/posts/second-post/"
    Then the page should be tagged "Testing" and "Release"
    And the page should be in the category "News"
    When I open the tag "Release"
    Then the list should show "Fifth post" and "Third post"

  Scenario: The page of a category
    Given I am on "/posts/third-post/"
    When I open the category "Guides"
    Then the list should show "Shortcodes" and "Fourth post"
