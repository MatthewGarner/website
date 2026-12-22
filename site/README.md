# Running and customising the site

[All guides](../README.md) · [Writing and editing](AUTHORING.md) · [Publishing](PUBLISHING.md) · [Hosting and recovery](HOSTING.md)

The Astro app lives in `site/` and reads the original Markdown from `content/`. **Run the commands in this guide from the repository root** (`/Users/matthew/repos/website` on this Mac). Root commands forward to the Astro app; you do not need to change into `site/`.

Article tool blocks use `src/lib/tool-embeds.ts` for validated example manifests
and Markdown rendering, and `src/scripts/tool-embeds.ts` for opt-in frames, theme
messages and resizing. [Authoring examples](TOOL-ARTICLES.md) stay
with the content. The Tools repo owns the live `/embed/<tool>/` routes and
calculations. Sync its released portable contract with `npm run sync:tool-contract
-- /path/to/tools/embed/portable`; new tools need no per-tool website changes. The website
build needs no checkout of Tools and never fetches tool code while building.
With both local servers running as described in the authoring guide, run
`node site/scripts/check-tool-embed.mjs` from the repository root to exercise the
legacy Flow and standard Flow, Rank and Knowledge demonstrations in Chromium and
WebKit. It checks native full-tool handoffs and writes desktop/phone screenshots to `site/test-results/tool-embed/`.

## First setup

You need Git and **Node.js 26**, which includes npm. Check your installation:

```sh
node --version
npm --version
```

Node should report `v26…`. If you use nvm, run `nvm use` from the repository root to select the version in `.nvmrc`.

Install the app’s dependencies:

```sh
npm ci
```

This installs the locked app dependencies from `site/` automatically. Repeat it after pulling changes to `site/package-lock.json`. App dependencies are maintained in `site/package.json`; the root package only provides convenient commands. Normal local use needs no Vercel account, environment file or API keys.

## Run while editing

```sh
npm run dev
```

Open the address printed in the terminal, usually http://127.0.0.1:4321. If that port is occupied, use the different address Astro prints. Leave the terminal running and save changes in Obsidian or your editor; the browser updates automatically. Press **Ctrl+C** to stop the server.

When started by Codex, Astro can run in the background and return control to the terminal. Use these commands to manage that server:

```sh
npm run dev -- status
npm run dev -- logs
npm run dev -- stop
```

If it reports that a server is already running, use its printed address or stop it before starting another.

Keep `draft: true` or `publish: false` while you write. Open `/writing` and choose the piece under **Local drafts**, or visit its normal slug. Its page displays a **Draft preview** banner. Saving updates it just like published writing. Drafts stay out of the homepage, RSS and sitemap. About is at `/about`.

