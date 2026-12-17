<p align="center"><img src="https://raw.githubusercontent.com/webship/hugo-steps/2.0.x/assets/logo.svg" alt="Hugo logo" width="160"></p>

# hugo-steps

[![Test](https://github.com/webship/hugo-steps/actions/workflows/test.yml/badge.svg)](https://github.com/webship/hugo-steps/actions/workflows/test.yml)

<!-- links:start -->
**Links:** [npm](https://www.npmjs.com/package/@webship-js/hugo-steps) · [GitHub](https://github.com/webship/hugo-steps) · [Issues](https://github.com/webship/hugo-steps/issues) · [Changelog](https://github.com/webship/hugo-steps/blob/2.0.x/CHANGELOG.md) · [Docs](https://webship.co/docs/webship-js/2.0.x/hugo-step-definitions) · [Webship-js](https://webship.co/docs/webship-js/2.0.x)
<!-- links:end -->

Cucumber step definitions for testing sites made with Hugo, the static site generator, with
[webship-js](https://webship.co/docs/webship-js/2.0.x), a BDD browser automation harness built on Playwright and
Cucumber-js. The pack covers what a generated site gives its visitors and the crawlers that read it:

- **the main menu, the sections and their lists**: the menu's items and where they lead, the pages a list shows, its
  pages of results and the pager;
- **tags and categories**: a page's tags and category, and the pages of a tag or a category;
- **the feed, the sitemap and the robots file**: what they list, and that they leave out drafts and future pages;
- **languages**: a page's language, the switch to its translation, the menu of another language;
- **what is published**: drafts and pages dated in the future kept out, old addresses (aliases) that lead to the page;
- **shortcode output**: a figure with its caption and image, highlighted code;
- **the not-found page**: a missing address answered 404 with the site's own page.

A generated site is files: the steps read each page as the server sends it (its status, its markup) and as a person
sees it, and the feed, the sitemap and the robots file as text. There is nothing to wait on but a page's own load.

No step phrase names the platform: a scenario reads `When I go to page 2 of the list` and
`Then the page "/posts/draft-post/" should not be published`.

CI builds the pack's test site (`site/`) with the generator's own image at a pinned release, the theme the
generator's quick start uses (Ananke) at a pinned commit, serves it with nginx, runs the whole suite twice and then the
assertions that must fail, on every push and pull request; see [The test site](#the-test-site) and
[`.github/workflows/test.yml`](.github/workflows/test.yml).

## From nothing to a green run

What the machine needs: Docker, git, curl, and Node.js 24 or later with npm. The generator and the web server run in
containers.

**1. The site.** Either way makes the same site: the content of this pack's `site/` (seven posts, five published, a
draft and one dated in the future; tags and categories; an English and a French side; an old address; a page with a
figure and highlighted code), built with the theme Ananke.

The pack's own build script (the one CI runs) builds it and serves it in containers:

```bash
git clone https://github.com/webship/hugo-steps.git
SITE_DIR="$PWD/hugo-site" hugo-steps/.github/scripts/build-site.sh
```

The site answers at `http://127.0.0.1:1313` (`hugo-steps/.github/scripts/build-site.sh stop` stops it).

In the [Webship Workspace](https://github.com/webship/workspace) (container-based, DDEV by default), its Hugo plugin
builds the same site in a sites folder and wires this pack into the testing setup of the site. A static site has no
accounts:

```bash
bash core/scripts/plugins.sh --require @webship.co/workspace-hugo --with-needs
bash core/scripts/plugins.sh --activate hugo --with-needs
bash core/scripts/plugins.sh --install hugo
bash dev/cmd-hugo-project.sh hugosite --install --sample-content
bash dev/cmd-tools-testing.sh hugosite --run
```

That site answers at `https://hugosite.ddev.site`.

**2. A test project.**

```bash
mkdir site-tests && cd site-tests
npm init -y
npm install --save-dev webship-js @webship-js/hugo-steps
npx init-webship-js
```

**3. `cucumber.js`.** Add the pack's step definitions after webship-js's own:

```javascript
requireModule: ['tsx/cjs'],
require: [
  'node_modules/webship-js/tests/step-definitions/**/*.js',
  'node_modules/@webship-js/hugo-steps/tests/step-definitions/**/*.js',
],
tags: process.env.CUCUMBER_TAGS || 'not @wip and not @must-fail',
worldParameters: {
  launchUrl: process.env.LAUNCH_URL || 'http://127.0.0.1:1313',
  // … webship-js's own parameters (minWaitTime, screenshot, javascript …)
},
```

This repository's own [`cucumber.js`](cucumber.js) is a whole example.

**4. A feature.** Copy one of the pack's features (they ship in `node_modules/@webship-js/hugo-steps/tests/features/`)
into `tests/features/`, or write one:

```gherkin
Feature: The posts
  Scenario: The second page of the list
    Given I am on "/posts/"
    When I go to page 2 of the list
    Then the list should be on page 2 of 3
```

**5. Run.** Set `LAUNCH_URL` to the site's address (the default is the build script's), and run:

```bash
LAUNCH_URL=http://127.0.0.1:1313 npx cucumber-js
LAUNCH_URL=https://hugosite.ddev.site npx cucumber-js        # the Workspace's site
npx cucumber-js tests/features/feeds.feature                 # one feature
CUCUMBER_TAGS=@languages npx cucumber-js                     # one tag
```

## Install

```bash
npm install --save-dev webship-js @webship-js/hugo-steps
```

Then add its steps to `cucumber.js`, after those of webship-js, as in [From nothing to a green run](#from-nothing-to-a-green-run).

In the [Webship Workspace](https://webship.co/docs/webship-workspace/1.0.x) (container-based, DDEV by default), the [`@webship.co/workspace-hugo`](https://webship.co/docs/webship-workspace/1.0.x/plugins/hugo) plugin builds a site and wires this pack into its tests: see [its Install section](https://github.com/webship/workspace-hugo#install).

## Users and roles

None: the sites this covers have no sign-in, so no account is needed.

## Steps

Each step's JSDoc in [`tests/step-definitions/`](tests/step-definitions) gives five ways to write it and what it says
when it fails.

| Step | What it does |
| --- | --- |
| `When I open the main menu item "Posts"` | An item of the header's menu, clicked |
| `Then the main menu should list "Posts", "Tags" and "About"` | The menu's items, each leading to a page that answers |
| `Then the list should show "Shortcodes" and "Fifth post"` / `should not show` | The pages a list shows, by title |
| `Then the list should show 2 pages` | How many pages it shows |
| `When I go to page 2 of the list` | The pager's link to that page of results |
| `Then the list should be on page 2 of 3` | The page shown and how many there are |
| `Then the page should be tagged "Testing" and "Release"` / `in the category "News"` | A page's tags or category |
| `When I open the tag "Release"` / `the category "Guides"` | The page of a tag or a category, from a page that links to it |
| `When I switch the language to "fr"` | The language switcher's link |
| `Then the page should be offered in "fr"` / `should not be offered` | Whether the page has a translation |
| `Then the old address "/old/second-post/" should lead to "/posts/second-post/"` | An alias leads the browser on |
| `Then the page "/posts/draft-post/" should not be published` / `should be published` | The page answers, or answers 404 |
| `Then the page should show the figure "The sample figure"` | A figure with that caption and its image loaded |
| `Then the page should show highlighted code` | Code in colours |
| `Then the missing page "/no-such-page/" should show the site's not-found page` | A 404 with the site's own page |
| `Then the 404 page should be available` | `404.html` is built |
| `Then the sitemap should list "/fr/about/"` / `should not list` | The sitemap (and the sitemaps of its index) |
| `Then the RSS feed should be valid` / `at "/fr/index.xml"` | An RSS 2.0 feed |
| `Then the RSS feed should list "First post"` / `should not list` | An item of the feed |
| `Then the robots file should allow crawling` / `should point to the sitemap` | The robots file |

The page's language is webship-js's own step: `Then the page language should be "fr"`.

## Rules of a suite

- **A suite only reads the site**: it builds nothing and changes nothing.
- **Build the site for the address it is served at**: its aliases, its feed and its sitemap name that address
  (`--baseURL`); the build script and the Workspace's builder do.
- **Serve a missing page with the site's own `404.html` and the status 404**: the build script's nginx and the
  Workspace's builder do.

## Shared phrases

`the 404 page should be available`, `the sitemap should list "…"`, `the RSS feed (at "…") should be valid` and
`the RSS feed (at "…") should list "…"` are the same phrases as in the packs of other static site generators (Astro,
Gatsby), so a feature reads the same on any of them. A project tests one generator: load one of these packs, not two.

## The test site

[`.github/scripts/build-site.sh`](.github/scripts/build-site.sh):

1. the theme Ananke (MIT) at `v2.23.0`, checked to be the commit it pins;
2. the site of [`site/`](site) built by the generator's own image at `v0.171.2` (`--minify`, `--baseURL` the address it
   is served at): two posts a page, tags and categories, English and French, a robots file, a sitemap index;
3. served by nginx (`error_page 404 /404.html`) at `http://127.0.0.1:1313`.

## The assertions that must fail

[`tests/must-fail/assertions.feature`](tests/must-fail/assertions.feature) asserts what the site is not (a menu item, a
page, a tag, a published draft …). `npm run test:must-fail` runs them and checks that each fails with its message and
a hint.

## Logo

The logo is the Hugo icon of [Simple Icons](https://simpleicons.org) 16.37.0 (CC0-1.0), filled with the brand colour
the set lists (`#FF4088`).

## Sponsor

Webship-js, its step packs, Webship Workspace and its plugins are free and open source. If they help your team, please [sponsor Webship](https://webship.co/sponsor). Sponsorship keeps them working with every new release of the platforms they test.

## License

MIT, see [LICENSE](LICENSE).
