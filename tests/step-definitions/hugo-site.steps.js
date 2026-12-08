'use strict';

// The pages of a generated site as a visitor meets them: the main menu, the lists of a section with their pages of
// results, the tags and categories, the languages and the switch between them, the old addresses that lead to new
// ones, what is published and what is not, the output of shortcodes, and the not-found page; and the files a crawler
// reads: the feed, the sitemap and the robots file.

const { When, Then } = require('@cucumber/cucumber');
const h = require('./hugo-helpers');

/**
 * The items of the site's main menu (its header navigation), as a person reads them: not the site's name (a link to its
 * home page) and not the language switcher (links named by a language's code).
 */
async function menu(page) {
  return page.evaluate(() => {
    const nav = document.querySelector('header nav') || document.querySelector('nav');
    return nav ? [...nav.querySelectorAll('a')].map((a) => ({ text: a.innerText.replace(/\s+/g, ' ').trim(), href: a.getAttribute('href') || '' }))
      .filter((i) => i.text && !/^\/([a-z]{2}(-[a-z]{2})?\/)?$/i.test(i.href) && !/^[a-z]{2}(-[A-Za-z]{2})?$/.test(i.text)) : [];
  });
}

/** The pages a list shows: the title of each summary (a heading that links to its page) in the page's main part. */
async function listed(page) {
  return page.evaluate(() => [...document.querySelectorAll('main article h1 a, main article h2 a, main article h3 a')]
    .map((a) => a.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean));
}

/**
 * Open an item of the site's main menu by its name, as a person clicks it.
 *
 * Example #1: When I open the main menu item "Posts"
 * Example #2: When I open the main menu item "Tags"
 * Example #3: And I open the main menu item "About"
 * Example #4: When we open the main menu item "Articles"
 * Example #5: * I open the main menu item "Posts"
 *
 * Fails with: The main menu has no item "Blog"; it has: Posts, Tags, About
 * Hint: Check the name as the menu shows it, in the page's language.
 */
When(/^(?:I|we) open the main menu item "([^"]+)"$/, async function (name) {
  const page = this.page;
  const items = await menu(page);
  if (!items.some((i) => i.text === name)) throw h.failure(page, `The main menu has no item "${name}"; it has: ${items.map((i) => i.text).join(', ') || 'nothing'}`, { hint: 'Check the name as the menu shows it, in the page\'s language.' });
  const nav = page.locator('header nav').or(page.locator('nav')).first();
  await Promise.all([page.waitForLoadState('load'), nav.getByRole('link', { name, exact: true }).first().click()]);
});

/**
 * The site's main menu lists these items (their names, in any order), and every one of them leads to a page of the site.
 *
 * Example #1: Then the main menu should list "Posts", "Tags" and "About"
 * Example #2: Then the main menu should list "Articles" and "À propos"
 * Example #3: And the main menu should list "Posts"
 * Example #4: Then the main menu should list "Tags" and "About"
 * Example #5: * the main menu should list "Posts", "Tags" and "About"
 *
 * Fails with: The main menu does not list "Blog"; it lists: Posts, Tags, About
 * Hint: The menu is the site's configuration (its menus), per language.
 */
Then(/^the main menu should list ((?:"[^"]+"(?:, | and )?)+)$/, async function (list) {
  const page = this.page;
  const items = await menu(page);
  const missing = h.names(list).filter((n) => !items.some((i) => i.text === n));
  if (missing.length) throw h.failure(page, `The main menu does not list ${missing.map((m) => `"${m}"`).join(', ')}; it lists: ${items.map((i) => i.text).join(', ') || 'nothing'}`, { hint: 'The menu is the site\'s configuration (its menus), per language.' });
  for (const n of h.names(list)) {
    const href = items.find((i) => i.text === n).href;
    const status = (await h.fetchFile(this, href)).status;
    if (status !== 200) throw h.failure(page, `The main menu item "${n}" leads to ${href}, which answers ${status}.`, { hint: 'A menu item names a page of the site (pageRef): check it exists in this language.' });
  }
});

