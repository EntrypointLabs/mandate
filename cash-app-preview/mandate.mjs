import { adaptRemainingSections } from "./landing-sections.mjs";

const title = "Mandate | Stock indexes on Base";
const description = "Build a basket of stocks, set the weights, and share it as one index. Explore and trade sample indexes with demo buying power.";
const app = new URL(process.env.MANDATE_PREVIEW_APP_ORIGIN ?? "http://127.0.0.1:3416").origin;
const media = "/mandate-media";

const escapeHtml = (value) => value.replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;",
})[character]);

function updateRichText(model, text, html) {
  const element = JSON.parse(model.data.value);
  const oldText = element.props.children;
  model.data.value = JSON.stringify({ ...element, props: { ...element.props, children: text } });
  return html.replace(escapeHtml(oldText), escapeHtml(text));
}

function updateButton(button, link, label, html) {
  const previous = `href="${escapeHtml(button.href)}">${escapeHtml(button.title)}`;
  button.href = link;
  button.title = label;
  return html.replace(previous, `href="${escapeHtml(link)}">${escapeHtml(label)}`);
}

export function adaptMandate(page) {
  const dataTag = page.match(/(<script id="__NEXT_DATA__"[^>]*>)([\s\S]*?)(<\/script>)/);
  if (!dataTag) throw new Error("Could not find the homepage content model.");
  const route = JSON.parse(dataTag[2]);
  const props = route.props.pageProps;
  const [hero, basket] = props.sections.map(({ component }) => component.model);
  const mediaContent = basket.media.content;
  const heroPoster = hero.posterImage.src;
  const heroVideo = hero.media.model.sources[0];
  const basketVideo = mediaContent.sources[0];
  let html = page.slice(0, dataTag.index);

  html = updateRichText(hero.headline, "Stocks are taking a new shape.", html);
  html = updateRichText(hero.description, "Pick the stocks you believe in, set their weights, and share them as one index. Try it with demo buying power.", html);
  html = updateButton(hero.cta, `${app}/create`, "Build your index", html);
  hero.posterImage.src = `${media}/hero.webp`;
  heroVideo.src = `${media}/hero.webm`;
  heroVideo.type = "video/webm";
  hero.media.model.sources[1].src = `${media}/hero.mp4`;
  html = html.replaceAll(heroPoster, hero.posterImage.src);

  html = updateRichText(basket.header, "Start with the stocks you’d own.", html);
  html = updateRichText(basket.description, "In Robots at Work, Nvidia and Tesla each get 25%. Amazon and Alphabet each get 18%, Intel gets 9%, and 5% stays in cash.", html);
  html = updateButton(basket.cta, `${app}/i/robots-at-work`, "See the example index", html);
  html = html.replace(basketVideo.src, `${media}/basket.mp4`);
  basketVideo.src = `${media}/basket.mp4`;
  mediaContent.posterImages[0].imageModel.src = `${media}/basket.webp`;

  const headerBoundary = html.indexOf('data-testid="home-fall-release-hero"');
  let header = html.slice(0, headerBoundary)
    .replace('href="/login"', `href="${app}/account"`)
    .replaceAll("Cash App Logo", "Mandate");

  const destinations = [
    ["Explore indexes", "/explore", "index-basket.webp"],
    ["Build an index", "/create", "index-allocation.webp"],
    ["See an example index", "/i/robots-at-work", "index-allocation.webp"],
    ["View your portfolio", "/portfolio", "index-basket.webp"],
    ["Open Creator Studio", "/creator", "index-allocation.webp"],
    ["Create an account", "/account?mode=register", "index-basket.webp"],
  ];
  const navigation = props.pageHeaderModel.navigationModel;
  navigation.primaryNavItems = navigation.primaryNavItems.map((item, index) => {
    const [name, path, image] = destinations[index];
    const href = `${app}${path}`;
    const src = `${media}/${image}`;
    header = header.replace(`href="${escapeHtml(item.href)}"`, `href="${escapeHtml(href)}"`)
      .replace(escapeHtml(item.title), escapeHtml(name))
      .replaceAll(item.imageModel.src, src);
    return { ...item, title: name, href, imageModel: { ...item.imageModel, src } };
  });
  props.navigationModel = navigation;
  html = header + html.slice(headerBoundary);
  props.pageHeaderModel.loginButtonHref = `${app}/account`;
  props.pageHeaderModel.logoAltText = "Mandate";
  props.floatingCtaModel.title = "Explore stock indexes";
  props.floatingCtaModel.href = `${app}/explore`;
  props.floatingCtaModel.attachAtid = false;

  html = adaptRemainingSections(html, props, app, media);

  const oldHead = props.globalHeadModel;
  html = html.replaceAll(escapeHtml(oldHead.title), escapeHtml(title))
    .replaceAll(escapeHtml(oldHead.description), escapeHtml(description))
    .replace(/<link[^>]+rel="canonical"[^>]*>/, "")
    .replace(/<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/g, "")
    .replace("</head>", '<link rel="stylesheet" href="/mandate-media/mandate.css"></head>');
  props.globalHeadModel = {
    title,
    description,
    robots: "noindex, nofollow",
    openGraph: { title, description, siteName: "Mandate", type: "website" },
  };

  const json = JSON.stringify(route).replaceAll("<", "\\u003c");
  return html + dataTag[1] + json + dataTag[3] + page.slice(dataTag.index + dataTag[0].length);
}
