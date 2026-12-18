---
name: pa-press
description: Publish or revise a work with P/A Press (www.painstitute.io/press). Use when asked "この論文をP/A Pressで出版せよ", "この著作を最新版に更新せよ", to publish a PDF, add a new version, register a work with PhilPapers/PhilArchive/ORCID, or check what is waiting in ~/PA-Press.
---

# P/A Press — publishing a work

All commands run in the pa.lab checkout. The publishing folder is `~/PA-Press` (`$PA_PRESS_HOME`).
The PDF is the version of record. Nothing is ever invented: a field that is not in the document
or given by the author stays empty and blocks publication until the author supplies it.

## "この論文をP/A Pressで出版せよ" (publish this paper)

1. **Intake.** The PDF is in `~/PA-Press/inbox/` (or a path the user gave):
   `node scripts/press.mjs intake [path.pdf]`. This extracts the metadata, matches the work against
   existing works and creates a job (`~/PA-Press/jobs/<job>/`).
2. **Matching.** Read `match` in the output:
   - `duplicate`: the same file is already published. Stop and tell the user.
   - `new-version`: the same title as a site paper. It will be published as its next version.
   - `catalog-work`: the same title as a deposited work. Ask the user whether it is a new edition
     or a different work, then run `press.mjs match <job> --as edition|new-work`.
3. **Missing metadata.** For each field listed as not found (title, authors, abstract, licence;
   keywords may be empty), ask the user. Never fill it in yourself.
   Then run `press.mjs set <job> <field> "<value>"` (lists are separated by `;`).
   The publication date is the date it goes live, unless the author gives one.
4. **Audit.** Read the whole paper (`~/PA-Press/jobs/<job>/text.txt`, and the PDF for figures),
   then audit it. The aids are in job.json: long quotations, reference statistics and word count.
   Record every check with a note:
   ```
   node scripts/press.mjs audit <job> \
     --comprehensive "pass:…" --regression "pass:…" --systemCoherence "pass:…" \
     --connection "pass:…" --references "pass:…" --thirdPartyRights "pass:…" \
     --method-notes "RAW cut rate …; limits of verification …; open propositions …" \
     --decision approved|held|rejected --by "Claude Code (internal audit)"
   ```
   What each check covers:
   - **comprehensive**: claims, argument and internal consistency.
   - **regression**: does the paper withdraw or contradict, without saying so, a position already
     published? Compare with the works of the same lineage at `/press/series/<id>`.
   - **systemCoherence**: fit with the prior theoretical system (OSR, Xenoscience, Operational
     Nihilism, Operaexgenesis, Federa, CSCS, ON10, Operagear…). If the paper starts a new lineage,
     note it, and add the series to `src/data/press/press.json` with `formation: null`. Only the
     author can give a formation date, with its source.
   - **connection**: the paper connects to the works it builds on.
   - **references**: every cited work exists and is cited correctly. Check DOIs where present.
   - **thirdPartyRights**: quotations, figures, translations and data of others have a basis for
     use. Attribution alone is not permission.
   - **method notes**: the RAW cut rate, limits of verification and open propositions, only where
     the paper's method calls for them. Say "not applicable" with a reason where it does not.

   Use `na:<reason>` only with a reason. A failed check means `--decision held` or `rejected`, with
   the problems reported to the user. An internal audit is not peer review: never describe it as one.
5. **Preview.** Run `press.mjs preview <job>` and show the user the preview. Summarise the
   metadata, the match, each audit result and any gate items.
6. **Approval.** Only after the user explicitly approves this file:
   `press.mjs approve <job> --by "<user's name>"`. The approval is bound to the file's SHA-256. If
   the file or its metadata changes, the approval is withdrawn.
7. **Publish into the checkout.** Run `press.mjs publish <job>`. Then run `npm test` and
   `npx tsc --noEmit`, and commit `src/data/catalog/site-papers.json`, `public/papers/<id>/`,
   `src/data/press/audits.json` and `src/data/press/file-availability.json`.
   Never stage package.json, package-lock.json, .open-next/, .wrangler/, open-next.config.ts or
   wrangler.jsonc.
8. **Deploy.** Only after the user explicitly approves the production deploy:
   `press.mjs deploy --user-approved`. This runs build → `scripts/static-pages.mjs` → deploy.
   Never use plain `npm run cf:deploy`. Then push the commit.
9. **Verify.** Run `press.mjs verify <job>`. It checks the page, citation meta, both PDF URLs by
   SHA-256, earlier versions, BibTeX, the sitemap and the /press listing. Report only verified
   results. If anything fails, roll back (`npx wrangler rollback <version> --name pa-lab`) and
   report it.
10. **Archive.** Run `press.mjs archive <job>`, then
    `node scripts/export.mjs export && node scripts/export.mjs verify <bundle>`.

## "この著作を最新版に更新せよ" (update this work to the latest version)

Run `press.mjs intake <new.pdf> --updates <work id>`. The work id is the `/publications/<id>`
of the page. Then follow steps 3–10. Earlier versions are never overwritten: they stay at
`/papers/<id>/v<n>.pdf` with their SHA-256, and the Archive page lists them. A deposit (Zenodo
record) cannot be versioned in place. Its update is published as a site paper and linked as an
edition of the same work.

## External registration

`press.mjs packet <work id>` writes the texts for PhilPapers, PhilArchive, ORCID, GitHub and
Substack to `~/PA-Press/packets/<id>/`. It sends nothing. Registering with a third-party service
needs the user's explicit approval, and the user does it. Record a registration only once the
service's record page shows the work: `press.mjs registered <id> <service> <url>`. This checks
the page before it records anything.

## Storage

- `node scripts/press-store.mjs sync|verify|status` keeps checksum-verified copies of every
  published file in `~/PA-Press/store`.
- Files over 25 MB are stored but cannot be served from Cloudflare static assets. They are
  listed on `/press/archive`.
- Backups: `node scripts/export.mjs export` writes to `../pa-backups`. Restore with
  `restore <bundle> --into <checkout> --store <store dir>`.
