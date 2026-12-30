import { useEffect } from "react";

export const SITE_ORIGIN = "https://zapdocs.app";
const SITE_IMAGE = SITE_ORIGIN + "/favicon.png?v=2";

export function canonicalUrl(path = "/") {
  const url = new URL(path, SITE_ORIGIN);

  if (url.origin !== SITE_ORIGIN) {
    throw new Error("Expected a ZapDocs page URL");
  }

  const pathname = url.pathname.replace(/\/+$/, "") || "/";
  return SITE_ORIGIN + pathname;
}

export function brandTitle(title) {
  const value = String(title || "ZapDocs").trim();

  return /\bZapDocs\s*$/i.test(value)
    ? value
    : value + " | ZapDocs";
}

export function pageDescription(value) {
  if (typeof value !== "string") return "";

  const clean = value.replace(/\s+/g, " ").trim();

  if (clean.length <= 165) return clean;

  const shortened = clean.slice(0, 162);
  const lastSpace = shortened.lastIndexOf(" ");

  return (
    (lastSpace > 100
      ? shortened.slice(0, lastSpace)
      : shortened
    ).trimEnd() + "…"
  );
}

// Update existing SEO tags and restore them on route changes.
export function applySiteSeo({
  title,
  description,
  canonical,
  type = "website",
  robots = "index, follow",
  image = SITE_IMAGE,
  imageAlt = "ZapDocs logo",
  schemaJson = "",
}) {
  const head = document.head;
  const restores = [];

  function setTag(
    tagName,
    selector,
    attributes,
    textContent
  ) {
    let node = head.querySelector(selector);

    if (!node) {
      node = document.createElement(tagName);

      for (const [key, value] of Object.entries(attributes)) {
        node.setAttribute(key, value);
      }

      if (textContent !== undefined) {
        node.textContent = textContent;
      }

      head.appendChild(node);

      const target = node;

      restores.push(() => {
        if (
          Object.entries(attributes).every(
            ([key, value]) =>
              target.getAttribute(key) === value
          ) &&
          (textContent === undefined ||
            target.textContent === textContent)
        ) {
          target.remove();
        }
      });

      return;
    }

    const target = node;

    const previous = Object.fromEntries(
      Object.keys(attributes).map((key) => [
        key,
        target.getAttribute(key),
      ])
    );

    const previousText = target.textContent;

    for (const [key, value] of Object.entries(attributes)) {
      target.setAttribute(key, value);
    }

    if (textContent !== undefined) {
      target.textContent = textContent;
    }

    restores.push(() => {
      for (const [key, value] of Object.entries(attributes)) {
        if (target.getAttribute(key) !== value) continue;

        if (previous[key] === null) {
          target.removeAttribute(key);
        } else {
          target.setAttribute(key, previous[key]);
        }
      }

      if (
        textContent !== undefined &&
        target.textContent === textContent
      ) {
        target.textContent = previousText;
      }
    });
  }

  function meta(attribute, key, content) {
    setTag(
      "meta",
      `meta[${attribute}="${key}"]`,
      {
        [attribute]: key,
        content,
      }
    );
  }

  // Page title
  const previousTitle = document.title;
  document.title = title;

  restores.push(() => {
    if (document.title === title) {
      document.title = previousTitle;
    }
  });

  // Primary SEO
  meta("name", "description", description);
  meta("name", "robots", robots);

  // Open Graph
  meta("property", "og:type", type);
  meta("property", "og:site_name", "ZapDocs");
  meta("property", "og:locale", "en_US");
  meta("property", "og:title", title);
  meta("property", "og:description", description);
  meta("property", "og:image", image);
  meta("property", "og:image:alt", imageAlt);

  // Twitter / X
  meta("name", "twitter:card", "summary");
  meta("name", "twitter:title", title);
  meta("name", "twitter:description", description);
  meta("name", "twitter:image", image);
  meta("name", "twitter:image:alt", imageAlt);

  // Canonical URLs
  if (canonical) {
    setTag(
      "link",
      'link[rel="canonical"]',
      {
        rel: "canonical",
        href: canonical,
      }
    );

    meta("property", "og:url", canonical);
  } else {
    // Prevent private and not-found routes from
    // inheriting the homepage canonical.
    for (const node of head.querySelectorAll(
      'link[rel="canonical"], meta[property="og:url"]'
    )) {
      const next = node.nextSibling;

      node.remove();

      restores.push(() => {
        if (
          !head.querySelector(
            node.tagName === "LINK"
              ? 'link[rel="canonical"]'
              : 'meta[property="og:url"]'
          )
        ) {
          head.insertBefore(
            node,
            next?.parentNode === head ? next : null
          );
        }
      });
    }
  }

  // Page-specific structured data
  if (schemaJson) {
    setTag(
      "script",
      "#zapdocs-site-page-schema",
      {
        id: "zapdocs-site-page-schema",
        type: "application/ld+json",
      },
      schemaJson
    );
  }

  return () => {
    for (const restore of restores.reverse()) {
      restore();
    }
  };
}

export function useSiteSeo(options) {
  const {
    enabled = true,
    title = "ZapDocs",
    description = "",
    canonical = null,
    type = "website",
    robots = "index, follow",
    image = SITE_IMAGE,
    imageAlt = "ZapDocs logo",
    schemaJson = "",
  } = options;

  useEffect(() => {
    if (!enabled) return undefined;

    return applySiteSeo({
      title,
      description,
      canonical,
      type,
      robots,
      image,
      imageAlt,
      schemaJson,
    });
  }, [
    enabled,
    title,
    description,
    canonical,
    type,
    robots,
    image,
    imageAlt,
    schemaJson,
  ]);
}