(() => {
  const embedOrigins = ["https://www.youtube.com", "https://www.youtube-nocookie.com"];
  const learningAssets = new URL("assets/learning/", location.href);
  const localImages = new Map();

  function resolveSource(value) {
    if (!value?.trim()) return null;
    try { return new URL(value, location.href); } catch { return null; }
  }

  function loadLearningImage(url) {
    if (!localImages.has(url.href)) {
      const load = fetch(url, { mode:"same-origin", credentials:"omit" }).then(async response => {
        const blob = await response.blob();
        if (!response.ok || !blob.type.startsWith("image/")) throw new Error("Learning image unavailable");
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(blob);
        });
      }).catch(error => {
        localImages.delete(url.href);
        throw error;
      });
      localImages.set(url.href, load);
    }
    return localImages.get(url.href);
  }

  async function prepare(source) {
    const doc = new DOMParser().parseFromString(source, "text/html");
    doc.querySelectorAll("script, base, object, embed, frame, meta[http-equiv]").forEach(el => el.remove());
    for (const el of doc.querySelectorAll("*")) {
      for (const attr of el.getAttributeNames()) {
        if (attr.startsWith("on")) el.removeAttribute(attr);
      }
    }

    const csp = doc.createElement("meta");
    csp.httpEquiv = "Content-Security-Policy";
    const origin = location.origin === "null" ? "" : location.origin;
    csp.content = [
      "default-src 'none'",
      "script-src 'none'",
      "object-src 'none'",
      "base-uri 'none'",
      "form-action 'none'",
      "style-src 'unsafe-inline'",
      "img-src https: data: " + origin,
      "media-src https: " + origin,
      "frame-src " + embedOrigins.join(" ")
    ].join("; ");
    doc.head.prepend(csp);

    const images = new Set();
    const learningImages = [];
    let blockedImage = false;
    for (const img of doc.images) {
      const url = resolveSource(img.getAttribute("src"));
      if (url && (["https:", "data:"].includes(url.protocol) || url.origin === origin)) {
        img.setAttribute("src", url.href);
        if (url.href.startsWith(learningAssets.href)) {
          learningImages.push(loadLearningImage(url).then(source => {
            // An opaque preview can render its own copy of the bundled image without sharing the app origin.
            img.setAttribute("src", source);
          }, () => {
            img.removeAttribute("src");
            blockedImage = true;
          }));
        } else {
          images.add(url.href);
        }
      } else if (img.getAttribute("src")?.trim()) {
        img.removeAttribute("src");
        blockedImage = true;
      }
    }
    let blockedFrame = false;
    let approvedFrame = false;
    for (const iframe of doc.querySelectorAll("iframe")) {
      const url = resolveSource(iframe.getAttribute("src"));
      iframe.removeAttribute("srcdoc");
      iframe.removeAttribute("allow");
      if (!url || !embedOrigins.includes(url.origin) || !url.pathname.startsWith("/embed/")) {
        iframe.remove();
        blockedFrame = true;
        continue;
      }
      iframe.setAttribute("sandbox", "allow-scripts");
      iframe.setAttribute("referrerpolicy", "no-referrer");
      approvedFrame = true;
    }

    await Promise.all(learningImages);
    return { html: "<!DOCTYPE html>\n" + doc.documentElement.outerHTML, images, blockedImage, blockedFrame, approvedFrame };
  }

  window.HTMLKPreview = { prepare };
})();
