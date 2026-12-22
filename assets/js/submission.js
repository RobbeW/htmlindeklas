(() => {
  const encoder = new TextEncoder();
  const maxSourceBytes = 512 * 1024;
  const memory = new Map();
  let connection;

  function openArchive() {
    if (!connection) {
      connection = new Promise((resolve, reject) => {
        const request = indexedDB.open("htmlk-submissions", 1);
        request.onupgradeneeded = () => request.result.createObjectStore("frozen", { keyPath:"manifest.submissionId" });
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        request.onblocked = () => reject(new Error("Submission storage is busy"));
      }).catch(error => {
        connection = null;
        throw error;
      });
    }
    return connection;
  }

  async function accessArchive(mode, action) {
    const database = await openArchive();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction("frozen", mode);
      const request = action(transaction.objectStore("frozen"));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
  }

  async function save(record) {
    memory.set(record.manifest.submissionId, record);
    try {
      await accessArchive("readwrite", store => store.put(record));
      return true;
    } catch {
      return false;
    }
  }

  async function list(exerciseId) {
    const records = new Map();
    try {
      for (const record of await accessArchive("readonly", store => store.getAll())) {
        records.set(record.manifest.submissionId, record);
      }
    } catch {
      // The current tab still has any submissions it froze during this session.
    }
    for (const [id, record] of memory) records.set(id, record);
    return [...records.values()].filter(record => record.manifest.exerciseId === exerciseId)
      .sort((a, b) => b.manifest.createdAt.localeCompare(a.manifest.createdAt));
  }

  async function clear(exerciseId) {
    document.getElementById("submission-class").value = "";
    document.getElementById("submission-learner").value = "";
    for (const [id, record] of memory) {
      if (!exerciseId || record.manifest.exerciseId === exerciseId) memory.delete(id);
    }
    try {
      await accessArchive("readwrite", store => {
        if (!exerciseId) return store.clear();
        const request = store.openCursor();
        request.onsuccess = () => {
          const cursor = request.result;
          if (!cursor) return;
          if (cursor.value.manifest.exerciseId === exerciseId) cursor.delete();
          cursor.continue();
        };
        return request;
      });
      return true;
    } catch {
      return false;
    }
  }

  function status(source, check) {
    if (!source.trim()) return "blank";
    if (!check) return "draft";
    return check.outcome === "pass" ? "checked_pass" : "checked_fail";
  }

  async function freeze(candidate, identity) {
    const bytes = encoder.encode(candidate.source);
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    const sha256 = Array.from(digest, value => value.toString(16).padStart(2, "0")).join("");
    const state = status(candidate.source, candidate.check);
    const manifest = {
      format:"htmlindeklas-submission",
      schemaVersion:1,
      submissionId:candidate.id,
      createdAt:new Date().toISOString(),
      courseId:candidate.courseId,
      exerciseId:candidate.exerciseId,
      exerciseRevision:candidate.exerciseRevision,
      rubricRevision:candidate.rubricRevision,
      identity,
      source:{ file:"answer.html", encoding:"utf-8", byteLength:bytes.length, sha256 },
      state,
      check:state.startsWith("checked_") ? { ...candidate.check, sourceSha256:sha256 } : null,
      review:{ file:"review.pdf", language:"nl" }
    };
    const record = { manifest, source:candidate.source, title:candidate.title, summary:candidate.summary, zip:null };
    memory.set(manifest.submissionId, record);
    return record;
  }

  const crcTable = Uint32Array.from({ length:256 }, (_, value) => {
    for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0);
    return value;
  });

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];
    return (crc ^ 0xffffffff) >>> 0;
  }

  // Store-only ZIP with a fixed, flat set of ASCII filenames.
  function zipFiles(files) {
    const localParts = [];
    const directory = [];
    let offset = 0;
    let directoryLength = 0;
    for (const [filename, data] of files) {
      const name = encoder.encode(filename);
      const local = new DataView(new ArrayBuffer(30 + name.length));
      const central = new DataView(new ArrayBuffer(46 + name.length));
      const crc = crc32(data);
      local.setUint32(0, 0x04034b50, true);
      local.setUint16(4, 20, true);
      local.setUint16(12, 33, true);
      local.setUint32(14, crc, true);
      local.setUint32(18, data.length, true);
      local.setUint32(22, data.length, true);
      local.setUint16(26, name.length, true);
      new Uint8Array(local.buffer).set(name, 30);
      central.setUint32(0, 0x02014b50, true);
      central.setUint16(4, 20, true);
      central.setUint16(6, 20, true);
      central.setUint16(14, 33, true);
      central.setUint32(16, crc, true);
      central.setUint32(20, data.length, true);
      central.setUint32(24, data.length, true);
      central.setUint16(28, name.length, true);
      central.setUint32(42, offset, true);
      new Uint8Array(central.buffer).set(name, 46);
      localParts.push(local.buffer, data);
      directory.push(central.buffer);
      directoryLength += central.byteLength;
      offset += local.byteLength + data.length;
    }
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, files.length, true);
    end.setUint16(10, files.length, true);
    end.setUint32(12, directoryLength, true);
    end.setUint32(16, offset, true);
    return new Blob([...localParts, ...directory, end.buffer], { type:"application/zip" });
  }

  async function build(record) {
    if (!record.zip) {
      const pdf = window.HTMLKPDF.review(record);
      const report = new Uint8Array(pdf.output("arraybuffer"));
      if (report.length > 12 * 1024 * 1024) throw new RangeError("review.pdf");
      record.zip = zipFiles([
        ["answer.html", encoder.encode(record.source)],
        ["manifest.json", encoder.encode(JSON.stringify(record.manifest, null, 2) + "\n")],
        ["review.pdf", report]
      ]);
    }
    return record.zip;
  }

  function filename(id) {
    return "HTML-ex10-" + id + ".zip";
  }

  function download(blob, name) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    try {
      anchor.href = url;
      anchor.download = name;
      document.body.append(anchor);
      anchor.click();
    } finally {
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }

  function setup({ readCandidate, t }) {
    const dialog = document.getElementById("submission-dialog");
    const trigger = document.getElementById("open-submission");
    const form = document.getElementById("submission-form");
    const classCode = document.getElementById("submission-class");
    const learnerCode = document.getElementById("submission-learner");
    const confirm = document.getElementById("submission-confirm");
    const history = document.getElementById("submission-history");
    const historySelect = document.getElementById("submission-older");
    const retry = document.getElementById("submission-repeat");
    const message = document.getElementById("submission-message");
    const loading = document.getElementById("submission-loading");
    const schoolLink = document.getElementById("submission-school-link");
    let active;
    let records = new Map();
    let busy = false;
    let loadingTimer;
    let loadingSince = 0;

    function setBusy(value) {
      confirm.disabled = value || Boolean(active?.tooLarge);
      retry.disabled = value;
      form.setAttribute("aria-busy", String(value));
      history.setAttribute("aria-busy", String(value));
      if (value && !busy) {
        message.textContent = t("submissionPreparing");
        clearTimeout(loadingTimer);
        loadingTimer = setTimeout(() => {
          loading.hidden = false;
          loadingSince = performance.now();
        }, window.HTMLKMotion.time("--motion-feedback-delay"));
      }
      // Once visible, the loader stays long enough to read. The result message never waits for it.
      if (!value && busy) {
        clearTimeout(loadingTimer);
        const shown = performance.now() - loadingSince;
        if (!loading.hidden) {
          loadingTimer = setTimeout(() => { loading.hidden = true; },
            Math.max(0, window.HTMLKMotion.time("--motion-feedback-min") - shown));
        }
      }
      busy = value;
    }

    function renderHistory() {
      const selected = historySelect.value;
      historySelect.replaceChildren();
      for (const [id, record] of records) {
        const option = document.createElement("option");
        option.value = id;
        option.textContent = t("submissionState_" + record.manifest.state) + " · "
          + record.manifest.createdAt + " · " + id.slice(0, 8);
        historySelect.append(option);
      }
      if (records.has(selected)) historySelect.value = selected;
      history.hidden = !records.size;
    }

    async function send(record) {
      const session = active;
      setBusy(true);
      records.set(record.manifest.submissionId, record);
      renderHistory();
      historySelect.value = record.manifest.submissionId;
      try {
        await save(record);
        const blob = await build(record);
        const persisted = await save(record);
        window.HTMLKSubmission.download(blob, filename(record.manifest.submissionId));
        if (active === session) message.textContent = t(persisted ? "submissionDownloaded" : "submissionSession");
      } catch {
        if (active === session) message.textContent = t("submissionRetry");
      } finally {
        setBusy(false);
      }
    }

    trigger.addEventListener("click", async () => {
      if (dialog.open || busy) return;
      const candidate = readCandidate();
      if (!candidate) return;
      if (typeof crypto.randomUUID !== "function" || !crypto.subtle) {
        trigger.setAttribute("title", t("submissionSecureContext"));
        document.getElementById("feedback").textContent = t("submissionSecureContext");
        return;
      }
      active = { ...candidate, id:crypto.randomUUID(), tooLarge:encoder.encode(candidate.source).length > maxSourceBytes };
      const session = active;
      records = new Map();
      renderHistory();
      form.hidden = false;
      confirm.hidden = false;
      classCode.readOnly = false;
      learnerCode.readOnly = false;
      setBusy(false);
      message.textContent = active.tooLarge ? t("submissionSourceLimit") : "";
      document.getElementById("submission-exercise").textContent = candidate.title;
      const state = t("submissionState_" + status(candidate.source, candidate.check));
      document.getElementById("submission-state").textContent = state
        + (candidate.changedSinceCheck ? " · " + t("submissionChanged") : "");
      document.getElementById("submission-version").textContent = candidate.exerciseRevision;
      document.getElementById("submission-filename").textContent = filename(active.id);
      document.getElementById("submission-source").textContent = candidate.source;
      document.getElementById("submission-source-details").open = false;
      let schoolUrl;
      try { schoolUrl = new URL(candidate.schoolUrl); } catch {}
      schoolLink.hidden = schoolUrl?.protocol !== "https:";
      if (schoolLink.hidden) schoolLink.removeAttribute("href");
      else schoolLink.href = schoolUrl.href;
      document.getElementById("submission-instructions").textContent = t(schoolLink.hidden ? "submissionNoSchoolLink" : "submissionSchoolUpload");
      const closed = window.HTMLKWorkspace.dialogChoice(dialog, { trigger, focus:classCode });
      void list(candidate.exerciseId).then(archived => {
        if (active !== session || !dialog.open) return;
        for (const record of archived) {
          if (!records.has(record.manifest.submissionId)) records.set(record.manifest.submissionId, record);
        }
        renderHistory();
      });
      await closed;
      active = null;
    });

    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (!active || busy || active.tooLarge) return;
      const identity = { classCode:classCode.value.trim(), learnerCode:learnerCode.value.trim() };
      if (!identity.classCode || !identity.learnerCode) {
        message.textContent = t("submissionIdentityRequired");
        return;
      }
      const selection = active;
      setBusy(true);
      try {
        const record = await freeze(selection, identity);
        if (active === selection) {
          confirm.hidden = true;
          classCode.readOnly = true;
          learnerCode.readOnly = true;
        }
        await send(record);
        if (active === selection) retry.focus();
      } catch {
        message.textContent = t("submissionFreezeFailed");
        setBusy(false);
      }
    });

    retry.addEventListener("click", () => {
      const record = records.get(historySelect.value);
      if (record && !busy) void send(record);
    });
  }

  window.HTMLKSubmission = { setup, download, clear };
})();
