@feeds
Feature: The feed, the sitemap and the robots file
  As a crawler or a feed reader
  I want the site's feed, sitemap and robots file
  So that I find what the site publishes, and only that

  Scenario: The feed lists what is published
    Then the RSS feed should be valid
    And the RSS feed should list "First post"
    And the RSS feed should not list "Draft post"
    And the RSS feed should not list "Future post"
    And the RSS feed at "/tags/release/index.xml" should list "Third post"

  Scenario: The sitemap lists the pages of every language
    Then the sitemap should list "/posts/first-post/"
    And the sitemap should list "/fr/about/"
    And the sitemap should not list "/posts/draft-post/"

  Scenario: The robots file
    Then the robots file should allow crawling
    And the robots file should point to the sitemap
