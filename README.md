# Buddha-CMS Example Site — Zenith Medical Center

> **Be zen with your website security.**

This repository contains the standalone bilingual (`en` / `nl`) demonstration website for **[Buddha-CMS](https://github.com/pjlammertyn/buddha-cms)**: **Zenith Medical Center** (*Zenith Medisch Centrum*), a fictive community hospital showcasing schema-driven content types, relational doctor/specialism links, Light DOM Lit widgets, bilingual routing, PDF indexing, and container-based static prerendering.

## Repository Structure

All site files live at the root of this repository (for standalone hosting with `GIT_SITE_PREFIX=""`, or mounted as `./site` via Git submodule inside `buddha-cms`):

- `content/` — Bilingual Markdown content (`pages/`, `doctors/`, `specialisms/`, `news/`), `settings.yaml`, `permissions.yaml`, `rag.yaml`, and `media.yaml`
- `schemas/` — Declarative YAML content schemas (`doctor`, `specialism`, `news`, `page`)
- `templates/` — Go HTML templates and scoped CSS (`layout.html`, `header.html`, `footer.html`, `blocks/`)
- `components/` — Site-specific HTML/YAML/CSS components (`hero`, `doctor-list`, `specialism-list`, `news-list`, `person`, `phone`, etc.)
- `widgets/` — Site-specific interactive Light DOM Lit islands (`doctor-schedule`, `cost-simulator`)
- `forms/` — Generic SQLite-backed YAML form definitions (`contact.yaml`, `feedback.yaml`, `surveys.yaml`)
- `styles/` — Editable `themes/light.css` (shared layout + light palette) and `themes/dark.css` (applied automatically via browser/OS `prefers-color-scheme: dark`)
- `media_lib/` — Responsive WebP images, SVG icons, and sample PDF brochures (see [MEDIA_ATTRIBUTION.md](MEDIA_ATTRIBUTION.md) for photo credits and licenses)

> **Note:** Dynamic cost estimation endpoints (`/api/cost-estimates*`) used by `<cost-simulator>` live in the standalone `buddha-cms-example-api` companion service repository so the core CMS API remains strictly generic.

## Prerender Locally with Docker

```sh
docker run --rm \
  -v "$PWD:/app/site:ro" \
  -v "$PWD/.out-frontend:/out" \
  --entrypoint /app/build-frontend.sh \
  ghcr.io/pjlammertyn/buddha-cms/prerender:latest /out

docker run --rm \
  -v "$PWD:/app/site:ro" \
  -v "$PWD/.out-frontend:/app/frontend/dist:ro" \
  -v "$PWD/dist:/app/dist" \
  ghcr.io/pjlammertyn/buddha-cms/prerender:latest \
  -task=all -site /app/site -frontend /app/frontend/dist -out /app/dist -pagefind -rag
```

## Using as a Submodule Inside `buddha-cms`

```sh
cd path/to/buddha-cms
git submodule add https://github.com/pjlammertyn/buddha-cms-example.git site
```

## Two-Branch Content Workflow (`draft` -> `live`) & CI/CD

> **Site-Only Branching Model:** The **Two-Branch Git Workflow (`draft` -> `live`)** applies specifically to this **site content repository** (and any site repo managed by Buddha-CMS). The [`buddha-cms`](https://github.com/pjlammertyn/buddha-cms) engine repository uses standard `main` + `v*` release tags to publish versioned container images to `ghcr.io`.

- **`draft` (Drafts & Preview):** `cmd/cms` reads and commits all content, schema, template, CSS, form, and `media_lib/` edits to `draft`. Pull requests and `draft` pushes run validation inside `ghcr.io/pjlammertyn/buddha-cms/prerender:latest` without touching production.
- **`live` (Approved Production):** Reviewing and merging `draft -> live` in CMS Studio triggers [".github/workflows/prerender-deploy.yml"](.github/workflows/prerender-deploy.yml) inside `ghcr.io/pjlammertyn/buddha-cms/prerender:latest` to execute incremental 5-step static deployments (`frontend -> html -> media -> pagefind -> rag`).
