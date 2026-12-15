// A display can resume for 90 days after its last session renewal.
const TV_SESSION_TTL_SECONDS = 90 * 24 * 60 * 60;
const PITCHDAY_LIMITED_EMAIL = "pitchday@superpompeia.com";
const TV_PAGE_AUTH_HEADER = "x-senhahub-tv-page-auth";

function canUsePersistentTvSession(user) {
  return user.role === "tv" || (
    user.role === "tablet" && String(user.email || "").trim().toLowerCase() === PITCHDAY_LIMITED_EMAIL
  );
}

function isTvPanelPath(pathname) {
  return pathname === "/tv/acougue" || pathname === "/tv/pitchday";
}

function tvLoginPath(pathname, url) {
  const fromTv = url.searchParams.get("display") === "tv" || url.searchParams.get("webos") === "1";
  return isTvPanelPath(pathname) && fromTv ? pathname + url.search : pathname;
}

function tvPageAuthMessage(pathname, sessionToken) {
  return `tv-page\n${pathname}\n${sessionToken}`;
}

module.exports = {
  PITCHDAY_LIMITED_EMAIL, TV_PAGE_AUTH_HEADER, TV_SESSION_TTL_SECONDS,
  canUsePersistentTvSession, isTvPanelPath, tvLoginPath, tvPageAuthMessage
};
