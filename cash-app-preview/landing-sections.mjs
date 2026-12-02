import parser from "next/dist/compiled/node-html-parser/index.js";

const scenes = {
  "cash-app-card": {
    title: "One order. The whole basket.",
    copy: "See the holdings, prices and any creator fee before you place a demo order. Buy or sell the index as a single position.",
    action: "See an index trade",
    path: "/i/robots-at-work",
  },
  borrow: {
    title: "Build it your way.",
    copy: "Start with a theme or pick stocks yourself. Review the result and decide what to publish.",
    action: "Open the builder",
    path: "/create",
  },
  tags: {
    title: "Share an index with one link.",
    copy: "Publish your basket and send the link. Anyone can see what it holds and how it’s weighted before deciding whether to try a demo trade.",
    action: "Open a shared index",
    path: "/i/robots-at-work",
  },
  savings: {
    title: "Earn when someone buys your index.",
    copy: "Choose an optional purchase fee. At 0.5%, a $1,000 demo purchase credits the creator $5. Track purchases and credits in Creator Studio.",
    action: "Open Creator Studio",
    path: "/creator",
  },
  p2p: {
    title: "Follow the whole basket.",
    copy: "See an index’s simulated performance and inspect its holdings. Your portfolio keeps your positions and order history together.",
    action: "View your portfolio",
    path: "/portfolio",
  },
  security: {
    title: "Your rules decide what changes.",
    copy: "Say a stock grows to 29% with a 25% cap. Mandate proposes a trim. Automatic rebalances stay within the permissions you set.",
    action: "See an index’s rules",
    path: "/i/robots-at-work",
  },
  reviews: {
    title: "Find a basket you’d buy.",
    copy: "Explore sample indexes and community creations. Check what’s inside, compare the rules, and try an order with demo buying power.",
    action: "Explore indexes",
    path: "/explore",
  },
};

const builderCards = [
  ["Pick stocks yourself or start with a theme", "index-basket.webp"],
  ["Review which stocks are available", "index-trade.webp"],
  ["Set weights and a cash reserve", "index-allocation.webp"],
  ["Approve the rules before you publish", "index-rebalance.webp"],
];

const footerCards = [
  ["$10,000", "Demo buying power to try an order"],
  ["One order", "Buy or sell an entire index"],
  ["One link", "Share the holdings and rules"],
  ["Get started", "↗"],
];

const footerLinks = [
  ["Explore indexes", "/explore"],
  ["Build an index", "/create"],
  ["Sample index", "/i/robots-at-work"],
  ["Portfolio", "/portfolio"],
  ["Creator Studio", "/creator"],
  ["Create account", "/account?mode=register"],
  ["Sign in", "/account"],
];

const disclosures = [
  "Mandate is a demo for stock indexes on Base. Orders, account balances, and creator fees are simulated.",
  "Sample index performance is illustrative. Demo results do not represent returns from live trading.",
];

const escape = (text) => text.replace(/[&<>]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[character]);
const element = (type, children) => ({ type, props: { children } });

function renderText({ type, props }) {
  const children = Array.isArray(props.children) ? props.children.map(renderText).join("") : escape(props.children);
  return `<${type}>${children}</${type}>`;
}

function updateRichText(model, node, content) {
  model.data.value = JSON.stringify(content);
  node.set_content(renderText(content));
}

function updateButton(node, model, scene, app) {
  const link = node.querySelector('[data-testid="gallery-themed-button"]');
  model.title = scene.action;
  model.href = app + scene.path;
  link.setAttribute("href", model.href);
  link.set_content(escape(scene.action));
}

function replaceVideoSources(node, content, media) {
  // The renderer still measures a video frame for the scroll sequence.
  const video = `${media}/basket.mp4`;
  for (const source of content.sources) {
    source.src = video;
    source.type = "video/mp4";
  }
  for (const poster of content.posterImages ?? []) poster.imageModel.src = `${media}/index-allocation.webp`;
  for (const source of node.querySelectorAll("source")) {
    source.setAttribute("src", video);
    source.setAttribute("type", "video/mp4");
  }
}

function updateBuilder(node, model, scene, media) {
  updateRichText(model.text, node.querySelector(".u791_a_textContainer [data-identifier=rich-text]"),
    element("div", [element("h2", scene.title), element("p", scene.copy)]));

  const cards = node.querySelectorAll("._2RsP6q_rectangularImageWithCaptionCard");
  model.cards.forEach((card, index) => {
    const [caption, image] = builderCards[index];
    const cardNode = cards[index];
    updateRichText(card.caption, cardNode.querySelector("._2RsP6q_captionContainer [data-identifier=rich-text]"),
      element("p", caption));

    if (card.media.type === "video") {
      replaceVideoSources(cardNode, card.media.model, media);
      return;
    }

    const url = `${media}/${image}`;
    for (const imageModel of card.media.model) imageModel.imageModel.src = url;
    for (const image of cardNode.querySelectorAll("img")) image.setAttribute("src", url);
    for (const source of cardNode.querySelectorAll("source")) source.setAttribute("srcset", url);
  });
}

