# Gradias Legal Navigator

A responsive legal research library for AI-assisted exam grading, using Gradias branding and the supplied research snapshot of **10 October 2026**.

## Features

- Requirements matrix: 60 requirements across 97 instruments, source notes, filters and Excel (.xlsx) export.
- Matrix filters support multiple countries and a searchable document checklist. The **16 Bundesländer KI guidelines** preset selects exactly one reviewed guidance entry per German state and opens the instrument view. Country totals, evidence details and Excel exports respect the selected documents; switching views or library tabs retains the matrix's country and document choices. Document-list search only narrows the picker, while **Select shown** / **Deselect shown** change those visible entries. **Reset all filters** restores the complete matrix.
- Country views: Germany, United Kingdom, United States, and all 16 German states' guidance.
- Q&A: 22 searchable answers from the supplied document.
- Sources: 222 links with provenance and 59 original document downloads with SHA-256 hashes.
- Competitors: 55 companies, 138 sourced legal positions, 236 links, 62 archived files and searchable text from 1,657 pages.
- Ask Gradias: contextual source retrieval, navigation and server-side OpenAI Responses integration. Without credentials it clearly shows source-search mode.

## Development

Requires Node.js 22.13+.

```sh
npm ci
npm run dev
```

The server prints its local URL (normally http://127.0.0.1:5173).

```sh
npm run typecheck
npm test
npm run test:api # while the development server is running
npm run build
```

`npm start` previews the production Worker build. Built with React, TypeScript, Vinext/Vite and the Sites Cloudflare Worker integration.

## Railway deployment

`railway.json` builds the same application with Next.js for a production Node server:

```sh
npm ci
npm run build:railway
npm run start:railway
```

Railway supplies `PORT`; the server listens on `0.0.0.0`. Configure `APP_URL` to the public HTTPS origin, `OPENAI_API_KEY` as a server-side secret, and optionally `OPENAI_MODEL`. Keep one replica because assistant rate limits are process-local. The health check is `/api/ask`. The repository contains all research data and document downloads; no database or persistent volume is required. The original Sites commands remain available.

## Assistant

Tables are structured answers with visible rows and Excel (.xlsx) / printable HTML downloads. Excel workbooks preserve all rows, source links and research notes, with wrapped text, filters, frozen headings and a source sheet when citations are provided. Text remains literal rather than executable spreadsheet formulas. The Excel writer loads only when a download is requested. Requests for school AI guidance across the 16 German states export the complete reviewed state dataset directly, including qualifications, primary URLs and the research date. They do not depend on the top-12 passage search or an OpenAI call. The same table is available in the German country view. Other requested tables use the grounded response schema and validate every row's citations.

## Google Drive documents

### Management summary and administration

The **Management summary** tab presents the authorized German briefing with section navigation, emphasis, colored section accents, page-specific links to the original opinion, and the internal legal document library. The original opinion and structured briefing remain in the configured private Google Drive folder; neither their text nor their previews are included in the public repository or anonymous page bundle. Google sign-in and current Drive folder/file access are required. The briefing distinguishes the source author's assessment from the internal draft review and does not silently update the older research snapshot.

**Admin settings** configures four independent collections: research sources, internal Gradias legal documents, legal opinions/summary, and competitor documents. Folder URLs or IDs and labels can be edited, as can the summary JSON and original PDF file IDs. Settings are persisted in a shared Drive JSON file, so they survive Railway restarts. `LIBRARY_SETTINGS_FILE_ID` optionally overrides the default settings file; this stable file should remain accessible to the intended app users even when collection folders change. `ADMIN_EMAILS` is a comma-separated server-side allowlist, defaulting to Michael's NDI account. Saving also requires that account's Drive write permission on the settings file. Do not grant extra file-sharing permissions to make the app work.

Private thumbnails are fetched through an authenticated image endpoint. Each request rechecks current root access and file ancestry; it does not rely on the catalog cache, traverse shortcuts, expose access tokens, or publish a public copy. Google-native files open directly in Docs, Sheets, or Slides; uploaded Office files use their existing Drive editor link and preserve the original format. Public archived Word, Excel, and PowerPoint files offer the corresponding installed Office application through its URI handler plus a download fallback. PDF previews open the PDF. If a client has no Office handler, use Download. Missing Google thumbnails are explicitly identified.

The archive includes 346 actual page previews for the research documents and competitor sources. On Windows, `scripts/render-document-previews.ps1` regenerates PDF/Word/PowerPoint previews using Poppler and installed Office without editing originals. HTML source previews are screenshots of the archived HTML with external requests and scripts disabled. Local render intermediates are ignored by Git. `npm test` includes management authorization, preview scope, revocation, settings persistence and format-aware link checks.

The Sources & documents view connects the existing `12 Legal and Regulatory / Data Protection and Compliance` Drive folder, including its source-research and competitor-archive subfolders. Authorized Google users can browse live files, open the folder in Drive, and upload when their Google account has write permission. External additions appear automatically within 30 seconds while the view is visible. See [Google Drive setup](docs/google-drive.md) for the required OAuth client, server secrets, access model and release checks. New files join the document library; reviewed legal conclusions remain tied to their research snapshot until deliberately re-imported.

## Assistant configuration

The server uses `OPENAI_API_KEY` and optional `OPENAI_MODEL` (default `gpt-4.1-mini`). Production credentials are held in Sites runtime secrets; no key is included in this repository.

Configure credentials through the approved credential and hosting-secret workflows. Never include secrets in browser code or the repository. Local `.env*` files are ignored. The public assistant does not require sign-in. Same-origin checks, input/output limits and best-effort per-isolate limits apply: six AI calls per client IP per minute, thirty total per minute and four concurrent calls. These limits reset with an isolate and are not an account-wide spending cap. Navigation and requests without matching evidence do not call OpenAI. Provider-level spend limits must be configured separately in the OpenAI project.

When live AI is enabled, questions, recent conversation and retrieved passages are sent to OpenAI with `store:false`. Chat stays in the current browser component session. The assistant gives a direct answer in the user's language, explaining requirements, conditions and relevant exceptions. It returns structured paragraphs with source IDs; the server validates and renders the clickable citations. Responses open at the beginning of the answer. This validation does not independently establish legal accuracy. The assistant reports missing evidence and does not browse the wider web. Run `TEST_LIVE_AI=1 npm run test:api` for anonymous English and German answer checks against the configured API.

## Content provenance

- `data/spreadsheet-snapshot.json`: original spreadsheet values and notes.
- `data/document-snapshot.json`: final-revision DOCX text, retaining insertions and excluding deletions.
- `data/provenance.json`: import counts and document hashes.
- `public/documents/`: original files, including tracked changes and clearly marked historical material.

To refresh, use `python scripts/extract-documents.py SOURCE_FOLDER EXTRACTED_FOLDER`, place the fresh Sheets API snapshot (including formatted values and notes) in `EXTRACTED_FOLDER/sheets.json`, and run `python scripts/import-content.py SOURCE_FOLDER EXTRACTED_FOLDER`. Refresh inputs together, review the changes, and deliberately update the research cut-off before publishing.

The content test compares every matrix cell and source note, validates source references, and checks every file hash.

Yes means a requirement is stated in the reviewed provisions with its qualifications. It does not confirm applicability or compliance. No is not permission. Guidance, future duties and scope remain distinct. US coverage includes selected state instruments, not a complete 50-state survey. The generic US contract register is preserved outside the binary matrix.

## Publication and rights

`.openai/hosting.json` identifies the public Site. Use the Sites source/build/package workflow so the deployed archive matches the pushed commit. GitHub repository visibility is managed separately from Site access.

Gradias logos are supplied brand assets. Research and linked materials retain their respective rights; this repository grants no additional licence to those materials. Inter uses the SIL Open Font License in `public/brand/Inter-OFL.txt`.

## Competitor archive

The Competitors tab covers 55 competitors from the supplied `Website privacy archive - 2026-10-10`: 231 captured source documents, 236 links, 55 PDF bundles (1,657 pages), and 62 downloadable files including preserved originals. Coverage distinguishes 52 policy collections, two statement-only entries (Gradie, Markr), and one links-only entry (Graide Network).

Legal positions are summaries of captured vendor claims, each paired with an exact excerpt, PDF page and source URL. They are not independent compliance findings. Source language is preserved in quotes and archive text. Position translations and summaries preserve product/tier qualifications and identified conflicts. The archive is a dated snapshot rather than a live monitor.

Re-import with `python scripts/import-competitors.py ARCHIVE_FOLDER POSITION_SUMMARIES_JSON` (requires pypdf). The position JSON uses the schema in `data/competitor-positions.json`. `npm test` checks every quote against its stated archive page, every source mapping and every file hash.

The deployed Site is publicly accessible without sign-in. The assistant, competitor evidence and downloads work anonymously; live generation uses the server-side runtime key.