/**
 * The list shown (a section, a tag, a category, a page of results) shows these pages by their titles, or does not.
 *
 * Example #1: Then the list should show "Shortcodes" and "Fifth post"
 * Example #2: Then the list should not show "Draft post"
 * Example #3: And the list should show "First post"
 * Example #4: Then the list should not show "Future post"
 * Example #5: * the list should show "Fourth post", "Third post" and "Second post"
 *
 * Fails with: The list does not show "Draft post"; it shows: Shortcodes, Fifth post
 * Hint: A list shows a few pages at a time: go to its other pages of results.
 */
Then(/^the list should( not)? show ((?:"[^"]+"(?:, | and )?)+)$/, async function (not, list) {
  const page = this.page;
  const shown = await listed(page);
  const wrong = h.names(list).filter((n) => shown.includes(n) === Boolean(not));
  if (wrong.length) throw h.failure(page, `The list ${not ? 'shows' : 'does not show'} ${wrong.map((w) => `"${w}"`).join(', ')}; it shows: ${shown.join(', ') || 'nothing'}`, { hint: 'A list shows a few pages at a time: go to its other pages of results.' });
});

/**
 * The list shown shows this many pages.
 *
 * Example #1: Then the list should show 2 pages
 * Example #2: Then the list should show 1 page
 * Example #3: And the list should show 2 pages
 * Example #4: Then the list should show 4 pages
 * Example #5: * the list should show 1 page
 *
 * Fails with: The list shows 2 pages, not 3: Shortcodes, Fifth post
 * Hint: The site shows a few pages at a time (its pagination): count the pages of this page of results.
 */
Then(/^the list should show (\d+) pages?$/, async function (count) {
  const page = this.page;
  const shown = await listed(page);
  if (shown.length !== Number(count)) throw h.failure(page, `The list shows ${shown.length} pages, not ${count}: ${shown.join(', ')}`, { hint: 'The site shows a few pages at a time (its pagination): count the pages of this page of results.' });
});

/** The pager of a list: the number of the page shown and the numbers it links to. */
async function pager(page) {
  return page.evaluate(() => {
    const links = [...document.querySelectorAll('.pagination a, nav[aria-label*="agination" i] a')];
    const numbers = links.map((a) => Number(((a.getAttribute('aria-label') || '').match(/(\d+)/) || [])[1] || a.innerText.trim())).filter((n) => Number.isInteger(n) && n > 0);
    const current = links.find((a) => a.getAttribute('aria-current') === 'page');
    return { current: current ? Number(current.innerText.trim()) : (numbers.length ? 1 : 0), last: numbers.length ? Math.max(...numbers) : 0 };
  });
}

/**
 * Go to a page of results of the list shown, with its pager.
 *
 * Example #1: When I go to page 2 of the list
 * Example #2: When I go to page 1 of the list
 * Example #3: And I go to page 3 of the list
 * Example #4: When we go to page 2 of the list
 * Example #5: * I go to page 2 of the list
 *
 * Fails with: The list has no page 9; it has 3 pages of results.
 * Hint: Open a list with more pages than its page size first.
 */
When(/^(?:I|we) go to page (\d+) of the list$/, async function (n) {
  const page = this.page;
  const { last } = await pager(page);
  if (Number(n) > last) throw h.failure(page, `The list has no page ${n}; it has ${last} pages of results.`, { hint: 'Open a list with more pages than its page size first.' });
  const link = page.locator(`.pagination a[aria-label="Page ${n}"], nav[aria-label*="agination" i] a[aria-label="Page ${n}"]`).first();
  await Promise.all([page.waitForLoadState('load'), link.click()]);
});

/**
 * The list shown is on this page of results, of so many.
 *
 * Example #1: Then the list should be on page 2 of 3
 * Example #2: Then the list should be on page 1 of 3
 * Example #3: And the list should be on page 3 of 3
 * Example #4: Then the list should be on page 1 of 2
 * Example #5: * the list should be on page 2 of 3
 *
 * Fails with: The list is on page 1 of 3, not on page 2 of 3.
 * Hint: The pager marks the page shown (aria-current).
 */
