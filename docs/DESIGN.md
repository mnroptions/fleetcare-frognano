# Design guide
Direction: **Minimalism and Swiss style** for a dense work tool: clear grid, strong hierarchy, much order, little decoration. Based on the skill UI UX Pro Max (rules on accessibility, layout, forms, tables and charts), adjusted to SPEC.md: teal accent, system font, nothing loaded from the internet. No landing-page patterns, no glass effects, no gradients.

## Colours: only these variables, never raw hex in components
| Variable | Light | Dark | For |
|---|---|---|---|
| `--bg` | `#f7f8f9` | `#0e1113` | Page |
| `--card` | `#ffffff` | `#161a1d` | Cards, dialogs, sidebar |
| `--line` | `#e2e5e9` | `#2a3036` | Borders |
| `--ink` | `#14181c` | `#eceff1` | Text |
| `--mute` | `#59636e` | `#9ba6b0` | Secondary text |
| `--accent` | `#0f766e` | `#2dd4bf` | Main button, links, active item, chart |
| `--on-accent` | `#ffffff` | `#06231f` | Text on accent |
| `--good` | `#15713a` | `#5fd38a` | Active, done |
| `--warn` | `#8f5400` | `#f0b454` | Workshop, medium, in progress |
| `--bad` | `#b42318` | `#ff8d80` | Overdue, high, delete |
In Tailwind: `@theme inline { --color-card: var(--card); }` and so on gives `bg-card`, `text-mute`, `border-line`.

## Type and space
- System font. Page title 24px/600, card title 16px/600, text 14px, small text 12px (never smaller). Numbers in tables: `tabular-nums`, right-aligned.
- Space only in steps of 4px: 8 inside controls, 16 inside cards on phones, 20 on desktop, 16 between cards, 24 around the page. Page width up to 1280px.
- Cards: 1px `--line`, 12px radius, no heavy shadow. Controls: 36px high, 8px radius; on touch screens at least 44px high.

## Components
- **Button:** one main button (accent) per view, the others outlined. Delete is outlined in `--bad`. Disabled and shows "Saving" while it works.
- **Badge:** small tinted background, coloured text, always with a word. Same colour for the same meaning everywhere.
- **Field:** a visible label above, the error below the field in `--bad`, linked with `aria-describedby`. A placeholder never replaces a label.
- **Table:** quiet header row, 44px rows, hover background, the whole row leads to the details and its first cell holds a real link. It scrolls sideways inside its card on phones.
- **Dialog:** real `<dialog>` with title, closes with Escape and Cancel, focus starts in the first field, server errors shown inside.
- **Loading:** grey skeleton blocks in the final layout, not a lonely spinner. **Empty:** an icon, one sentence, one action. **Error:** what happened and a "Try again" button.
- **Chart:** bars in one colour (accent), quiet grid lines, axis labels with units, a tooltip, 260px high.
- **Icons:** lucide-react, 16px in controls, 20px in tiles. Never emoji. An icon-only button needs `aria-label`.

## Interaction and accessibility
- Visible focus on everything: `outline: 2px solid var(--accent); outline-offset: 2px`.
- Text contrast at least 4.5:1 in both modes. Meaning never by colour alone.
- Clickable things are buttons or links, never a plain div. Hover changes take 150ms. Respect `prefers-reduced-motion`.
- Headings in order: one `h1` per page. Landmarks: `header`, `nav`, `main`.

## Check before finishing
360, 768 and 1440px wide without sideways page scrolling; light and dark; keyboard only; long names and empty lists; no console errors.

## Search the skill
`python3 /skills/ui-ux-pro-max/scripts/search.py "error field validation" --domain ux -n 3` (domains: `ux`, `style`, `chart`, `icons`; also `--stack react`). This guide decides when they disagree.