Draft previews require a local development server bound to this machine. They are disabled for builds, the built-site preview, CI and Vercel, and when the development server is exposed on a network address. Private, template and hidden folders remain excluded. [Sharing a preview](PUBLISHING.md#preview-unfinished-writing-or-a-design-change) is a separate workflow.

Restart the server after changing filenames, slugs or aliases. After changing Markdown renderer configuration, stop it and restart with:

```sh
npm run dev -- --force
```

This prevents Astro’s configuration restart from retaining previously rendered Markdown.

## Build and check

Use one command before publishing:

```sh
npm run build:release
```

It runs the code check, builds the site, runs the publishing tests and packages the output for Vercel. Success means the command finishes without errors; it does not upload or publish anything. GitHub and Vercel run this same command on deployment.

For a closer look at the built pages:

```sh
npm run preview
```

Run this after a build and open the address it prints. This preview serves the last build; rebuild to see later edits. It does not reproduce Vercel’s domain redirects and routing exactly. [Hosted checks](HOSTING.md#deployment-checks) verify those.

Stop a foreground preview with **Ctrl+C**. For a background preview, use `npm run preview -- stop`; `status` and `logs` work the same way as for the development server.

| Command | Use |
| --- | --- |
| `npm run check` | Check the Astro and TypeScript code without making a deployment package. |
| `npm run build` | Generate pages in `site/dist/`. |
| `npm test` | Run the tests after a fresh build; some tests read the generated pages. |

Run these sequentially. The check and build both initialise Vite’s cache, so running them concurrently can interfere with each other. In a restricted environment that blocks Astro’s preferences directory, prefix the command with `ASTRO_TELEMETRY_DISABLED=1`.

## Change the design or site copy

Use a preview branch for design work. These are the main places to edit; ordinary writing stays in Markdown.

| Change | File |
| --- | --- |
| Article text, titles, dates and homepage selections | Markdown in `content/`; see [the authoring guide](AUTHORING.md). |
| About heading, biography and portrait reference | `content/index.md` |
| Now update and Bookshelf entries | `content/Now.md` and `content/Bookshelf.md`; see [Personal pages](AUTHORING.md#now-and-bookshelf). |
| Now and Bookshelf layouts | `src/components/NowPage.astro` and `src/components/BookshelfPage.astro` |
| Illustrated book covers: names and lettering, drawings, movement | `src/lib/book-art.ts`, `src/scripts/book-cover-art.ts` and `src/scripts/book-covers.ts` |
| Homepage introduction and Tools link | [src/pages/index.astro](src/pages/index.astro) |
| Homepage headline and its pointer/touch response | [src/components/ResponsiveHeadline.astro](src/components/ResponsiveHeadline.astro) |
| Homepage lakeside: its sky and controls layout | [src/components/Lakeside.astro](src/components/Lakeside.astro), [src/styles/lakeside.css](src/styles/lakeside.css) |
| Homepage lakeside: terrain, scenery, the robin and pointer/touch response | [src/scripts/lakeside/](src/scripts/lakeside/) |
| Homepage entrance and opening paper fan | [src/components/HomeArrival.astro](src/components/HomeArrival.astro) |
| Reading marker and the article end mark | [src/components/ReadingDetails.astro](src/components/ReadingDetails.astro) |
| “About this site” and its typography playground | [src/components/Colophon.astro](src/components/Colophon.astro) |
| Keepy-uppy on the Now page | [src/components/KeepyUppy.astro](src/components/KeepyUppy.astro), [src/scripts/keepy-uppy.ts](src/scripts/keepy-uppy.ts) |
| Footer viaduct and train | [src/components/Viaduct.astro](src/components/Viaduct.astro), [src/scripts/viaduct.ts](src/scripts/viaduct.ts) |
| Missing page: its words, signpost and mist | [src/components/MistyValley.astro](src/components/MistyValley.astro), [src/scripts/mist.ts](src/scripts/mist.ts) |
| Article titles that play a trick | [src/lib/title-play.ts](src/lib/title-play.ts), [src/components/TitlePlay.astro](src/components/TitlePlay.astro) |
| Site name, navigation, footer links, default description and theme toggle | [src/layouts/BaseLayout.astro](src/layouts/BaseLayout.astro) |
| Colours, spacing, typography, mobile layouts and transitions | [src/styles/global.css](src/styles/global.css) |
| Article layout, reading time and “Keep reading” | [src/pages/[...slug].astro](src/pages/%5B...slug%5D.astro) |
| Writing archive layout | [src/pages/writing.astro](src/pages/writing.astro) |
| Homepage article preview content | [src/components/Preview.astro](src/components/Preview.astro) |
| About page layout and its search description | [src/pages/about.astro](src/pages/about.astro) |
| Browser icon and default social image | `content/static/icon.png`, `content/static/icon.ico` and `content/static/og-image.png`; writing cards are generated during the build. |

The colour variables at the top of `global.css` define light mode; `:root[data-theme='dark']` defines dark mode. Fonts are imported in `BaseLayout.astro` and selected through `--display` and `--serif` in the stylesheet. Both fonts are served locally.

The browser icon is the tall condensed M in paper on deep plum. Keep its transparent corners when exporting the 512px PNG and the ICO's 16, 32, 48, 64, 128 and 256px frames. When replacing it, update the favicon URL version in `BaseLayout.astro` so browsers refresh their cached icon.

Appearance follows the reader’s system until they toggle it, then remembers their choice. After a visual change, check both themes, a narrow screen, keyboard focus and the article preview interaction. Keep the reduced-motion behaviour when editing transitions.

### What should be visible on page load

Use the browser's **content viewport in CSS pixels**, after its toolbar and tabs have taken their space; a laptop's physical display resolution is not its page area. At default zoom, check 1512×820 (a representative 14-inch MacBook window), 1440×800, 1366×680, 1280×720 and 1024×768, as well as a tall desktop window.

- **Home:** navigation, the complete introduction and About link, all three selected titles and their metadata, and the complete active preview with its reading link. Changing the preview must keep these in view without moving the section. Lately, tools and the footer follow in the normal scroll flow.
- **Writing:** the heading, introduction and complete first archive entry; the rest of the archive follows on scroll.
- **About, Now and articles:** the heading, relevant metadata and the start of the actual content. Longer paragraphs and the rest of the piece scroll naturally; they do not need to fit a screen.
- **Bookshelf:** the heading, introduction, first shelf heading and identifiable books. A shelf with illustrated covers stands five across on desktop, three on tablets and two on phones; its cover lettering identifies the books, and the details below can fall past the fold in short windows. On shelves without illustrated covers, in desktop windows up to 900px tall, covers sit beside the titles and authors. Taller windows retain covers above the details.
- **Phones:** at 390×744, show navigation, the introduction and the complete first selected article, including its Preview control. Smaller windows and enlarged text can require more scrolling.

Homepage display type, preview type and spacing use both viewport width and small viewport height (`svh`) with fixed readable minimums. Shared headers and page-opening spacing also respond to height. Keep article prose at its reading size. Do not force content into `100vh`, hide overflow, truncate previews or scale the whole page to fit. At higher browser zoom, reflow and vertical scrolling take priority over fitting everything above the fold. Longer future titles or excerpts may also require scrolling.

The viewport browser checks verify complete bounding rectangles rather than mere visibility, including all preview selections, both appearances, short laptop windows, mobile and the reduced CSS viewport at 200% zoom.

The homepage opens on a lakeside drawn in the browser at the reader's own hour and season; it fetches no data. The terrain is built a few milliseconds at a time, layers that only change with the hour are repainted every two minutes, and drawing stops offscreen, in hidden tabs, when paused and under reduced motion. Nothing in the scene follows the pointer except the robin, who flies off when approached. Without JavaScript, in print and in forced colours, the page falls back to plain paper.

On a fresh homepage visit, the headline arrives line by line, the introduction follows, the section rules draw and the desktop paper stack briefly fans apart. The sequence finishes within a second. A background tab waits until it is first shown, and phone viewport changes do not cancel it. Refreshing at the top replays the entrance; returning through site navigation, Back, a section link or a refresh partway down keeps the page still. Clicking, typing or scrolling settles it immediately.

The headline responds to the pointer and ripples on a touch tap, then rests. Paper previews lift into place and expand into an article alongside its title. Clicking Appearance reveals the new theme from the icon; automatic system changes use a quiet crossfade. Reduced motion keeps everything still. These effects add no authoring requirements or animation dependencies.

Navigation, article titles and footer links draw an underline on hover or keyboard focus; directional arrows move slightly with them. Ordinary links in the writing retain their visible underlines. Longer pieces gain a small marker in the desktop margin, or a fine line at the top on smaller screens. It measures only the prose, appears when that prose exceeds one and a half screen heights, and updates after images, fonts or screen sizes change. A short end mark draws once on reaching the article ending, followed by **Keep reading** settling into place. Reduced motion hides the optional marker and leaves a static ending; print omits both. No extra Markdown properties are needed.

**About this site** in the footer unfolds a small typography playground: the paper opens before its words and controls appear, then folds back on closing. Repeated clicks reverse the movement; entering the editor settles it immediately. Readers can edit the specimen, choose Oswald or Newsreader, adjust its weight and change its paper colour. **Another phrase** cycles the phrases defined in `Colophon.astro`; **Reset** restores the defaults. These changes stay within the specimen and are neither saved nor sent anywhere. Escape closes the panel and returns focus to its heading. Without JavaScript, the site note and editable specimen still work; reduced motion removes the effects.

A small discovery: typing exactly `42` in the specimen reveals a Guide entry; editing the number, **Back to the specimen**, **Another phrase** or **Reset** returns to ordinary type. It supports keyboard input and reduced motion.

The Now page ends with a game of keepy-uppy. Tap the ball to keep it up, or use the button, which works from the keyboard. The reader's best score stays in their own browser. Nothing moves until the ball is kicked, so it also works with reduced motion; without JavaScript and in print it is left out.

A viaduct stands at the foot of every page except the 404. A train crosses when a reader arrives, returns the other way next time, and can be called with a click. The scene is drawn only as the footer comes near, follows light and dark, and keeps the seasons by the reader's own calendar: blossom, summer green, copper leaves or snow, with the same months as the lakeside. From 18 to 31 December the train wears lights. Nothing moves but the train and whatever is falling around it, which stops when the train has gone. With reduced motion the train stands still; print and forced colours omit the scene.

The 404 is the homepage valley under mist. Wiping with a pointer or finger clears it for a few seconds, and left alone it lifts around a signpost with links back. Focusing a link lifts it at once; reduced motion shows the signpost clearly from the start; without JavaScript there is no mist. The two valley pictures in `src/assets/` were captured from the lakeside at dawn and at night.

An article's title can play a trick with the `titlePlay` property. See [the authoring guide](AUTHORING.md#properties).

### Reading interactions and browser checks

Opening featured writing carries its title into the article in browsers with native page transitions. Footnotes open beside the reference; Escape or Close returns focus. Selecting prose offers **Copy quote & link**, with a manual copy field if clipboard access is unavailable. These enhancements need no extra Markdown properties. Plain navigation and footnote links remain available without JavaScript or the relevant browser feature; reduced motion skips animation.

After changing interactions, run the browser checks from the repository root:

```sh
npm --prefix site exec -- playwright install chromium webkit
npm run test:browser
```

The suite builds an isolated copy with the reading sample, never adding fixtures to `content/`. It checks keyboard and touch controls, reduced motion, missing features, blocked storage and clipboard access, light/dark contrast, and print output in Chromium and WebKit. GitHub runs it automatically. Print screenshots and the Chromium PDF are written under `site/test-results/`; failed runs retain traces. Physical devices and screen-reader use still benefit from occasional manual checks.

The suite reserves port 4335. If it is occupied, check which checkout owns the process before stopping anything; reusing another worktree’s fixture would test its built pages instead of this checkout.

Interaction code lives in `src/components/HomeArrival.astro`, `ResponsiveHeadline.astro`, `ReadingTransition.astro`, `ReadingDetails.astro`, `Footnotes.astro`, `QuotePassage.astro` and `Colophon.astro`, plus `src/scripts/previews.ts` and `src/identity/appearance.js`. Link effects, print and shared motion rules live in `src/styles/global.css`.

Do not hand-edit `site/dist/`, `site/.assets/`, `site/.astro/` or `.vercel/output/`; builds regenerate them. Publishing rules live in `src/lib/publishing.ts`, Markdown handling in `src/lib/obsidian.ts` and `src/lib/markdown.ts`, and rendering configuration in `astro.config.ts`.

## When something doesn’t work

| Symptom | What to do |
| --- | --- |
| A new piece is missing | In local development, check **Local drafts** on `/writing`. Builds omit drafts and `publish: false` notes; unlisted pieces require their direct address. Excluded folders never appear. Only three pieces appear on the homepage. |
| A save seems ignored | Read the terminal error. A failed Markdown update can leave the last valid version visible. Fix it, save again and restart after path or renderer changes. |
| Invalid properties or date | Check the `---` block, quote text containing `: `, use unquoted booleans and replace any unexpanded template date. |
| Missing or ambiguous note link / attachment | Check the target spelling and path, whether it is published, and whether two notes or images have the same name. |
| Duplicate or reserved path / conflicting alias | Give the piece and its aliases unique paths. `about`, `writing`, `404`, `index.xml` and `sitemap.xml` are reserved. |
| Tests cannot find built pages | Run `build:release`, which builds before testing. |
| Node or dependency errors | Use Node 26 and rerun `npm ci`. |
| Preview exits before starting, or a local request reports `EPERM` | A restricted execution environment can block listening on or connecting to a local port. Allow local-server access there, or run the command in your normal terminal. |
| A Git push succeeds but the live site stays old | Check the branch and the Vercel build log. Only `v5` publishes production; an errored build leaves the previous site live. |

### Shared identity

`src/identity/` owns the family masthead, local Oswald/Newsreader fonts and appearance
behaviour. Tools vendors a versioned copy using its identity sync command; neither
site fetches another site's assets at runtime. Appearance defaults to the OS, saves
an override on this origin, and returns to the OS through the footer control.
Update `src/identity/manifest.json` hashes whenever changing the shared files;
Tools regenerates its own manifest when importing the snapshot.
