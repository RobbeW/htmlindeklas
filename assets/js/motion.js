(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const ease = getComputedStyle(document.documentElement).getPropertyValue("--ease-standard").trim() || "ease-out";
  const reveals = new WeakMap();

  function reveal(element, { fadeOnly = false, duration = 260 } = {}) {
    if (!element.animate) return;
    reveals.get(element)?.cancel();
    const fade = fadeOnly || reduced.matches;
    const frames = fade
      ? [{ opacity:.65 }, { opacity:1 }]
      : [{ transform:"translateY(8px)", opacity:.75 }, { transform:"none", opacity:1 }];
    const animation = element.animate(frames, { duration, easing:ease });
    reveals.set(element, animation);
    animation.addEventListener("finish", () => {
      if (reveals.get(element) === animation) reveals.delete(element);
    }, { once:true });
  }

  function indicator(track, { side, bottom }) {
    const marker = document.createElement("span");
    marker.className = "aik-indicator";
    marker.hidden = true;
    marker.setAttribute("aria-hidden", "true");
    track.append(marker);
    let active;
    let position;
    let movement;

    function place(animate) {
      if (!active?.offsetWidth || !track.clientWidth) {
        marker.hidden = true;
        position = null;
        return;
      }
      const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = active;
      const next = "translate(" + (offsetLeft + side) + "px, " + (offsetTop + offsetHeight - bottom) + "px)"
        + " scaleX(" + (Math.max(4, offsetWidth - side * 2) / 32) + ")";
      marker.hidden = false;
      if (position === next) return;
      const previous = position;
      position = next;
      marker.style.transform = next;
      if (!animate || !previous || !marker.animate) return;
      const frames = reduced.matches ? [{ opacity:.35 }, { opacity:1 }] : [{ transform:previous }, { transform:next }];
      const animation = marker.animate(frames, { duration:260, easing:ease });
      movement = animation;
      animation.addEventListener("finish", () => {
        if (movement !== animation) return;
        movement = null;
        place(true);
      }, { once:true });
    }

    function remeasure() {
      movement?.cancel();
      movement = null;
      place(false);
    }

    if (typeof ResizeObserver === "function") {
      new ResizeObserver(remeasure).observe(track);
    } else {
      window.addEventListener("resize", remeasure);
    }
    reduced.addEventListener("change", remeasure);

    return {
      select(button) {
        if (button === active) return;
        active = button;
        if (!movement) place(true);
      }
    };
  }

  window.HTMLKMotion = { indicator, reveal };
})();
