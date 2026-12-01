(() => {
  const rules = {
    "tag-pair": ["syntax", "tagPair"],
    "doctype-first": ["syntax", "doctype"],
    "id-unique": ["syntax", "duplicateId"],
    "tagname-lowercase": ["style", "lowerTags"],
    "attr-lowercase": ["style", "lowerAttrs"],
    "attr-value-double-quotes": ["style", "doubleQuotes"]
  };

  function fromLint(messages) {
    return messages.filter(message => message.type === "error").map(message => {
      const [category, key] = rules[message.rule?.id] ?? ["syntax", "unknownSyntax"];
      return { category, key, line: message.line, column: message.col };
    });
  }

  window.HTMLKDiagnostics = { fromLint };
})();