Then(/^the list should be on page (\d+) of (\d+)$/, async function (n, of) {
  const page = this.page;
  const { current, last } = await pager(page);
  if (current !== Number(n) || last !== Number(of)) throw h.failure(page, `The list is on page ${current} of ${last}, not on page ${n} of ${of}.`, { hint: 'The pager marks the page shown (aria-current).' });
});

/** The tags or categories a page links to: the names of its links into /tags/ or /categories/. */
async function terms(page, taxonomy) {
  return page.evaluate((taxonomy) => [...document.querySelectorAll(`main a[href*="/${taxonomy}/"], article a[href*="/${taxonomy}/"]`)]
    .filter((a) => new RegExp(`/${taxonomy}/[^/]+/?$`).test(a.getAttribute('href')))
    .map((a) => a.innerText.replace(/\s+/g, ' ').trim()), taxonomy);
}

/**
 * The page shown is tagged with these tags (the links to their pages), or filed in this category.
 *
 * Example #1: Then the page should be tagged "Testing" and "Release"
 * Example #2: Then the page should be in the category "News"
 * Example #3: And the page should be tagged "Release"
 * Example #4: Then the page should be in the category "Guides"
 * Example #5: * the page should be tagged "Testing"
 *
 * Fails with: The page is not tagged "Draft"; it is tagged: Testing, Release
 * Hint: A page's tags and categories are in its front matter.
 */
Then(/^the page should be (tagged|in the category) ((?:"[^"]+"(?:, | and )?)+)$/, async function (kind, list) {
  const page = this.page;
  const taxonomy = kind === 'tagged' ? 'tags' : 'categories';
  const has = await terms(page, taxonomy);
  const missing = h.names(list).filter((n) => !has.includes(n));
  if (missing.length) throw h.failure(page, `The page is not ${kind} ${missing.map((m) => `"${m}"`).join(', ')}; it is ${kind}: ${has.join(', ') || 'nothing'}`, { hint: 'A page\'s tags and categories are in its front matter.' });
});

/**
 * Open the page of a tag or a category from a page that links to it (its pill), as a person clicks it.
 *
 * Example #1: When I open the tag "Testing"
 * Example #2: When I open the category "News"
 * Example #3: And I open the tag "Release"
 * Example #4: When we open the category "Guides"
 * Example #5: * I open the tag "Testing"
 *
 * Fails with: The page links to no tag "Draft"; it links to: Testing, Release
 * Hint: Open a page that has that tag or category first, or the list of all tags.
 */
When(/^(?:I|we) open the (tag|category) "([^"]+)"$/, async function (kind, name) {
  const page = this.page;
  const taxonomy = kind === 'tag' ? 'tags' : 'categories';
  const has = await terms(page, taxonomy);
  if (!has.includes(name)) throw h.failure(page, `The page links to no ${kind} "${name}"; it links to: ${has.join(', ') || 'nothing'}`, { hint: 'Open a page that has that tag or category first, or the list of all tags.' });
  const link = page.locator(`main a[href*="/${taxonomy}/"], article a[href*="/${taxonomy}/"]`).filter({ hasText: new RegExp(`^\\s*${h.escape(name)}\\s*$`) }).first();
  await Promise.all([page.waitForLoadState('load'), link.click()]);
});

/** The links of a page to itself in another language: the language switcher, or the alternate links of its head. */
async function translations(page) {
  return page.evaluate(() => {
    const out = [];
    for (const l of document.querySelectorAll('link[rel="alternate"][hreflang]')) out.push({ lang: l.getAttribute('hreflang'), href: l.getAttribute('href'), text: l.getAttribute('hreflang') });
    for (const a of document.querySelectorAll('header a, nav a')) {
      const t = a.innerText.replace(/\s+/g, ' ').trim();
      if (/^[a-z]{2}(-[A-Za-z]{2})?$/.test(t)) out.push({ lang: t, href: a.getAttribute('href'), text: t, link: true });
    }
    return out;
  });
}

/**
 * Switch the page shown to another language with the site's language switcher (a link named by the language).
 *
 * Example #1: When I switch the language to "fr"
 * Example #2: When I switch the language to "en"
 * Example #3: And I switch the language to "fr"
 * Example #4: When we switch the language to "en"
 * Example #5: * I switch the language to "fr"
 *
 * Fails with: The page offers no switch to "de"; it offers: fr
 * Hint: A page offers the languages it is translated to.
 */
