(() => {
  const openDialogs = new WeakMap();

  function closeDialog(dialog, choice = "") {
    openDialogs.get(dialog)?.(choice);
  }

  function dialogChoice(dialog, { trigger = document.activeElement, focus = dialog.querySelector("button") } = {}) {
    if (dialog.open || openDialogs.has(dialog)) return Promise.resolve("");
    return new Promise(resolve => {
      function closeFromClick(event) {
        const choice = event.target.closest("[data-dialog-choice]");
        if (event.target === dialog || choice) finish(choice?.dataset.dialogChoice || "");
      }

      function cancel(event) {
        event.preventDefault();
        finish("");
      }

      function closed() {
        if (!dialog.open) finish(dialog.returnValue);
      }

      function finish(choice) {
        openDialogs.delete(dialog);
        dialog.removeEventListener("click", closeFromClick);
        dialog.removeEventListener("keydown", keepFocus);
        dialog.removeEventListener("cancel", cancel);
        dialog.removeEventListener("close", closed);
        if (dialog.open) dialog.close(choice);
        if (trigger?.isConnected && trigger.getClientRects().length) trigger.focus({ preventScroll:true });
        resolve(choice);
      }

      function keepFocus(event) {
        if (event.key !== "Tab") return;
        const controls = [...dialog.querySelectorAll("a[href], button, input, select, textarea, summary, [tabindex]")].filter(
          control => !control.matches(":disabled") && control.tabIndex >= 0 && control.getClientRects().length
        );
        const edge = event.shiftKey ? controls[0] : controls.at(-1);
        if (!controls.length) return;
        if (document.activeElement === edge || !controls.includes(document.activeElement)) {
          event.preventDefault();
          const target = event.shiftKey ? controls.at(-1) : controls[0];
          target.focus();
        }
      }

      dialog.returnValue = "";
      openDialogs.set(dialog, finish);
      dialog.addEventListener("click", closeFromClick);
      dialog.addEventListener("keydown", keepFocus);
      dialog.addEventListener("cancel", cancel);
      dialog.addEventListener("close", closed);
      dialog.showModal();
      focus?.focus({ preventScroll:true });
    });
  }

  function setupViews(editor) {
    const media = matchMedia("(max-width:900px)");
    const tablist = document.getElementById("workspace-views");
    const tabs = [...tablist.querySelectorAll("[role=tab]")];
    const indicator = window.HTMLKMotion.indicator(tablist, { side:9, bottom:5 });
    const panels = new Map(tabs.map(tab => [tab.dataset.view, document.getElementById(tab.getAttribute("aria-controls"))]));
    const editorPane = document.getElementById("editor-pane");
    const actions = document.getElementById("workspace-actions");
    const desktopActions = document.getElementById("desktop-actions");
    const narrowActions = document.getElementById("narrow-actions");
    const offsets = new Map();
    let view = "assignment";
    let narrow = false;
    let actionFocus;
    let editorScroll = { left:0, top:0 };

    actions.addEventListener("focusin", event => { actionFocus = event.target; });
    actions.addEventListener("focusout", () => {
      if (media.matches === narrow) actionFocus = null;
    });

    function render() {
      const focused = document.activeElement;
      const destination = narrow ? narrowActions : desktopActions;
      const movingActions = actions.parentElement !== destination;
      const restoreAction = movingActions && focused === document.body ? actionFocus : focused;
      if (movingActions) destination.append(actions);
      editorPane.hidden = narrow && view === "preview";
      for (const [name, panel] of panels) {
        panel.hidden = narrow && name !== view;
        if (narrow) {
          panel.setAttribute("role", "tabpanel");
          panel.setAttribute("aria-labelledby", tabs.find(tab => tab.dataset.view === name).id);
        } else {
          panel.removeAttribute("role");
          panel.removeAttribute("aria-labelledby");
        }
      }
      for (const tab of tabs) {
        const active = tab.dataset.view === view;
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
      }
      indicator.select(tabs.find(tab => tab.dataset.view === view));
      if (actions.contains(restoreAction) && document.activeElement !== restoreAction) restoreAction.focus({ preventScroll:true });
      if (narrow && [...panels.values()].some(panel => panel.hidden && panel.contains(focused))) {
        tabs.find(tab => tab.dataset.view === view).focus({ preventScroll:true });
      }
      if (!narrow || view === "code") {
        editor.refresh();
        editor.scrollTo(editorScroll.left, editorScroll.top);
      }
    }

    function show(name) {
      if (!narrow || name === view) return;
      const tabTop = window.scrollY + tablist.getBoundingClientRect().top;
      offsets.set(view, window.scrollY);
      if (view === "code") editorScroll = editor.getScrollInfo();
      view = name;
      render();
      window.HTMLKMotion.reveal(panels.get(view), { fadeOnly:true, duration:150 });
      window.scrollTo({ top:offsets.get(view) ?? Math.min(window.scrollY, tabTop), behavior:"instant" });
    }

    function resize() {
      narrow = media.matches;
      if (narrow) {
        const activePanel = [...panels].find(([, panel]) => panel.contains(document.activeElement));
        if (activePanel) view = activePanel[0];
        if (activePanel?.[0] === "code") editorScroll = editor.getScrollInfo();
      } else if (view === "code") {
        editorScroll = editor.getScrollInfo();
      }
      render();
    }

    for (const tab of tabs) {
      tab.addEventListener("click", () => show(tab.dataset.view));
      tab.addEventListener("keydown", event => {
        let index = tabs.indexOf(tab);
        if (event.key === "ArrowRight") index = (index + 1) % tabs.length;
        else if (event.key === "ArrowLeft") index = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") index = 0;
        else if (event.key === "End") index = tabs.length - 1;
        else return;
        event.preventDefault();
        show(tabs[index].dataset.view);
        tabs[index].focus({ preventScroll:true });
      });
    }
    media.addEventListener("change", resize);
    resize();
    return { show };
  }

  window.HTMLKWorkspace = { dialogChoice, closeDialog, setupViews };
})();
