@not-found
Feature: The not-found page
  As a visitor who followed a broken link
  I want the site's own not-found page
  So that I can find my way back

  @js-off
  Scenario: A missing page shows the site's not-found page
    Then the 404 page should be available
    And the missing page "/no-such-page/" should show the site's not-found page
    And I should see "This is not the page you were looking for"
