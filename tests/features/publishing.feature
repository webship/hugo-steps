@publishing
Feature: What is published
  As the editor of a generated site
  I want drafts and pages dated in the future kept out, and old addresses kept working
  So that the site shows only what is ready, at addresses that last

  Scenario: Drafts and future pages are not published
    Then the page "/posts/first-post/" should be published
    And the page "/posts/draft-post/" should not be published
    And the page "/posts/future-post/" should not be published
    And the sitemap should not list "/posts/future-post/"

  Scenario: An old address leads to the page's address now
    Then the old address "/old/second-post/" should lead to "/posts/second-post/"
