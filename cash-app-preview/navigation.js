// Let Mandate app routes load outside the reference renderer’s router.
function destinationFor(link) {
  const href = link?.getAttribute("href");
  if (!href || !/^\/(?!\/)/.test(href) || href === "/" || href === "/#") return null;
  const login = document.querySelector('a[href$="/account"]');
  const signup = link.matches('[data-identifier="signup"][href="/login?su"]');
  if (login && signup && new URL(login.href).pathname === "/account") return new URL("/account?mode=register", login.href);
  if (login && /^\/(account|create|creator|explore|portfolio|i\/[^?/#]+)([?#]|$)/.test(href)) {
    return new URL(href, window.location.origin);
  }
  return new URL(href, "https://cash.app/");
}

function navigate(event) {
  const link = event.target.closest?.("a[href]");
  const destination = destinationFor(link);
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

document.addEventListener("click", navigate, true);
document.addEventListener("auxclick", navigate, true);
