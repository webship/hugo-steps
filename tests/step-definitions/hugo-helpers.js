'use strict';

// Shared helpers for the step files of this pack. Not a step file: it registers no step definitions.
//
// A generated site is files: what a step reads is the page as the server sends it (its status, its markup), the
// feed, the sitemap and the robots file as text, and the page in the browser for what a person sees and clicks. There
// is nothing to wait on but the page's own load.

const webship = require('webship-js/tests/step-definitions/webship');

const WAIT = { element: 10000, request: 20000 };

/** webship-js's failure, readable: what was expected, what was found, a hint. */
function failure(page, message, options) {
  return webship.failure(page, message, options);
}

/** webship-js's friendly error, for a mistake in a feature or the configuration. */
function friendly(options) {
  return webship.friendly(options);
}

/** The site's address, the launch URL of cucumber.js, without a trailing slash. */
function base(world) {
  const url = (world.parameters && world.parameters.launchUrl) || '';
  if (!url) throw friendly({ message: 'No launch URL is set, so the site has no address.', hint: 'Set worldParameters.launchUrl in cucumber.js, or LAUNCH_URL in the environment.' });
  return String(url).replace(/\/+$/, '');
}

/** An address of the site from a path ("/posts/"), or the address itself when it is one already. */
function url(world, path) {
  if (/^https?:\/\//.test(path)) return path;
  return `${base(world)}/${String(path).replace(/^\/+/, '')}`;
}

/** A path as a person reads it: the address without the site's own part. */
function pathOf(world, address) {
  return String(address).replace(base(world), '') || '/';
}

/** Escape a text for a regular expression. */
function escape(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** A list of quoted names of a step: "A", "B" and "C" -> ['A', 'B', 'C']. */
function names(text) {
  return [...String(text).matchAll(/"([^"]*)"/g)].map((m) => m[1]);
}

/** An element's text, its whitespace folded. */
async function text(locator) {
  return (await locator.innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
}

/** A file of the site as the server sends it: { status, body, type }, fetched by the browser's own request context. */
async function fetchFile(world, path) {
  const response = await world.page.request.get(url(world, path), { maxRedirects: 0, failOnStatusCode: false });
  return { status: response.status(), body: await response.text(), type: response.headers()['content-type'] || '' };
}

/** Open a page of the site in the browser; returns its HTTP status. */
async function open(world, path) {
  const response = await world.page.goto(url(world, path), { waitUntil: 'load' });
  return response ? response.status() : 0;
}

module.exports = { WAIT, failure, friendly, base, url, pathOf, escape, names, text, fetchFile, open };