When(/^(?:I|we) switch the language to "([^"]+)"$/, async function (lang) {
  const page = this.page;
  const offered = (await translations(page)).filter((t) => t.link);
  if (!offered.some((t) => t.lang === lang)) throw h.failure(page, `The page offers no switch to "${lang}"; it offers: ${[...new Set(offered.map((t) => t.lang))].join(', ') || 'nothing'}`, { hint: 'A page offers the languages it is translated to.' });
  const link = page.locator('header a, nav a').filter({ hasText: new RegExp(`^\\s*${h.escape(lang)}\\s*$`) }).first();
  await Promise.all([page.waitForLoadState('load'), link.click()]);
});

/**
 * The page shown is offered in another language (its switcher links to its translation), or it is not.
 *
 * Example #1: Then the page should be offered in "fr"
 * Example #2: Then the page should not be offered in "fr"
 * Example #3: And the page should be offered in "en"
 * Example #4: Then the page should not be offered in "de"
 * Example #5: * the page should be offered in "fr"
 *
 * Fails with: The page is not offered in "fr"; it is offered in: nothing
 * Hint: A page is offered in the languages it has a translation in (a file of the same name with the language's code).
 */
Then(/^the page should( not)? be offered in "([^"]+)"$/, async function (not, lang) {
  const page = this.page;
  const offered = [...new Set((await translations(page)).filter((t) => t.link).map((t) => t.lang))];
  if (offered.includes(lang) === Boolean(not)) throw h.failure(page, `The page is ${not ? '' : 'not '}offered in "${lang}"; it is offered in: ${offered.join(', ') || 'nothing'}`, { hint: 'A page is offered in the languages it has a translation in (a file of the same name with the language\'s code).' });
});

/**
 * An old address of the site (an alias) leads the browser to the page's address now.
 *
 * Example #1: Then the old address "/old/second-post/" should lead to "/posts/second-post/"
 * Example #2: Then the old address "/old/second-post/" should lead to "/posts/second-post/"
 * Example #3: And the old address "/old/second-post/" should lead to "/posts/second-post/"
 * Example #4: Then the old address "/old/second-post/" should lead to "/posts/second-post/"
 * Example #5: * the old address "/old/second-post/" should lead to "/posts/second-post/"
 *
 * Fails with: The old address "/old/second-post/" leads to "/old/second-post/", not "/posts/second-post/".
 * Hint: An old address is an alias in the page's front matter; the site must be built for the address it is served at.
 */
Then(/^the old address "([^"]+)" should lead to "([^"]+)"$/, async function (from, to) {
  const page = this.page;
  await h.open(this, from);
  const target = h.url(this, to);
  await page.waitForURL((u) => u.toString() === target, { timeout: h.WAIT.element }).catch(() => {});
  if (page.url() !== target) throw h.failure(page, `The old address "${from}" leads to "${h.pathOf(this, page.url())}", not "${to}".`, { hint: 'An old address is an alias in the page\'s front matter; the site must be built for the address it is served at.' });
});

/**
 * A page of the site is published (it answers with its page), or it is not (a draft, a page dated in the future, a
 * page that was removed: the server answers 404).
 *
 * Example #1: Then the page "/posts/first-post/" should be published
 * Example #2: Then the page "/posts/draft-post/" should not be published
 * Example #3: And the page "/posts/future-post/" should not be published
 * Example #4: Then the page "/about/" should be published
 * Example #5: * the page "/fr/about/" should be published
 *
 * Fails with: The page "/posts/draft-post/" is published (it answers 200), as it should not be.
 * Hint: A draft (draft: true) and a page dated in the future are left out of a production build.
 */
Then(/^the page "([^"]+)" should( not)? be published$/, async function (path, not) {
  const { status, type } = await h.fetchFile(this, path);
  const published = status === 200 && /html/.test(type);
  if (published === Boolean(not)) throw h.failure(this.page, not ? `The page "${path}" is published (it answers ${status}), as it should not be.` : `The page "${path}" is not published: it answers ${status}.`, { hint: 'A draft (draft: true) and a page dated in the future are left out of a production build.' });
});

