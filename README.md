# jais0n.github.io

Personal site of Jaison Felix Menezes: selected work, experience, projects and contact.
Plain HTML, CSS and JavaScript on GitHub Pages. No framework, no runtime dependencies.

## Updating content

All text lives in **`content.json`** (case studies, experience, projects, skills, certifications, links).

```bash
# edit content.json, then:
node tools/build.mjs     # regenerates index.html (Node 18+, no npm install)
python3 -m http.server   # preview at http://localhost:8000
```

Commit both `content.json` and the regenerated `index.html`. GitHub Pages serves `index.html` as is.

### Common edits

| To change | Edit in `content.json` |
| --- | --- |
| Email, résumé link, profiles | `person` |
| Headline and intro | `hero` |
| The animated trace in the hero | `trace.rows` (`start` and `dur` are on a 0–70 scale) |
| A case study (opens in the side drawer) | `caseStudies[]`; set `"featured": true` to show it before "Show more" |
| Experience | `experience[]`; `cases` links a role to case study ids |
| Projects | `projects[]`; `repo` must match the GitHub repo name for live stars and dates |

## Logos

Every employer, school, certification issuer, open-source project and tool shows its logo. Text in `content.json` is matched to a logo through `tools/logo-map.json` (`names` → key).

- Most logos are SVG files in `assets/logos/`, made by `tools/make-logos.mjs` from open icon sets (Simple Icons, SVG Logos, Devicon, Font Awesome Brands).
- CloudFronts uses a plain cloud icon; ICICI Lombard uses the ICICI group emblem. CSULB, Ancestry and University of Mumbai are PNGs in `assets/logos/`, taken from CSULB's brand page and Wikimedia. Any file you save as `assets/logos/<key>.svg` or `.png` replaces the generated one.
- To add a logo for a new tool, add its name to `names` and, if needed, a source to `sources`, then run `tools/make-logos.mjs` (setup steps are at the top of that file).

## Features

- Hero trace that replays the PFTI research idea (plays once; static when reduced motion is on)
- Case-study drawer with deep links (`/#work/pfti`), previous and next, and copy link
- Filters for case studies and projects, plus project search
- Command palette: <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>K</kbd> or <kbd>/</kbd>; <kbd>?</kbd> lists shortcuts
- Live GitHub language, stars and last-push dates (cached for an hour, hidden if the API is unavailable)
- Light and dark themes that follow the system until you pick one
- Print stylesheet, social preview card, sitemap, 404 page, self-hosted fonts

## Layout

```
index.html            generated, do not edit by hand
content.json          all site content
assets/css/site.css   styles
assets/js/site.js     interactions
assets/fonts/         Bricolage Grotesque and IBM Plex Mono (SIL Open Font License)
assets/og.png         social preview image (source: tools/og/og.html)
tools/build.mjs       generator
tools/icons.mjs       icons (Lucide, ISC; Simple Icons, CC0)
```

## License

Code is [MIT](LICENSE). Content is © Jaison Felix Menezes.
