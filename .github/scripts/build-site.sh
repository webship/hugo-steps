#!/usr/bin/env bash
# Build the test site of this pack and serve it, in containers: nothing is installed on the host.
#
#   1. The theme the generator's quick start uses (Ananke, MIT), fetched at the commit pinned below and checked.
#   2. The site of this pack (site/: its configuration and content) built by the generator's own image at the release
#      pinned below, for the address it is served at (its links, aliases, feed and sitemap name that address).
#   3. The built site (public/) served by nginx, which answers a missing page with the site's own 404 page.
#
#   SITE_DIR=<folder>   where the build goes (default: ../hugo-site beside the pack)
#   PORT=<port>         the port it is served at on 127.0.0.1 (default 1313)
#   build-site.sh stop  stops and removes the server
#
# The site answers at http://127.0.0.1:1313, the address cucumber.js opens by default.
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PACK="$(cd "${here}/../.." && pwd)"
SITE_DIR="${SITE_DIR:-${PACK}/../hugo-site}"
PORT="${PORT:-1313}"
NAME="${BUILD_NAME:-hugo-steps-site}"
IMAGE='ghcr.io/gohugoio/hugo:v0.171.2'
SERVER='nginx:1.29-alpine'
THEME_REPO='https://github.com/theNewDynamic/gohugo-theme-ananke.git'
THEME_TAG='v2.23.0'
THEME_COMMIT='2e4287f40e90494dea5724213f0fe1b90a206d7d'
URL="http://127.0.0.1:${PORT}"

if [ "${1:-}" = stop ] ; then
  docker rm -f "${NAME}" > /dev/null 2>&1 || true
  exit 0
fi

rm -rf "${SITE_DIR}" && mkdir -p "${SITE_DIR}"
SITE_DIR="$(cd "${SITE_DIR}" && pwd)"
cp -R "${PACK}/site/." "${SITE_DIR}/"

echo "Fetching the theme at ${THEME_TAG} (${THEME_COMMIT:0:12})."
git -c advice.detachedHead=false clone -q --depth 1 --branch "${THEME_TAG}" "${THEME_REPO}" "${SITE_DIR}/themes/ananke"
test "$(git -C "${SITE_DIR}/themes/ananke" rev-parse HEAD)" = "${THEME_COMMIT}"

echo "Building the site for ${URL}/ with $(docker run --rm "${IMAGE}" version | cut -d' ' -f1-2)."
docker run --rm --user "$(id -u):$(id -g)" -e HOME=/tmp -v "${SITE_DIR}:/work" -w /work "${IMAGE}" \
  --minify --baseURL "${URL}/" --cleanDestinationDir > /dev/null

cat > "${SITE_DIR}/nginx.conf" <<'CONF'
server {
  listen 80;
  root /usr/share/nginx/html;
  # The site's own 404 page, with the status a missing page has.
  error_page 404 /404.html;
  location / { try_files $uri $uri/ =404; }
}
CONF
docker rm -f "${NAME}" > /dev/null 2>&1 || true
docker run -d --name "${NAME}" --memory 128m -p "127.0.0.1:${PORT}:80" \
  -v "${SITE_DIR}/public:/usr/share/nginx/html:ro" -v "${SITE_DIR}/nginx.conf:/etc/nginx/conf.d/default.conf:ro" "${SERVER}" > /dev/null
for _ in $(seq 1 30) ; do curl -fs -o /dev/null "${URL}/" && break ; sleep 1 ; done
curl -fs -o /dev/null "${URL}/" || { echo "The site does not answer at ${URL}/." >&2 ; exit 1 ; }

echo "The site: ${URL}"
[ -n "${GITHUB_ENV:-}" ] && echo "LAUNCH_URL=${URL}" >> "${GITHUB_ENV}"
exit 0