/**
 * The page shown has a figure with this caption, and its image loaded.
 *
 * Example #1: Then the page should show the figure "The sample figure"
 * Example #2: Then the page should show the figure "The sample figure"
 * Example #3: And the page should show the figure "The sample figure"
 * Example #4: Then the page should show the figure "The sample figure"
 * Example #5: * the page should show the figure "The sample figure"
 *
 * Fails with: The page shows no figure "A chart"; its figures: The sample figure
 * Hint: A figure comes from the figure shortcode, its caption from its caption.
 */
Then(/^the page should show the figure "([^"]+)"$/, async function (caption) {
  const page = this.page;
  const figures = await page.evaluate(() => [...document.querySelectorAll('figure')].map((f) => {
    const img = f.querySelector('img');
    return { caption: ((f.querySelector('figcaption') || {}).innerText || '').replace(/\s+/g, ' ').trim(), loaded: !!img && img.complete && img.naturalWidth > 0 };
  }));
  const fig = figures.find((f) => f.caption === caption);
  if (!fig) throw h.failure(page, `The page shows no figure "${caption}"; its figures: ${figures.map((f) => f.caption).join(', ') || 'none'}`, { hint: 'A figure comes from the figure shortcode, its caption from its caption.' });
  if (!fig.loaded) throw h.failure(page, `The figure "${caption}" shows no image: its image did not load.`, { hint: 'Check the src of the figure: a file in static/ is served from the site\'s root.' });
});

/**
 * The page shown has code highlighted in colour (the generator's highlighter wraps its words in styled spans).
 *
 * Example #1: Then the page should show highlighted code
 * Example #2: And the page should show highlighted code
 * Example #3: Then the page should show highlighted code
 * Example #4: And the page should show highlighted code
 * Example #5: * the page should show highlighted code
 *
 * Fails with: The page shows no highlighted code: its code has no colours.
 * Hint: Highlighted code comes from the highlight shortcode or a fenced block with a language.
 */
Then(/^the page should show highlighted code$/, async function () {
  const page = this.page;
  const coloured = await page.evaluate(() => [...document.querySelectorAll('pre code span, pre span')]
    .some((s) => { const c = getComputedStyle(s).color; return c && c !== getComputedStyle(s.closest('pre')).color; }));
  if (!coloured) throw h.failure(page, 'The page shows no highlighted code: its code has no colours.', { hint: 'Highlighted code comes from the highlight shortcode or a fenced block with a language.' });
});

/**
 * A missing page of the site answers 404 with the site's own not-found page: its header and menu, and its message.
 *
 * Example #1: Then the missing page "/no-such-page/" should show the site's not-found page
 * Example #2: Then the missing page "/posts/draft-post/" should show the site's not-found page
 * Example #3: And the missing page "/fr/no-such-page/" should show the site's not-found page
 * Example #4: Then the missing page "/old/" should show the site's not-found page
 * Example #5: * the missing page "/no-such-page/" should show the site's not-found page
 *
 * Fails with: The missing page "/no-such-page/" answers 200, not 404.
 * Hint: The server must answer a missing page with the site's 404.html and the status 404.
 */
Then(/^the missing page "([^"]+)" should show the site's not-found page$/, async function (path) {
  const page = this.page;
  const status = await h.open(this, path);
  if (status !== 404) throw h.failure(page, `The missing page "${path}" answers ${status}, not 404.`, { hint: 'The server must answer a missing page with the site\'s 404.html and the status 404.' });
  const items = await menu(page);
  const heading = await h.text(page.locator('h1').first());
  if (!items.length || !heading) throw h.failure(page, `The missing page "${path}" answers 404, but not with the site's page (${items.length ? 'no heading' : 'no menu'}).`, { hint: 'The site\'s not-found page is its layouts\' 404.html, with the site\'s header.' });
});

/**
 * Assert the build has (or has not) a 404 page: `404.html` is served as HTML.
 *
 * Example #1: Then the 404 page should be available
 * Example #2: Then 404 page should be available
 * Example #3: And the 404 page should be available
 * Example #4: Then the 404 page should not be available
 * Example #5: * the 404 page should be available
 *
 * Fails with: Expected the 404 page to be built, but /404.html answers 404 (text/html).
 * Hint: The theme's layouts write 404.html; most servers answer unknown addresses with it.
 */
