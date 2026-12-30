---
name: Dr. Device
description: Technical repair marketplace UI with crisp modern clarity, airy whitespace, and vibrant cobalt blue accents.
colors:
  primary: "#2162d4"
  primary-hover: "#1a50b5"
  primary-soft: "#eef4ff"
  bg: "#ffffff"
  surface: "#f8fafc"
  surface-subtle: "#f1f5f9"
  border: "#e2e8f0"
  border-strong: "#cbd5e1"
  ink: "#0f172a"
  muted: "#526074"
  success: "#1f7a4c"
  warning: "#9a6700"
  danger: "#c23030"
  info: "#2162d4"
typography:
  hero:
    fontFamily: "Plus Jakarta Sans, system-ui, -apple-system, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.03em"
  display:
    fontFamily: "Plus Jakarta Sans, system-ui, -apple-system, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.025em"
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
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "0em"
  subcopy:
    fontFamily: "Plus Jakarta Sans, system-ui, -apple-system, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "0em"
  caption:
    fontFamily: "Plus Jakarta Sans, system-ui, -apple-system, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.45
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
  sm: "8px"
  md: "10px"
  lg: "14px"
  xl: "16px"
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
    padding: "10px 16px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.bg}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  nav-item-active:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.primary}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
---

# Design System: Dr. Device

## 1. Overview

**Creative North Star: "The Precision Workbench"**

Dr. Device serves customers, repair technicians, supervisors, and administrators operating on real repair orders, certifications, quotes, and payments. The visual system pairs pure white airy canvases, cool crisp structural neutrals, subtle `1px` borders, and a fresh modern cobalt blue (`oklch(0.53 0.175 256)`) reserved for primary actions, active navigation, and focus indicators.

This system explicitly rejects generic AI/SaaS tropes from `PRODUCT.md`: no neon violet gradients, no glassmorphism cards, no decorative grid backgrounds, no colored side-stripe borders, no eyebrows/kickers above headings, and no nested cards. Focused authentication screens omit heavy enclosing boxes and breathe directly on pure white.

**Key Characteristics:**
- Pure white content canvas (`oklch(1 0 0)`) paired with a crisp cool-neutral navigation rail (`oklch(0.985 0.004 256)`).
- Modern cobalt primary (`oklch(0.53 0.175 256)` / `#2162d4`): clear and contemporary without neon glare or violet drift.
- Generous interactive sizing: `h-12` (`48px`) inputs with optional leading icons and `h-10`/`h-12` primary buttons.
- Tonal layering and crisp `1px` borders instead of heavy drop shadows.

## 2. Colors

A restrained cool-neutral architecture anchored by modern cobalt (`hue 256`) and semantic status tokens. (Frontmatter holds sRGB hex for Stitch/linter compatibility; CSS custom properties use canonical OKLCH values.)

### Primary
- **Modern Cobalt** (`oklch(0.53 0.175 256)` / `#2162d4`): Primary buttons, active navigation accents, focus outlines, leading icons on focus, and interactive links. Always paired with pure white text when used as a fill.
- **Cobalt Hover** (`oklch(0.46 0.175 256)` / `#1a50b5`): Hover and pressed states for primary controls.
- **Cobalt Tint** (`oklch(0.96 0.02 256)` / `#eef4ff`): Soft fill for active sidebar items, text selection, and subtle informational callouts.

### Neutral
- **Canvas White** (`oklch(1 0 0)` / `#ffffff`): Main workspace background, auth canvas, and primary cards.
- **Workbench Surface** (`oklch(0.985 0.004 256)` / `#f8fafc`): Sidebar, subtle secondary controls, and table headers.
- **Surface Subtle** (`oklch(0.96 0.007 256)` / `#f1f5f9`): Hover states on neutral controls and skeleton placeholders.
- **Structural Border** (`oklch(0.915 0.008 256)` / `#e2e8f0`): 1px dividers, container borders, and form input outlines.
- **Strong Border** (`oklch(0.84 0.012 256)` / `#cbd5e1`): Hover border for interactive inputs and outlined buttons.
- **Primary Ink** (`oklch(0.18 0.02 256)` / `#0f172a`): Body copy and headings (>16:1 contrast on white).
- **Muted Slate** (`oklch(0.48 0.018 256)` / `#526074`): Secondary labels, placeholders, metadata, and helper copy (>=5.2:1 contrast on white).

### Semantic Status
- **Verified Green** (`oklch(0.49 0.125 152)` / `#1f7a4c`): `APPROVED`, `ACTIVE`, `COMPLETED`, `ACCREDITED`, success toasts.
- **Pending Amber** (`oklch(0.55 0.135 78)` / `#9a6700`): `PENDING`, `NEEDS_REAUTH`, `READY_TO_PAY`, warning toasts.
- **Alert Crimson** (`oklch(0.50 0.165 25)` / `#c23030`): `REJECTED`, `CANCELED`, `REVOKED`, destructive actions, error toasts.

### Named Rules
**The 10% Accent Rule.** Modern Cobalt occupies <=10% of any screen—strictly primary CTAs, active navigation, focused input icons, links, and focus rings—so operational statuses remain immediately legible.

## 3. Typography

**Primary Font:** `Plus Jakarta Sans` (fallback: `system-ui, -apple-system, sans-serif`)
**Mono Font:** `JetBrains Mono` (fallback: `ui-monospace, SFMono-Regular, monospace`)

