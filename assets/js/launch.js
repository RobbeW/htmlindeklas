(function startWhenReady() {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startWhenReady, { once:true });
    return;
  }
  const root = document.documentElement;
  if (!root.classList.contains("aik-launch-pending")) return;
  document.dispatchEvent(new Event("htmlk-launch-ready"));
  const seenKey = "htmlk-launch-seen";
  if (document.visibilityState !== "visible" || typeof HTMLDialogElement === "undefined") return;
  try { if (sessionStorage.getItem(seenKey)) return; } catch {}

  const translate = window.HTMLKI18n?.t;
  const english = root.lang === "en";
  const title = translate ? translate("product") : english ? "HTML in the Classroom" : "HTML in de Klas";
  const previous = document.activeElement;
  const panel = document.createElement("dialog");
  panel.className = "aik-launch";
  panel.setAttribute("autofocus", "");
  panel.setAttribute("aria-labelledby", "htmlk-launch-title");
  panel.setAttribute("aria-description", english || title === "HTML in the Classroom"
    ? "Press any key to continue."
    : "Druk op een toets om verder te gaan.");
  panel.innerHTML = '<div class="aik-launch__content">'
    + '<div class="aik-launch__mark" aria-hidden="true">'
    + '<span class="aik-launch__piece aik-launch__angle aik-launch__angle--open"></span>'
    + '<span class="aik-launch__piece aik-launch__angle aik-launch__angle--close"></span>'
    + '<span class="aik-launch__piece aik-launch__frame"></span>'
    + '<span class="aik-launch__piece aik-launch__heading"></span>'
    + '<span class="aik-launch__piece aik-launch__accent"></span></div>'
    + '<p class="aik-launch__title" id="htmlk-launch-title"></p></div>';
  panel.querySelector(".aik-launch__title").textContent = title;
  document.body.append(panel);
  panel.showModal();
  root.classList.add("aik-launch-open");
  try { sessionStorage.setItem(seenKey, "1"); } catch {}
  let exit;
  const hold = setTimeout(() => {
    panel.classList.add("is-leaving");
    exit = setTimeout(close, 240);
  }, 1100);

  function close(event) {
    event?.preventDefault();
    event?.stopPropagation();
    clearTimeout(hold);
    clearTimeout(exit);
    document.removeEventListener("visibilitychange", onVisibility);
    panel.close();
    panel.remove();
    root.classList.remove("aik-launch-open");
    if (previous !== document.body && previous?.isConnected) previous.focus({ preventScroll:true });
  }

  function onVisibility() {
    if (document.hidden) close();
  }

  panel.addEventListener("keydown", close);
  panel.addEventListener("pointerdown", close);
  panel.addEventListener("cancel", close);
  panel.addEventListener("dragover", event => event.preventDefault());
  panel.addEventListener("drop", close);
  document.addEventListener("visibilitychange", onVisibility);
})();