Then(/^(?:the )?404 page should( not)* be available$/, async function (notCase) {
  const file = await h.fetchFile(this, '/404.html');
  const built = file.status === 200 && /html/.test(file.type);
  if (built === Boolean(notCase)) {
    throw h.friendly({
      message: notCase ? 'Expected no 404 page, but /404.html is served.' : `Expected the 404 page to be built, but /404.html answers ${file.status} (${file.type || 'no content type'}).`,
      hint: 'The theme\'s layouts write 404.html; most servers answer unknown addresses with it.',
    });
  }
});

/** The addresses a sitemap lists, following a sitemap index (a site in several languages has one sitemap each). */
async function sitemapPaths(world) {
  const seen = new Set();
  const paths = [];
  const read = async (path, depth) => {
    if (seen.has(path) || depth > 2) return;
    seen.add(path);
    const { status, body } = await h.fetchFile(world, path);
    if (status !== 200) throw h.friendly({ message: `The sitemap ${path} answers ${status}.`, hint: 'The generator writes sitemap.xml unless the sitemap is turned off (disableKinds).' });
    for (const m of body.matchAll(/<sitemap>\s*<loc>([^<]+)<\/loc>/g)) await read(new URL(m[1]).pathname, depth + 1);
    for (const m of body.matchAll(/<url>\s*<loc>([^<]+)<\/loc>/g)) { try { paths.push(new URL(m[1]).pathname); } catch (e) { paths.push(m[1]); } }
  };
  await read('/sitemap.xml', 0);
  return paths;
}

/**
 * Assert the sitemap lists (or does not list) a path of the site. The step reads `sitemap.xml` and, for a sitemap
 * index, the sitemaps it points at, and compares the path of every address.
 *
 * Example #1: Then the sitemap should list "/posts/first-post/"
 * Example #2: Then the sitemap should not list "/posts/draft-post/"
 * Example #3: And sitemap should list "/fr/about/"
 * Example #4: Then the sitemap should not list "/posts/future-post/"
 * Example #5: * the sitemap should list "/about/"
 *
 * Fails with: Expected the sitemap not to list "/posts/first-post/", but it does.
 * Hint: The path is compared as written, so include the trailing slash; drafts and future pages are not listed.
 */
Then(/^(?:the )?sitemap should( not)* list "([^"]*)?"$/, async function (notCase, wanted) {
  const paths = await sitemapPaths(this);
  const listed = paths.includes(wanted);
  if (listed === Boolean(notCase)) {
    throw h.friendly({
      message: notCase ? `Expected the sitemap not to list "${wanted}", but it does.` : `Expected the sitemap to list "${wanted}", but it lists ${paths.length} path(s): ${paths.slice(0, 8).join(', ')}${paths.length > 8 ? ', ...' : ''}.`,
      hint: 'The path is compared as written, so include the trailing slash; drafts and future pages are not listed.',
    });
  }
});

/** An RSS feed: whether it is RSS 2.0, its channel title and its item titles. */
async function readFeed(world, path) {
  const { status, body } = await h.fetchFile(world, path || '/index.xml');
  const valid = status === 200 && /<rss[^>]+version="2\.0"/.test(body) && /<channel>/.test(body);
  const titles = [...body.matchAll(/<item>[\s\S]*?<title>([\s\S]*?)<\/title>/g)].map((m) => m[1].replace(/<!\[CDATA\[|\]\]>/g, '').trim());
  return { status, valid, titles };
}

/**
 * The site's RSS feed (`/index.xml`, or the feed at the path given) is an RSS 2.0 feed with a channel.
 *
 * Example #1: Then the RSS feed should be valid
 * Example #2: Then the RSS feed at "/posts/index.xml" should be valid
 * Example #3: And RSS feed should be valid
 * Example #4: Then the RSS feed at "/fr/index.xml" should be valid
 * Example #5: * the RSS feed at "/tags/testing/index.xml" should be valid
 *
 * Fails with: The RSS feed /feed.xml is not an RSS 2.0 feed (it answers 404).
 * Hint: The generator writes a feed for the home page, each section and each tag (index.xml).
 */
