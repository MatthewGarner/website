# Publishing

[All guides](../README.md) · [Writing and editing](AUTHORING.md) · [Running locally](README.md)

**Save locally → push a branch → open a pull request → checks pass → merge → the website updates.** Merging into `main` publishes the live site, so write on a branch and never push to `main` directly. Each pull request gets a protected preview. A failed build leaves the previous successful version live.

All commands below run from the repository folder, not inside `site/`. Replace example filenames with the files you actually changed.

## Publish a new piece or an edit

1. Before editing, use your Git app to switch to `main`, pull the latest changes and create a branch for the piece. With a clean working copy, the terminal equivalent is:

   ```sh
   git switch main
   git pull --ff-only origin main
   git switch -c writing/small-observations
   ```

   If you already have uncommitted work, keep it; commit it on its current branch or resolve it before switching. If Git reports conflicts, resolve them before publishing rather than forcing a push.

2. Edit the Markdown in `content/`. For a new piece, set `draft: false` and remove `publish: false` if present. Include any images it needs. [Property reference](AUTHORING.md#properties).
   For tool demonstrations, include the example JSON and its matching image too;
   follow the [tool article workflow](TOOL-ARTICLES.md#publish). Deploy a new Tools
   version and sync its portable catalogue before publishing an article that needs it.
3. Check the piece locally. For anything beyond a small edit, run the release checks too. The pull request runs them again:

   ```sh
   npm run build:release
   ```

   This checks the code, builds the pages, runs publishing tests and prepares the deployment. It does not publish anything. Stop if it reports an error; the [running guide](README.md#when-something-doesnt-work) explains common causes.

4. In your Git app, review and commit the intended files, then push the branch to `origin`. The terminal equivalent for one piece is:

   ```sh
   git status --short
   git add -- "content/Small observations.md"
   git diff --cached
   git commit -m "Publish Small observations"
   git push -u origin writing/small-observations
   ```

   Add any new images separately before committing. For an edit, use a message describing the change. Check the staged files so unrelated work is not included.
5. Open a pull request into **`main`** in [your website repository](https://github.com/MatthewGarner/website) and look at the piece on its Vercel preview link.
6. Choose **Enable auto-merge** to publish as soon as the checks pass, or merge it yourself once they have. If auto-merge is not offered, it is off in the repository settings, the checks have already passed, or `main` does not require them. A failed check leaves the pull request open and the live site unchanged.
7. Wait for the production deployment to show **Ready** in [Vercel](https://vercel.com/matthew-garners-projects/my-web-quartz). Open the [live site](https://www.matthewgarner.me), then the piece itself. New listed pieces appear in [Writing](https://www.matthewgarner.me/writing); the homepage follows its own featured selection.

If Obsidian or another Git tool commits and pushes automatically, point it at a branch such as `writing`, not `main`. The repository is public, so anything pushed can be read there, drafts included. Keep `draft: true` during local writing and previewing.

## Preview unfinished writing or a design change

For everyday writing, leave `draft: true` (or `publish: false`), run `npm run dev` and open `/writing`. The **Local drafts** section links to unfinished pieces, each with a **Draft preview** banner. You can edit, save and check the layout without changing the publishing flag. Local draft previews never enter production builds or hosted branch previews.

For a shareable preview of an unfinished piece or design change:

1. Starting from an up-to-date `main`, create a branch with an unused name:

   ```sh
   git switch -c codex/site-preview
   ```

2. For a piece to appear in the hosted preview, set `draft: false` and remove `publish: false` **on that branch**. This is only needed for sharing; local draft previews need neither change. Check the design locally and run `npm run build:release`.
3. Commit the chosen files, then push the branch:

   ```sh
   git push -u origin codex/site-preview
   ```

4. Open a pull request into **`main`** in [your website repository](https://github.com/MatthewGarner/website). Follow its Vercel deployment link and sign in when prompted. Check the page on a phone-sized screen and in both appearances.
5. Merge only when the piece and checks are ready: that merge publishes production. To merge design changes while keeping a piece unpublished, restore its draft flag first. Return your local checkout to `main` and pull before starting the next piece.

A preview branch leaves the live site unchanged, but its source is still in a public repository. If your Git tool auto-syncs, check that it is pushing the branch you intend.

## Correct or remove something

For a correction, edit the existing Markdown and publish again. Keep the same filename or slug so existing links and feed identities stay stable.

To take a piece off the website, set `draft: true` and publish that change. Remove or update links to it from other published notes; otherwise the build will fail. Its old URL will return 404 after a successful deployment. Attachments remain public until separately removed, and copies already fetched by RSS readers are not recalled.

The five articles present at the Quartz migration have tests that require their original RSS identities to remain. Removing, unlisting or changing the URLs of those articles needs a deliberate update to those migration expectations in `site/tests/publishing.test.ts` and `site/tests/fixtures/legacy-rss.json`. Do not delete the checks just to make a failed build pass. `content/index.md` is required for About and must remain published.

If an entire deployment needs reversing, use the [hosting and recovery guide](HOSTING.md#rollback).
