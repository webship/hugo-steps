@shortcodes
Feature: Shortcodes
  As the editor of a generated site
  I want a figure and highlighted code from a shortcode
  So that a page shows an image with its caption and readable code

  Scenario: A figure and highlighted code
    Given I am on "/posts/shortcodes/"
    Then the page should show the figure "The sample figure"
    And the page should show highlighted code
