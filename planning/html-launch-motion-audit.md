# HTML in de Klas launch and motion audit

**1 December 2026 · Fixes approved and implemented**

## What the site serves

The sitemap and public packaging script agree on three public pages. The root URL and `index.html` serve the same Dutch page. The language query on the workspace changes its interface, so both versions were checked. [Sitemap](../sitemap.xml) · [Public file list](../scripts/check-public-site.cjs) · [Project README](../README.md)

| Page | Purpose |
|---|---|
| `/` and `index.html` | Dutch landing page, navigation and learning path |
| `en.html` | English landing page, with its own public URL |
| `platform.html` and `platform.html?lang=en` | Dutch and English views of the same workspace |

The three `answer-*.html` files are pilot fixtures referenced from the test and planning material. The pupil preview is an embedded document and the private feedback HTML is generated on demand. The public package contains neither the fixtures nor private feedback. [Pilot fixtures](../tests/fixtures/html/pilot/) · [Publication boundary](html-publication.md)

## Launch work completed

The selected **From tags to preview** mark uses two angle marks, a browser frame, a heading stroke, and an aqua accent. Its parts last 400 ms and start 130 ms apart. The localized title rises 8 px, the launch begins fading at 1,100 ms, and the fade lasts 240 ms. Reduced motion keeps the schedule with fades. The splash shows only the mark and title. The dialog itself holds keyboard focus until it closes. A key, pointer press, or drop dismisses it immediately. [Selected motif](html-launch-options.md) · [Launch script](../assets/js/launch.js) · [Launch styles](../assets/css/launch.css)

A delayed-script replay reproduced the landing page painting before the old splash mounted. The launch now reserves the first paint on a fresh visible tab while its script loads asynchronously. The page becomes usable on a pre-launch skip or if the script fails. All three pages were captured mid-animation and at rest at both widths. Real keyboard and pointer dismissal restored access. The existing suite also checked hidden tabs, drop dismissal, once-per-tab navigation, and reduced-motion timing.

## Baseline findings and applied fixes

### Dutch landing page · `index.html`

1. **Keyboard focus.** Primary actions, family links and header navigation previously suppressed their outlines. The language control used a translucent aqua ring with about **1.24:1** contrast against white. These controls now use the shared dark-purple ring, which measures **11.58:1** against white.
2. **Reduced motion and hover.** The old global timing override let buttons and cards jump under reduced motion. Pointer hover now lifts interactive controls by 1 px in normal motion and fades under reduced motion. Keyboard focus stays stationary and reduced-motion anchor scrolling is instant.
3. **Tokens and transitions.** Colour, border and shadow changes apply instantly. Regular component radii use 10–16 px tokens. The responsive menu and expanded content fade in for 150 ms.

### English landing page · `en.html`

1. **Keyboard focus.** The English primary action, family links, and language control now use the same accessible focus rule. Real Tab presses verified the English navigation and narrow menu.
2. **Motion and tokens.** The English page shares the pointer hover, reduced-motion, palette, font and radius rules with the Dutch page. [Shared brand styles](../assets/css/brand.css)

### Learner workspace · `platform.html`

1. **Keyboard focus.** Toolbar, tour and dialog controls use the shared ring. It adjusts to dark surfaces and stays visible on light cards and dialogs. The progress strip has enough padding for the exercise ring. Dark assignment headings now use a lighter purple.
2. **Guided tour and reduced motion.** The spotlight positions directly and reveals with a 150 ms fade. It no longer animates `left`, `top`, `width` or `height`. The blanket timing override was removed. The 260 ms exercise and tab indicators still settle on the latest selection and remeasure on resize, and feedback keeps its 8 px reveal in normal motion.
3. **Loading and labels.** ZIP preparation uses “Je ZIP wordt klaargemaakt.” and “Preparing your ZIP.” with `role=status`, `aria-busy`, three dots and shimmer. The indicator appears after 120 ms during genuine work. Under reduced motion, the dots and shimmer fade at their original timings. [Workspace styles](../assets/css/workspace.css) · [Motion controller](../assets/js/motion.js)

