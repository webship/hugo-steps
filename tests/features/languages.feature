@languages
Feature: Languages
  As a visitor who reads another language
  I want to switch a page to its translation
  So that I read the site in my language

  Scenario: A page with a translation, switched to it and back
    Given I am on "/posts/first-post/"
    Then the page language should be "en"
    And the page should be offered in "fr"
    When I switch the language to "fr"
    Then the page language should be "fr"
    And I should see "Premier article"
    When I switch the language to "en"
    Then the page language should be "en"

  Scenario: The menu of the other language
    Given I am on "/fr/"
    Then the main menu should list "Articles" and "À propos"

  Scenario: A page without a translation offers none
    Given I am on "/posts/third-post/"
    Then the page should not be offered in "fr"