function updateThreeColumn(node, model, id, scene, media) {
  updateRichText(model.header, node.querySelector(".wasVha_headerContainer [data-identifier=rich-text]"),
    element("h2", scene.title));
  updateRichText(model.description, node.querySelector(".wasVha_descriptionContainer [data-identifier=rich-text]"),
    element("p", scene.copy));

  if (id === "cash-app-card") {
    const [oldCard] = model.media.content.model.cards;
    const card = { ...oldCard, src: `${media}/index-trade.webp`, alt: "" };
    model.media.content.model.cards = [card];
    const [first, ...rest] = node.querySelectorAll(".fXl5Dq_card");
    first.setAttribute("src", card.src);
    first.setAttribute("alt", "");
    for (const image of rest) image.remove();
  } else {
    replaceVideoSources(node, model.media.content, media);
  }
}

function contentful(model, text) {
  const paragraph = model.data.value.content[0];
  paragraph.content = [{ data: {}, marks: [], value: text, nodeType: "text" }];
}

function updateFooter(root, model, app) {
  const node = root.querySelector("footer");
  model.headline = "Make an index of your own.";
  node.querySelector("._8LjBsa_headline").set_content(escape(model.headline));

  const renderedCards = node.querySelectorAll(".j2duua_footerTextCard");
  model.cards.forEach((card, index) => {
    const [title, copy] = footerCards[index];
    contentful(card.title, title);
    contentful(card.description, copy);
    renderedCards[index].querySelector("h3").set_content(escape(title));
    renderedCards[index].querySelector("p").set_content(escape(copy));
  });
  const cta = model.cards.at(-1);
  cta.href = `${app}/account?mode=register`;
  cta.backgroundColor = "#d1373d";
  cta.textColor = "#ffffff";
  const footCta = node.querySelector(".j2duua_linkWrapper");
  footCta.setAttribute("href", cta.href);
  footCta.querySelector(".j2duua_footerTextCard")
    .setAttribute("style", "--text-color:#ffffff;background-color:#d1373d");

  const contacts = [
    [model.contactInfo, "Mandate"],
    [model.secondaryContactInfo, "Stock indexes on Base"],
  ];
  for (const [info, text] of contacts) contentful(info, text);
  node.querySelector("._8LjBsa_textSection > div:first-child p").set_content(contacts[0][1]);
  for (const contact of node.querySelectorAll("._8LjBsa_secondaryContactInfoOnMobileAndTablet p, ._8LjBsa_secondaryContactInfoOnDesktop p")) {
    contact.set_content(contacts[1][1]);
  }

  const links = node.querySelector("._8LjBsa_learnMoreSection");
  model.learnMoreLinks.links = footerLinks.map(([title, path]) => ({ title, href: app + path }));
  links.set_content(model.learnMoreLinks.links.map(({ title, href }) =>
    `<a class="tgZFLq_link" target="_blank" href="${href}" rel="noopener noreferrer">${escape(title)}</a>`).join(""));
  model.showCookiePreferencesLink = false;
  model.socialLinks.links = [];
  for (const social of node.querySelectorAll("._8LjBsa_socialLinksOnMobile, ._8LjBsa_socialLinksOnDesktop")) {
    social.set_content("");
  }

  model.disclaimers = model.disclaimers.slice(0, disclosures.length);
  node.querySelectorAll(".LpB5la_disclaimer").forEach((inline, index) => {
    if (index >= disclosures.length) return inline.remove();
    contentful(model.disclaimers[index].disclaimerText, disclosures[index]);
    inline.querySelector("small").set_content(escape(disclosures[index]));
  });
}

export function adaptRemainingSections(html, props, app, media) {
  const root = parser.parse(html);
  for (const { identifier, component } of props.sections) {
    const scene = scenes[identifier];
    if (!scene) continue;
    const node = root.querySelector(`[data-testid="homepage-scroll-section"][data-identifier="${identifier}"]`);
    const model = component.model;
    if (identifier === "borrow") updateBuilder(node, model, scene, media);
    else updateThreeColumn(node, model, identifier, scene, media);
    updateButton(node, model.cta, scene, app);
    delete model.disclaimers;
    for (const trigger of node.querySelectorAll('[data-testid="fall-release-disclaimer-modal-trigger"]')) trigger.remove();
  }
  updateFooter(root, props.footerModel, app);
  return root.toString();
}