**Character:** A single clean geometric-humanist sans carries headings, navigation, controls, and body copy consistently; monospace is reserved strictly for monetary values, order/certification IDs, step counters, and technical codes (`tabular-nums`).

### Hierarchy
- **Hero** (700, `2.25rem`, `1.15`, `-0.03em`): Landing hero headline on desktop.
- **Display** (700, `1.875rem`, `1.2`, `-0.025em`): Focused auth page titles (`h1`).
- **Headline** (600, `1.5rem`, `1.25`, `-0.02em`): Operational page titles (`h1`) with `text-wrap: balance`.
- **Title** (600, `1.125rem`, `1.35`, `-0.01em`): Section headings and drawer/panel titles (`h2`–`h3`).
- **Body** (400, `1rem`, `1.55`, `0em`): Default prose and form inputs (prevents iOS auto-zoom).
- **Subcopy** (400, `0.9375rem`, `1.55`, `0em`): Auth subtitles, card descriptions, and primary CTA labels.
- **Caption** (500, `0.875rem`, `1.45`, `0em`): Form labels, sidebar links, alerts, and toast notifications.
- **Label** (500, `0.8125rem`, `1.4`, `0em`): Compact buttons, badges, and section labels.
- **Mono** (500, `0.8125rem`, `1.4`, `0em`): Prices, timestamps, step numbers, status codes, and technical identifiers.

## 4. Elevation

Surfaces are **flat by default**, using airy whitespace, tonal layering (`Canvas White` vs. `Workbench Surface`), and crisp `1px` `Structural Border` lines. Drop shadows are reserved strictly for floating layers (mobile navigation drawer, dropdown popovers, toast notifications).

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

All interactive components implement `default`, `hover`, `focus-visible`, `active`, `disabled`, `loading`, and `error` states, built as custom components styled with Tailwind CSS v4 and these tokens.

### Buttons
- **Shape:** Modern radius (`10px`).
- **Primary:** Modern Cobalt fill, pure white label, `font-semibold`, `h-10` default / `h-12` large CTA / `h-9` compact navbar action, `150ms ease-out`, subtle tactile press scale (`motion-safe:active:scale-[0.99]`).
- **Secondary / Outline:** Workbench Surface or Canvas White with `1px solid Structural Border` transitioning to `Strong Border` on hover.
- **Ghost / Destructive:** Transparent hover to Surface Subtle; Alert Crimson fill with white text for destructive confirmations.

### Badges & Status Pills
- **Style:** Full-pill (`9999px`), `Label` typography, semantic soft tint with high-contrast text.

### Containers & Panels
- **Corner Style:** `14px` (`--radius-lg`) to `16px` (`--radius-xl`) max—never over-rounded `24px+`.
- **Border:** `1px solid Structural Border` on `Canvas White` or `Workbench Surface`. Never combine a 1px border with a wide soft drop shadow.
- **Focused Auth Flows:** Borderless centered layout on pure `Canvas White` (`max-w-[420px]` for login/recovery, `max-w-[480px]` for registration) with generous vertical breathing room.

### Inputs & Forms
- **Style:** `10px` radius, `Canvas White` fill, `1px solid Structural Border`, `48px` height (`h-12`), `1rem` font size, optional leading Lucide icon that highlights in Modern Cobalt on `:focus-within`, placeholder contrast >= 4.5:1.
- **Focus:** `2px` ring in Modern Cobalt (`focus-visible:outline-2 focus-visible:outline-offset-2`).
- **Error:** Alert Crimson border + inline accessible error text with leading `AlertCircle` icon via `aria-describedby`.

### Navigation (App Shell)
- **Desktop:** Persistent `256px` left sidebar (`Workbench Surface`, right `1px` border, route icons) + `64px` sticky top navbar (`Canvas White`, bottom `1px` border).
- **Mobile (`< 768px`):** Top navbar with menu trigger opening a native `<dialog>` modal drawer (`showModal()`, `closedby="any"` light-dismiss + backdrop fallback, native Escape close).
- **Active State:** `Cobalt Tint` background + `Modern Cobalt` text/icon (no thick colored left stripe).

## 6. Do's and Don'ts

### Do:
- **Do** use Modern Cobalt (`oklch(0.53 0.175 256)`) with pure white text on filled primary controls and focus indicators.
- **Do** use skeleton components (`Skeleton`) for loading states instead of centered spinning loaders inside content areas.
- **Do** honor `@media (prefers-reduced-motion: reduce)` across transitions (`150–200ms`), press scales, and `ToastContainer`.
- **Do** keep data fetching and role resolution inside custom hooks (`src/hooks/`), passing plain props to `Navbar`, `Sidebar`, and `AppShell`.

### Don't:
- **Don't** use generic AI/SaaS violet gradients, gradient text (`background-clip: text`), glassmorphism cards, or decorative grid backgrounds.
- **Don't** add colored `border-left` / `border-right` stripes (>1px) to cards, alerts, or navigation items, or eyebrows/kickers above headings.
- **Don't** nest cards inside cards or pair `1px` borders with wide (`>=16px`) drop shadows.
- **Don't** use `border-radius >= 24px` on cards, sections, or inputs, or arbitrary z-index values like `9999`.
