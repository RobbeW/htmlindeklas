(() => {
  const concepts = {
    document_structure:"structure",
    metadata_title:"structure",
    text_structure:"text",
    attributes_media:"images",
    lists:"lists",
    embed:"embeds",
    synthesis:"structure"
  };

  function topicFor(exercise, diagnostic) {
    if (!diagnostic) return concepts[exercise?.concepts?.[0]] || "structure";
    if (diagnostic.key === "tagPair") return "nesting";
    const selector = diagnostic.values?.selector || "";
    const hints = [
      [/\biframe\b/, "embeds"],
      [/\bimg\b/, "images"],
      [/\b(?:ol|ul|li)\b/, "lists"],
      [/\ba\b/, "links"],
      [/\b(?:p|h[1-6])\b/, "text"],
      [/\b(?:html|head|body|title)\b/, "structure"]
    ];
    return hints.find(([pattern]) => pattern.test(selector))?.[1] || topicFor(exercise);
  }

  function setup() {
    const dialog = document.getElementById("help-modal");
    const navigation = document.getElementById("reference-topics");
    const sections = document.getElementById("reference-sections");
    const general = document.getElementById("help-open");
    const cards = new Map();

    function select(id) {
      for (const [key, card] of cards) {
        card.section.hidden = key !== id;
        card.button.setAttribute("aria-pressed", String(key === id));
      }
      return cards.get(id)?.heading;
    }

    function paragraph(label, text) {
      const el = document.createElement("p");
      const heading = document.createElement("strong");
      heading.textContent = label;
      el.append(heading, " " + text);
      return el;
    }

    function example(label, html) {
      const box = document.createElement("div");
      const caption = document.createElement("strong");
      caption.textContent = label;
      const pre = document.createElement("pre");
      const code = document.createElement("code");
      code.textContent = html;
      pre.append(code);
      box.append(caption, pre);
      return box;
    }

    for (const topic of window.HTMLKReferenceTopics) {
      const section = document.createElement("section");
      section.id = "reference-" + topic.id;
      section.className = "help-card";
      section.hidden = true;
      const heading = document.createElement("h3");
      heading.tabIndex = -1;
      heading.textContent = topic.title;
      const examples = document.createElement("div");
      examples.className = "reference-examples";
      examples.append(example("Dit gaat mis", topic.wrong), example("Zo kan het", topic.right));
      section.append(heading, examples,
        paragraph("In de preview", topic.preview),
        paragraph("Controle vóór je indient", topic.check));
      const button = document.createElement("button");
      button.type = "button";
      button.className = "small-btn";
      button.textContent = topic.title;
      button.setAttribute("aria-controls", section.id);
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => select(topic.id)?.focus());
      cards.set(topic.id, { button, heading, section });
      navigation.append(button);
      sections.append(section);
    }

    async function open(trigger, topic) {
      if (dialog.open) return;
      const heading = select(cards.has(topic) ? topic : "structure");
      dialog.firstElementChild.scrollTop = 0;
      trigger.setAttribute("aria-expanded", "true");
      await window.HTMLKWorkspace.dialogChoice(dialog, {
        trigger, focus:topic ? heading : document.getElementById("help-close")
      });
      trigger.setAttribute("aria-expanded", "false");
    }

    general.addEventListener("click", () => open(general));
    document.addEventListener("click", event => {
      const trigger = event.target.closest("[data-reference-topic]");
      if (!trigger) return;
      event.preventDefault();
      open(trigger, trigger.dataset.referenceTopic);
    });
  }

  window.HTMLKFormularium = { setup, topicFor };
})();
