(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const ease = getComputedStyle(document.documentElement).getPropertyValue("--ease-standard").trim() || "ease-out";
  const reveals = new WeakMap();

  // Reads a time token from brand.css, in milliseconds.
  function time(token) {
    return parseFloat(getComputedStyle(document.documentElement).getPropertyValue(token)) || 0;
  }

  // Frequent changes only fade. A repeat continues from the opacity the running fade has reached.
  function reveal(element) {
    if (!element.animate) return;
    const running = reveals.get(element);
    const from = running ? getComputedStyle(element).opacity : .65;
    running?.cancel();
    const animation = element.animate([{ opacity:from }, { opacity:1 }], { duration:time("--motion-fast"), easing:ease });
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
      // A new choice takes over from where the marker is now, also halfway through a slide.
      const { transform, opacity } = getComputedStyle(marker);
      const from = reduced.matches ? { opacity:movement ? opacity : .35 } : { transform:movement ? transform : previous };
      movement?.cancel();
      movement = null;
      position = next;
      marker.style.transform = next;
      if (!animate || !previous || !marker.animate) return;
      const to = reduced.matches ? { opacity:1 } : { transform:next };
      const animation = marker.animate([from, to], { duration:time("--motion-medium"), easing:ease });
      movement = animation;
      animation.addEventListener("finish", () => {
        if (movement === animation) movement = null;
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
        place(true);
      }
    };
  }

  window.HTMLKMotion = { indicator, reveal, time };
})();
