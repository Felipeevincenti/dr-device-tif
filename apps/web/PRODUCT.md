# Product

## Register

product

## Platform

web

## Users

Four distinct operational roles share one web application:
- **Customer (`CUSTOMER`)**: people with broken electronic devices looking to publish a clear repair request with photos, compare technician quotes and ratings, pay once the work is complete, and leave a review. Often accessing from mobile or desktop in a stressful, practical moment.
- **Technician (`TECHNICIAN`)**: specialized repair professionals who upload certifications, connect their Mercado Pago payout account, browse open orders in their approved categories, submit/manage quotes, and advance repair status (`IN_PROGRESS` -> `WORKING` -> `READY_TO_PAY`).
- **Supervisor (`SUPERVISOR`)**: domain reviewers inspecting technician certifications and attachments to approve or reject them with structured notes.
- **Administrator (`ADMINISTRATOR`)**: platform operators managing user roles, categories, payout account oversight, payments, and historical audit logs (`history_*`).

A single account can hold multiple roles simultaneously (for example `CUSTOMER` and `TECHNICIAN`), so the shell must combine role capabilities cleanly without duplicate navigation items.

## Product Purpose

Dr. Device is a repair marketplace that replaces in-person quote hunting with a transparent, end-to-end digital workflow: repair request publication, verified technician certification, competitive quoting, protected post-repair payment, and earned reputation. Success means every role sees exactly the next actionable step with zero ambiguity about order status, money, or eligibility.

## Brand Personality

Precise, transparent, trustworthy. The interface should feel like a well-organized diagnostic workbench and service ledger: calm, crisp, legible, and built for real operational decisions rather than marketing spectacle.

## Anti-references

- Generic AI/SaaS dashboards with neon violet gradients, glassmorphism cards, decorative grid overlays, or floating multi-color KPI hero tiles.
- Over-decorated marketing aesthetics (giant display fonts in navigation/buttons, side-stripe colored card borders, nested cards, gratuitous entrance animations).
- Dark-by-default developer console styling that lowers daytime readability for non-technical customers.

## Design Principles

1. **Clarity over ornament**: every visual element earns its place by communicating state, hierarchy, or an action.
2. **Role-aware simplicity**: navigation adapts cleanly to the user's active roles without hiding core workflows behind nested menus.
3. **State-rich honesty**: loading skeletons, explicit empty states, validation errors, and status badges reflect real backend transitions (`SEARCHING`, `PENDING`, `IN_PROGRESS`, `WORKING`, `READY_TO_PAY`, `COMPLETED`).
4. **Earned familiarity**: standard form controls, predictable tables/lists, and consistent button/focus affordances across every screen.

## Accessibility & Inclusion

- Target **WCAG 2.1 AA** contrast (>= 4.5:1 for normal text and placeholders, >= 3:1 for large text and UI controls; >= 7:1 for primary body ink on white).
- Full keyboard navigation: visible focus rings (`:focus-visible`), semantic landmarks (`header`, `nav`, `main`), and a skip-to-content link.
- Mandatory `@media (prefers-reduced-motion: reduce)` support on all transitions and toast notifications.
- Clear neutral Spanish copy (`lang="es"`) avoiding technical jargon for customers.
