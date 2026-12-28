---
name: Dr. Device
description: Technical repair marketplace UI with restrained clarity and calibrated steel-cobalt blue accents.
colors:
  primary: "#1e63a8"
  primary-hover: "#17528e"
  primary-soft: "#edf4fb"
  bg: "#ffffff"
  surface: "#f6f8fa"
  surface-subtle: "#eef2f6"
  border: "#dbe2ea"
  ink: "#161d26"
  muted: "#536274"
  success: "#1f7a4c"
  warning: "#9a6700"
  danger: "#c23030"
  info: "#1e63a8"
typography:
  headline:
    fontFamily: "Plus Jakarta Sans, system-ui, -apple-system, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Plus Jakarta Sans, system-ui, -apple-system, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Plus Jakarta Sans, system-ui, -apple-system, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "0em"
  label:
    fontFamily: "Plus Jakarta Sans, system-ui, -apple-system, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0em"
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0em"
rounded:
  sm: "6px"
  md: "8px"
  lg: "12px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.bg}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.bg}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
  nav-item-active:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.primary}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
---

# Design System: Dr. Device

## 1. Overview

**Creative North Star: "The Precision Workbench"**

Dr. Device serves customers, repair technicians, supervisors, and administrators operating on real repair orders, certifications, quotes, and payments. The visual system uses a **Restrained** product strategy: pure white working surfaces, a subtly cooled structural neutral layer for navigation chrome, crisp 1px borders, and a single calibrated medium steel-cobalt blue (`oklch(0.49 0.145 248)`) reserved for primary actions, active states, and focus rings.

This system explicitly rejects generic AI/SaaS tropes from `PRODUCT.md`: no neon violet gradients, no glassmorphism cards, no decorative grid backgrounds, no colored side-stripe borders, and no nested cards. Every screen optimizes for legibility in daytime lighting and immediate scannability of status and next actions.

**Key Characteristics:**
- Pure white content canvas (`oklch(1 0 0)`) paired with a cool-neutral navigation rail (`oklch(0.975 0.006 248)`).
- Calibrated medium blue primary (`oklch(0.49 0.145 248)`): authoritative without neon glare or near-black heaviness.
- Fixed `rem` typographic scale (ratio ~1.2) suited to operational dashboards, tables, and forms.
- Tonal layering and crisp borders instead of heavy drop shadows.

## 2. Colors

A restrained cool-neutral architecture anchored by one calibrated steel-cobalt blue (`hue 248`) and semantic status tokens. (Frontmatter holds sRGB hex for Stitch/linter compatibility; CSS custom properties use canonical OKLCH values.)

### Primary
- **Calibrated Cobalt** (`oklch(0.49 0.145 248)` / `#1e63a8`): Primary buttons, active navigation accents, focus outlines, and interactive links. Always paired with pure white text when used as a fill.
- **Deep Cobalt Hover** (`oklch(0.42 0.140 248)` / `#17528e`): Hover and pressed states for primary controls.
- **Cobalt Tint** (`oklch(0.955 0.018 248)` / `#edf4fb`): Soft fill for active sidebar items and subtle informational callouts.

### Neutral
- **Canvas White** (`oklch(1.000 0.000 0)` / `#ffffff`): Main workspace background and primary interactive cards.
- **Workbench Surface** (`oklch(0.975 0.006 248)` / `#f6f8fa`): Sidebar, top navbar, secondary button fills, and table headers.
- **Surface Subtle** (`oklch(0.952 0.009 248)` / `#eef2f6`): Hover states on neutral controls and skeleton placeholders.
- **Structural Border** (`oklch(0.900 0.010 248)` / `#dbe2ea`): 1px dividers, container borders, and form input outlines.
- **Primary Ink** (`oklch(0.190 0.015 248)` / `#161d26`): Body copy and headings (>15:1 contrast on white).
- **Muted Slate** (`oklch(0.460 0.018 248)` / `#536274`): Secondary labels, metadata, and helper copy (>=5.2:1 contrast on white).

### Semantic Status
- **Verified Green** (`oklch(0.49 0.125 152)` / `#1f7a4c`): `APPROVED`, `ACTIVE`, `COMPLETED`, `ACCREDITED`, success toasts.
- **Pending Amber** (`oklch(0.55 0.135 78)` / `#9a6700`): `PENDING`, `NEEDS_REAUTH`, `READY_TO_PAY`, warning toasts.
- **Alert Crimson** (`oklch(0.50 0.165 25)` / `#c23030`): `REJECTED`, `CANCELED`, `REVOKED`, destructive actions, error toasts.

### Named Rules
**The 10% Accent Rule.** Calibrated Cobalt occupies <=10% of any screen—strictly primary CTAs, active navigation, and focus rings—so operational statuses remain immediately legible.

## 3. Typography