## Deliberate exceptions

| Exception | Reason |
|---|---|
| Pill calls to action and language switches, plus circular exercise buttons | Their shapes distinguish navigation and actions. Use the 10–16 px range for ordinary cards, panels and dialogs. |
| Monospace in the editor and code examples | Fixed-width characters make source alignment and indentation visible. The surrounding UI uses the system font. |
| Immediate rendering for landing content and a loader for genuine ZIP work | Landing content is available directly. The ZIP indicator can show the real delay without holding up fast completion. |
| Native page links for Dutch and English | The language links navigate between documents. The sliding indicator belongs to the interactive exercise and workspace tab controls. |
| Title-only splash with direct dismissal | The project owner requested the title and mark alone. Keyboard, pointer, and drop dismissal remain available. |
| Editor and browser mock-ups | The landing code sample and the workspace preview frame keep a dark code surface and red, amber and green window dots. They imitate a window and are illustration colours, not UI tokens. |
| Feedback link colour follows the panel | Aqua on the dark feedback console (15:1), dark purple on the white dark-theme panel (11.6:1). |

## Re-audit · 2 December 2026

The project owner kept **From tags to preview**. A fresh pass over the same three pages found the launch, focus, hover, motion, reduced-motion and structure rules still met. It fixed the remaining token gaps:

- **Workspace colours.** About 30 hard-coded colours in `platform.html` now use tokens. Neutral lines use `--line`. Purple tints use `--brand-purple-soft` or the new `--brand-purple-tint`. Tour text uses `--text` and `--muted`. Status and toast colours use the new `--success*` and `--danger*` tokens in `brand.css`. Dark-theme borders and pills use `--workspace-dark-*` tokens. An unused subtitle rule was removed.
- **Sibling-named style block.** The exercise-strip rules that sat in a block named after another project moved to the end of `workspace.css` with a neutral comment. They keep their place in the cascade.
- **Form field boundary.** The submission form inputs now use a `--muted` border (about 6.4:1 instead of 1.4:1).
- **Theme toggle state.** The Theme button exposes `aria-pressed` and updates it on every toggle.
- **Landing text colours.** The Dodona note and the logic note use `--brand-aqua-ink` and `--text`.
- **Loader easing.** The loader dots and shimmer use `--ease-standard`.
- **Launch mark size.** Above 900 px the mark scales 1.3× (198 × 125 px instead of 152 × 96) so it holds its own next to the title. Timing, shapes and the reduced-motion fades are unchanged.

Live checks at 1440 px and 375 px covered all four page variants: one main landmark, a working skip link, no horizontal page scroll and no console errors. Real Tab presses showed the 2 px ring at 10.8:1 or better in light theme and 15:1 in dark theme. Escape leaves the editor. The launch was captured mid-animation and at rest at both widths. A real Enter, Escape, letter key and pointer press each skipped it, the next Tab reached the skip link, and the skipping click did not reach the control behind the panel. The browser pane cannot emulate reduced motion, so the reduced-motion rules were applied to the page directly: the launch kept its timing with fades only and ended fully drawn, and hover turned into an opacity change without movement. The workspace browser suite repeats those reduced-motion checks with real emulation.

## Verification scope

Chromium loaded the checked 33-file public package at an isolated preview origin. The local preview fallback routed responses directly from the package, verified the sitemap, and disabled caching. [Public preview procedure](html-publication.md)

The live matrix covered both landing pages and both workspace languages at 1440 px and 375 px with normal and emulated reduced motion. All 16 cases had one main landmark, an operable page skip link, document and body widths equal to the viewport, and no console or page errors under normal loading. Real Tab presses checked focus and ring clearance, including the dark workspace toolbar. Separate launch checks exercised startup failure, pre-launch dismissal, and title-only rendering with keyboard and pointer dismissal. The 21 workspace checks, the packaged submission-to-feedback replay, the catalog check, and all nine Python tests passed.
