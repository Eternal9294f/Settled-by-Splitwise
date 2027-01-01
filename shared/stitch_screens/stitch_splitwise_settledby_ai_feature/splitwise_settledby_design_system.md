---
name: "Splitwise SettledBy"
description: "iOS light-mode design system for Splitwise's native AI settlement brief feature, SettledBy."
---

## Overview

Splitwise SettledBy is a native iOS mobile experience designed for high-trust, zero-awkwardness group expense settlement. The interface uses a crisp pure-white canvas, subtle cool-gray surface cards, and hairline dividers to keep dense financial math scannable. Brand-signature Teal signals positive balances and primary creation actions, Orange signals owed balances and settlement actions, and Purple introduces AI-assisted parsing, ambiguity resolution, and brief generation without disrupting Splitwise's familiar iOS rhythm.

## Colors

The palette pairs Splitwise's signature light-mode neutrality with three clear semantic accents:

- **Teal (`splitwise-teal` / `primary`):** Signals money owed to you, positive confirmations, and primary creation actions like "Add expense" and "Copy Brief". Uses `primary` (`#00876D`) for accessible text and filled buttons, and `splitwise-teal` (`#1CC29F`) for brand accents and tab indicators.
- **Orange (`splitwise-orange` / `tertiary`):** Signals money you owe or borrowed, and the "Settle up" action. Uses `splitwise-orange-text` (`#D4470F`) for accessible text on white.
- **Purple (`splitwise-purple` / `secondary`):** Reserved exclusively for the AI-powered SettledBy feature—the "SettledBy" action pill, "Generate" and "Confirm" buttons, and `purple-tint` (`#F5F3FF`) helper banners.
- **Amber (`amber-tint` / `amber-text`):** Highlights parsed ambiguities requiring user confirmation before generating the final brief.

```yaml
colors:
  splitwise-teal: "#1CC29F"
  splitwise-teal-text: "#00856C"
  splitwise-orange: "#FF652F"
  splitwise-orange-text: "#D1460F"
  splitwise-purple: "#7C5DFA"
  splitwise-purple-text: "#613EDE"
  purple-tint: "#F5F3FF"
  purple-border: "#DDD6FE"
  teal-tint: "#ECFDF5"
  teal-border: "#A7F3D0"
  amber-tint: "#FFFBEB"
  amber-border: "#FDE68A"
  amber-text: "#92400E"
  surface-card: "#F6F7F9"
  divider: "#E5E7EB"
  on-surface-muted: "#6B7280"
  on-surface-subtle: "#9CA3AF"
  light:
    primary: "#00856C"
    on-primary: "#FFFFFF"
    secondary: "#613EDE"
    on-secondary: "#FFFFFF"
    surface: "#FFFFFF"
    on-surface: "#111827"
```

## Typography

A single clean geometric sans-serif family (**Inter**, substituting for iOS SF Pro) handles all UI copy, paired with `tabular-nums` on every currency figure (`₹`), date, and balance so columns align vertically.

```yaml
typography:
  headline-lg:
    fontFamily: "Inter"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.3px
  headline-md:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.1px
  title-sm:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.1px
```

## Layout & Spacing

Designed for a 390x844px iOS mobile viewport. Content uses a single-column vertical stack with `16px` (`gutter-md`) horizontal page margins and `12px` (`gutter-sm`) vertical gaps between list rows and cards. Persistent-shell screens (Groups List, Group Detail, Updated Group Detail) reserve bottom clearance for the 4-tab iOS navigation bar and the floating "Add expense" pill.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  page-margin: 16px
```

## Elevation & Depth

Flat, hairline-separated hierarchy. Cards and grouped rows rely on `#F6F7F9` surface contrast and `1px` `#E5E7EB` borders rather than heavy drop shadows. Only the floating "Add expense" pill button and the horizontal action pills use a subtle, soft ambient shadow (`0 2px 8px rgba(17, 24, 39, 0.08)`) to lift above scrolling expense rows.

## Shapes

Crisp iOS-native corner radii: `8px` (`DEFAULT`) for expense category icon boxes and small outline buttons, `12px` (`md`) for group thumbnails, ambiguity cards, and summary containers, and `9999px` (`full`) for action pills, toggle chips, and primary modal CTAs.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel immediate and native to iOS: button presses and toggle chip selections respond in `120ms`, while modal sheets and accordion expansions settle in `220ms` with a smooth decelerating curve.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

Copy is factual, concise, and zero-awkwardness. Balances use Splitwise's direct phrasing ("Rahul owes you ₹1,650", "you lent ₹1,600", "you borrowed ₹1,500"). SettledBy outputs neutral, verifiable math and ready-to-copy WhatsApp summaries without guilt-tripping or automated reminders. All Indian Rupee (`₹`) amounts use standard Indian comma formatting (`₹2,450`, `₹1,250`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **List** → `@components/list.html` — `list-single`, `list-two-line`, `list-leading-icon`, `list-trailing-action`, `list-interactive`, `list-interactive-2`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