**Primary Font:** `Plus Jakarta Sans` (fallback: `system-ui, -apple-system, sans-serif`)
**Mono Font:** `JetBrains Mono` (fallback: `ui-monospace, SFMono-Regular, monospace`)

**Character:** A single clean geometric-humanist sans family carries headings, navigation, controls, and body text consistently across roles; monospace is reserved exclusively for monetary values, order/certification IDs, and technical codes (`tabular-nums`).

### Hierarchy
- **Headline** (600, `1.5rem`, `1.25`, `-0.02em`): Page titles (`h1`) with `text-wrap: balance`.
- **Title** (600, `1.125rem`, `1.35`, `-0.01em`): Section headings and drawer/panel titles (`h2`–`h3`).
- **Body** (400, `0.9375rem`, `1.55`, `0em`): Default prose and descriptions; cap prose width at `65ch–72ch`.
- **Label** (500, `0.8125rem`, `1.4`, `0em`): Form labels, buttons, sidebar items, and status badges.
- **Mono** (500, `0.8125rem`, `1.4`, `0em`): Prices, timestamps, status codes, and technical identifiers.

## 4. Elevation

Surfaces are **flat by default**, using tonal layering (`Canvas White` vs. `Workbench Surface`) and 1px `Structural Border` lines to establish hierarchy. Drop shadows are reserved strictly for floating layers (mobile navigation drawer, dropdown popovers, toast notifications).

### Shadow Vocabulary
- **Floating Layer** (`0 4px 12px oklch(0.19 0.015 248 / 0.08)`): Mobile drawer, popovers, and toast notifications.

### Z-Index Scale
- `sticky`: `10` (top navbar)
- `drawer-backdrop`: `20`
- `drawer`: `30`
- `modal`: `40`
- `toast`: `50`
- `tooltip`: `60`

## 5. Components

All interactive components must implement `default`, `hover`, `focus-visible`, `active`, `disabled`, `loading`, and `error` states, implemented as custom components styled with Tailwind CSS v4 and these tokens.

### Buttons
- **Shape:** Medium radius (`8px`).
- **Primary:** Calibrated Cobalt fill, pure white label, `h-9 px-4`, transitions `150ms ease-out`.
- **Secondary / Outline:** Workbench Surface or Canvas White with `1px solid Structural Border`, Primary Ink text.
- **Ghost / Destructive:** Transparent hover to Surface Subtle; Alert Crimson fill with white text for destructive confirmations.

### Badges & Status Pills
- **Style:** Full-pill (`9999px`) or compact `6px` chip, `Label` typography, semantic soft tint with high-contrast text (never muddy mid-tones).

### Containers & Panels
- **Corner Style:** `12px` (`--radius-lg`) max—never over-rounded `24px+`.
- **Border:** `1px solid Structural Border` on `Canvas White` or `Workbench Surface`. Never combine a 1px border with a wide soft drop shadow.

### Inputs & Forms
- **Style:** `8px` radius, `Canvas White` fill, `1px solid Structural Border`, `40px` height (`h-10`), placeholder contrast >= 4.5:1.
- **Focus:** `2px` ring in Calibrated Cobalt (`focus-visible:outline-2 focus-visible:outline-offset-2`).
- **Error:** Alert Crimson border + inline accessible error text via `aria-describedby`.

### Navigation (App Shell)
- **Desktop:** Persistent `240px` left sidebar (`Workbench Surface`, right `1px` border) + `56px` sticky top navbar (`Canvas White`, bottom `1px` border).
- **Mobile (`< 768px`):** Top navbar with menu trigger opening a native `<dialog>` modal drawer (`showModal()`, `closedby="any"` light-dismiss + backdrop fallback, native Escape close).
- **Active State:** `Cobalt Tint` background + `Calibrated Cobalt` text/icon (no thick colored left stripe).

## 6. Do's and Don'ts

### Do:
- **Do** use Calibrated Cobalt (`oklch(0.49 0.145 248)`) with pure white text on filled primary controls and focus indicators.
- **Do** use skeleton components (`Skeleton`) for loading states instead of centered spinning loaders inside content areas.
- **Do** honor `@media (prefers-reduced-motion: reduce)` across transitions (`150–200ms`) and `ToastContainer`.
- **Do** keep data fetching and role resolution inside custom hooks (`src/hooks/`), passing plain props to `Navbar`, `Sidebar`, and `AppShell`.

### Don't:
- **Don't** use generic AI/SaaS violet gradients, gradient text (`background-clip: text`), glassmorphism cards, or decorative grid backgrounds.
- **Don't** add colored `border-left` / `border-right` stripes (>1px) to cards, alerts, or navigation items.
- **Don't** nest cards inside cards or pair `1px` borders with wide (`>=16px`) drop shadows.
- **Don't** use `border-radius >= 24px` on cards, sections, or inputs, or arbitrary z-index values like `9999`.