Then(/^(?:the )?RSS feed(?: at "([^"]*)")? should be valid$/, async function (path) {
  const feed = await readFeed(this, path);
  if (!feed.valid) throw h.friendly({ message: `The RSS feed ${path || '/index.xml'} is not an RSS 2.0 feed (it answers ${feed.status}).`, hint: 'The generator writes a feed for the home page, each section and each tag (index.xml).' });
});

/**
 * The site's RSS feed (`/index.xml`, or the feed at the path given) lists an item of this title, or does not.
 *
 * Example #1: Then the RSS feed should list "First post"
 * Example #2: Then the RSS feed should not list "Draft post"
 * Example #3: And the RSS feed at "/tags/release/index.xml" should list "Third post"
 * Example #4: Then the RSS feed at "/fr/index.xml" should list "Premier article"
 * Example #5: * the RSS feed should not list "Future post"
 *
 * Fails with: Expected the RSS feed /index.xml to list "Draft post", but its items are: Shortcodes, Fifth post, ...
 * Hint: A draft and a page dated in the future are not in the feed.
 */
Then(/^(?:the )?RSS feed(?: at "([^"]*)")? should( not)* list "([^"]*)?"$/, async function (path, notCase, title) {
  const feed = await readFeed(this, path);
  if (!feed.valid) throw h.friendly({ message: `The RSS feed ${path || '/index.xml'} could not be read (it answers ${feed.status}).`, hint: 'The generator writes a feed for the home page, each section and each tag (index.xml).' });
  if (feed.titles.includes(title) === Boolean(notCase)) {
    throw h.friendly({
      message: notCase ? `Expected the RSS feed ${path || '/index.xml'} not to list "${title}", but it does.` : `Expected the RSS feed ${path || '/index.xml'} to list "${title}", but its items are: ${feed.titles.slice(0, 6).join(', ')}${feed.titles.length > 6 ? ', ...' : ''}`,
      hint: 'A draft and a page dated in the future are not in the feed.',
    });
  }
});

/**
 * The site's robots file (`/robots.txt`) lets crawlers in (or keeps them out), and points them to the sitemap.
 *
 * Example #1: Then the robots file should allow crawling
 * Example #2: Then the robots file should not allow crawling
 * Example #3: And the robots file should point to the sitemap
 * Example #4: Then the robots file should point to the sitemap
 * Example #5: * the robots file should allow crawling
 *
 * Fails with: The robots file does not point to the sitemap: it has no Sitemap line for /sitemap.xml.
 * Hint: The generator writes robots.txt when enableRobotsTXT is on; the theme's robots.txt layout says what is in it.
 */
Then(/^the robots file should( not)? (allow crawling|point to the sitemap)$/, async function (not, what) {
  const { status, body } = await h.fetchFile(this, '/robots.txt');
  if (status !== 200) throw h.friendly({ message: `The robots file answers ${status}.`, hint: 'The generator writes robots.txt when enableRobotsTXT is on.' });
  const lines = body.split('\n').map((l) => l.trim());
  let ok;
  let why;
  if (what === 'allow crawling') {
    const blocked = lines.some((l) => /^Disallow:\s*\/\s*$/i.test(l));
    ok = !blocked;
    why = blocked ? 'it has "Disallow: /"' : 'it keeps no crawler out';
  } else {
    ok = lines.some((l) => { const m = l.match(/^Sitemap:\s*(\S+)/i); try { return m && new URL(m[1]).pathname === '/sitemap.xml'; } catch (e) { return false; } });
    why = ok ? 'it has a Sitemap line for /sitemap.xml' : 'it has no Sitemap line for /sitemap.xml';
  }
  if (ok === Boolean(not)) throw h.friendly({ message: `The robots file does ${not ? '' : 'not '}${what.replace(/^allow/, 'allow').replace(/^point/, 'point')}: ${why}.`, hint: 'The generator writes robots.txt when enableRobotsTXT is on; the theme\'s robots.txt layout says what is in it.' });
});
