# Design

[← README](../README.md) · See also: [Logic](LOGIC.md) · [Accessibility](ACCESSIBILITY.md) · [Contributing](CONTRIBUTING.md)

How the portal looks and behaves, so new parts match the existing ones.

## Principles

1. **Calm and official.** Warm cream paper, a dark navy header, one amber accent. It should feel like a university document, not an advertisement.
2. **One task per page,** in the order a student works: overview → cluster → courses → lecturers → check.
3. **Status at a glance.** Every bucket and course says *Selection needed*, *Pending* or *Complete*.
4. **Nothing is lost.** Choices save by themselves, and dangerous actions ask first.
5. **Every screen.** The same design on a 320 px phone and a 4K monitor.

## Colour

| Role | Colour | Used for |
| --- | --- | --- |
| Page background | `#fdf8ee` cream | Behind everything (`--wash`) |
| Cards | `#ffffff` | Panels, tables, dialogs |
| Soft fill | `#fbf3e2`, `#fefce8` | Selected rows, notes, table headers |
| Header | `#24344d` navy, slightly see-through | Top bar of every page |
| Text | `#0f172a`, `#1e293b` | Headings and body |
| Quiet text | `#64748b` | Descriptions, labels, hints |
| Lines | `#e2e8f0`, `#cbd5e1`, `#ebdcc5` | Card and table borders; the last one on cream |
| **Accent** | `#d97706` amber, `#b45309` darker | Main buttons, the active menu item, focus rings, chosen items |
| Accent fill | `#fef3c7`, `#fde68a` | Highlighted option, chips |
| Link and info | `#2563eb` blue | Links, info notes, active menu text |
| Success | Green (`emerald-600`/`700`) | *Complete*, ticked password rules |
| Danger | `#dc2626` red on `#fef2f2` | Reset and delete actions, errors |

Colours are named in `:root` at the top of `src/app/(frontend)/styles.css`. Several older sets of names exist side by side (`--subject-*`, `--brand-*`, `--surface-*`); new code can use Tailwind colours from the same family, such as `amber-600` or `slate-500`.

## Type

| Use | Intended font | Size |
| --- | --- | --- |
| Body, labels, buttons | **DM Sans** | 13–14 px; labels 11–12 px, often capitals with letter-spacing |
| Large headings (sign-in, admin titles) | **Newsreader**, a serif | 24–78 px |
| Page titles in the student portal | DM Sans, bold | 24 px |
| Codes and IDs (`24CS3105`, `KLEF1027`) | Monospace | 10–12 px |

> **Known issue:** DM Sans and Newsreader are requested with `@import url(...)` at the top of `styles.css`, but the build drops that line, so **neither font is ever loaded**. On the live site, headings are drawn in **Times** (Times New Roman on Windows) and everything else in the system font (San Francisco, Segoe UI or Roboto). Inter and Cormorant Garamond *are* loaded through `next/font` in `layout.jsx` but are hardly used. Loading DM Sans and Newsreader through `next/font` would show the intended design, and would visibly change every page.

## Spacing and shape

| | Value |
| --- | --- |
| Page padding | 24 px top, 36 px sides on desktop; 16 px on phones |
| Content width | Up to about 1,480 px, centred |
| Card padding | 22–28 px desktop, 16–18 px phone |
| Corners | 6 px buttons and fields · 8–12 px cards · 14 px dialogs · round pills |
| Shadows | Faint (`0 1px 3px`), stronger only for dialogs and dropdown lists |

## Layout

```text
┌──────────────────────────────────────────────────────────┐
│ Logo + KLEF        Academic Registration Portal   ID  ⇥  │  header (navy)
├──────────────────────────────────────────────────────────┤
│ Overview  Cluster  Courses  Faculty Prefs  Directory  …  │  menu (white)
├──────────────────────────────────────────────────────────┤
│ Page title                                       Action  │
│ Description                                              │
│ ┌──────────────┐ ┌────────────────────────────────────┐  │
│ │ list / steps │ │ main card                          │  │  content (cream)
│ └──────────────┘ └────────────────────────────────────┘  │
├──────────────────────────────────────────────────────────┤
│ KLEF          Designed & Developed by GBS     Portal · CSE-2 │  footer
└──────────────────────────────────────────────────────────┘
```

