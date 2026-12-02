// Outbound product and account links should open the official destination.
function officialUrl(link) {
  const href = link?.getAttribute("href");
  if (!href || !/^\/(?!\/)/.test(href) || href === "/" || href === "/#") return null;
  return new URL(href, "https://cash.app/");
}

function enableOfficialNavigation(event) {
  const link = event.target.closest?.("a[href]");
  const signup = link?.matches('[data-identifier="signup"][href="/login?su"]');
  const login = signup && document.querySelector('a[href*="://"][href$="/account"]');
  const destination = login ? new URL("/account?mode=register", login.href) : officialUrl(link);
  if (!destination) return;

  event.stopImmediatePropagation();
  if (event.type === "auxclick" || event.metaKey || event.ctrlKey || event.shiftKey || link.target === "_blank") {
    event.preventDefault();
    window.open(destination, "_blank", "noopener,noreferrer");
  } else {
    event.preventDefault();
    window.location.assign(destination);
  }
}

document.addEventListener("click", enableOfficialNavigation, true);
document.addEventListener("auxclick", enableOfficialNavigation, true);
