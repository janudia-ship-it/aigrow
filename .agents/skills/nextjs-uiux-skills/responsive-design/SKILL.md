---
name: responsive-design
description: Build and verify responsive, mobile-first layouts and interactions in React and Next.js applications.
---

# Responsive Design

## Principles
- Start with a usable narrow-screen layout, then enhance for wider screens.
- Use fluid sizing, CSS Grid, Flexbox, and content-driven breakpoints.
- Avoid fixed page widths and viewport assumptions.
- Prevent horizontal overflow, clipped content, and overlapping controls.
- Keep touch targets comfortably usable; aim for approximately 44 by 44 CSS pixels.
- Do not hide essential actions or information on mobile.

## Review widths
Check at approximately:
- 360–390 px: small mobile
- 768 px: tablet
- 1024 px: compact desktop
- 1440 px: wide desktop

## Common patterns
- Navigation: collapse gracefully; maintain accessible menu controls.
- Tables: use responsive columns, horizontal scrolling only when justified, or a mobile card representation.
- Forms: stack fields on narrow screens; keep labels and errors visible.
- Dialogs: fit within viewport height and support scrolling.
- Cards: adapt grid columns without creating awkward gaps.

## Verification
Inspect each breakpoint for:
- Overflow and clipping
- Readable text and line lengths
- Correct spacing and hierarchy
- Reachable actions
- Keyboard focus and menu behavior