The sign-in page is split 60/40: the portal's name on the left, the form on the right. On small screens only the form remains, with the KLEF logo above it.

### Screen sizes

| Width | Change |
| --- | --- |
| ≤ 640 px | Phone: one column, stacked footer, overview figures 2 by 2, tables 820 px wide inside a sideways scroll |
| ≤ 768 px | Header shows only the logo and icons; admin filters stack |
| ≤ 900 px | Course and lecturer lists stack above the main card; sign-in shows only the form |
| ≤ 960 px | **Menu button** instead of the menu bar |
| 961–1080 px | Menu bar with smaller gaps |
| ≤ 1000 px | *My Preference* table scrolls sideways |
| ≥ 2200 px | Everything 25% larger |
| ≥ 3000 px and ≥ 1300 px tall | Everything 75% larger |
| Height ≤ 760 px | Sign-in page uses less vertical space |

Rules for screen sizes live in `styles/platform-responsive.css`, which loads last. The page itself never scrolls sideways; wide tables scroll inside their own box. Up/down scroll bars are hidden everywhere, and sideways bars are kept on tables as a hint that there is more.

## Components

| Part | File | Notes |
| --- | --- | --- |
| Main button | `.primary-btn` | Amber, white text. One per area. |
| Second button | `.secondary-btn` | White with a border |
| Reset pill | `.reset-action-pill` | Red text on pale red, rounded |
| Dropdown | `components/common/Select.jsx` | **Use instead of `<select>`.** Same props as `<select>`. Its list opens in a white panel with a cream border; the highlighted option is pale amber and the chosen one amber with a tick. Opens upwards when there is no room below. |
| Tick box | Global style in `styles/portal-shell.css` | 18 px, amber when ticked |
| Password field | `components/common/PasswordInput.jsx` | *Show*/*Hide* inside the field |
| Password rules | `components/common/PasswordRules.jsx` | ○ grey → ✓ green while typing |
| Dialog | `components/common/OverlayPortal.jsx` and `.admin-confirm-dialog` | Blurred dark backdrop, white card, icon, title, explanation, summary box, buttons on the right. The middle scrolls on short screens. |
| Page title | `components/common/PageHeading.jsx` | Title, description and an optional action on the right |
| Status pill | `.status-pill`, `.badge-*` | *Complete* green, *Pending* amber, *Action required* grey |
| Message | `.admin-feedback-banner`, `.form-feedback-pill` | Green for success, red for errors; gone after 7 seconds |
| Code chip | `.bucket-code-pill`, `.subject-code-tag` | Monospace on pale amber |

Icons come from [Lucide](https://lucide.dev), at 13–18 px.

## Motion

| Movement | Duration |
| --- | --- |
| Hover and focus | 120–160 ms |
| Page change (fade and rise) | 220 ms |
| Dialogs and drawers | 280–300 ms |

Easing is a gentle ease-out (`cubic-bezier(0.16, 1, 0.3, 1)`). When the device asks for reduced motion, movement is switched off.

## Printed and downloaded

| Output | Design |
| --- | --- |
| Faculty Directory PDF | A4 portrait: amber band, cream header with the CSE-2 logo, striped table |
| My Preference PNG | The table as on screen, at twice the resolution, with the CSE-2 logo above it. The logo is added only for the download. |
| Link preview | CSE-2 logo on white, 1200 × 630 |

## Writing

- Short, plain sentences. Say what happened and what to do next: *"No student has the ID 1111111111."*
- Button labels say the action: *Save Record*, *Confirm Reset*, *Download PNG*.
- Titles in Title Case; labels in capitals; messages in sentence case.
- Never blame the user, and never show technical errors. Those go to the server log.

## Adding something new

1. Start from the components above, not a new style.
2. Use Tailwind classes for new parts, and the colours above.
3. Check 360, 768, 1024, 1366 and 1920 px, and a phone held sideways.
4. Check it with the keyboard alone.
