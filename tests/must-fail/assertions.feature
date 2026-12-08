@must-fail
Feature: Assertions that must fail
  Each scenario asserts what the test site is not: its last step must fail with the message its description
  announces, and a hint. tests/check-must-fail.js runs them (npm run test:must-fail). They only read the site.

  Scenario: A menu item the site does not have
    Fails with: The main menu does not list "Blog"; it lists: Posts, Tags, About
    Given I am on the homepage
    Then the main menu should list "Blog"

  Scenario: A page the list does not show
    Fails with: The list does not show "Draft post"; it shows: Shortcodes, Fifth post
    Given I am on "/posts/"
    Then the list should show "Draft post"

  Scenario: The wrong number of pages
    Fails with: The list shows 2 pages, not 3: Shortcodes, Fifth post
    Given I am on "/posts/"
    Then the list should show 3 pages

  Scenario: The wrong page of results
    Fails with: The list is on page 1 of 3, not on page 2 of 3.
    Given I am on "/posts/"
    Then the list should be on page 2 of 3

  Scenario: A tag the page does not have
    Fails with: The page is not tagged "Release"; it is tagged: Testing
    Given I am on "/posts/first-post/"
    Then the page should be tagged "Release"

  Scenario: A language the page is not offered in
    Fails with: The page is not offered in "fr"; it is offered in: nothing
    Given I am on "/posts/third-post/"
    Then the page should be offered in "fr"

  Scenario: A draft said to be published
    Fails with: The page "/posts/draft-post/" is not published: it answers 404.
    Then the page "/posts/draft-post/" should be published

  Scenario: A draft in the feed
    Fails with: Expected the RSS feed /index.xml to list "Draft post"
    Then the RSS feed should list "Draft post"

  Scenario: A future page in the sitemap
    Fails with: Expected the sitemap to list "/posts/future-post/"
    Then the sitemap should list "/posts/future-post/"

  Scenario: Crawlers kept out
    Fails with: The robots file does allow crawling: it keeps no crawler out.
    Then the robots file should not allow crawling

  Scenario: An old address that leads elsewhere
    Fails with: The old address "/old/second-post/" leads to "/posts/second-post/", not "/posts/first-post/".
    Then the old address "/old/second-post/" should lead to "/posts/first-post/"

  Scenario: A figure the page does not have
    Fails with: The page shows no figure "A chart"; its figures: The sample figure
    Given I am on "/posts/shortcodes/"
    Then the page should show the figure "A chart"

  Scenario: A page that is there, said to be missing
    Fails with: The missing page "/posts/first-post/" answers 200, not 404.
    Then the missing page "/posts/first-post/" should show the site's not-found page
