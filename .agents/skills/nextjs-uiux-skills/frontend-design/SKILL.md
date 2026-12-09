---
name: frontend-design
description: Design and implement distinctive, production-quality web interfaces for Next.js applications. Use when creating or restyling pages, layouts, and components.
---

# Frontend Design

## Workflow
1. Understand the page's purpose, primary user, key task, and existing project constraints.
2. Inspect the current app, routes, components, styles, and installed UI libraries before changing anything.
3. Choose one coherent visual direction. Explain it briefly in design tokens or implementation notes.
4. Define hierarchy: primary action, supporting actions, content groups, and navigation.
5. Implement the actual working interface—not a static mockup—using the project's existing stack.
6. Verify responsive states and interaction states.

## Design standards
- Avoid generic template-like layouts, excessive gradients, oversized empty hero areas, and unnecessary glass effects.
- Use deliberate typography, spacing, alignment, and restrained color.
- Prefer real product context and meaningful content over filler text.
- Use consistent design tokens for color, radius, spacing, shadows, and typography.
- Use icons from the project's installed icon library; do not use emoji as interface icons.
- Keep components composable and maintainable.

## Next.js rules
- Follow the repository's App Router or Pages Router convention; do not introduce a second architecture.
- Use Server Components by default. Add `use client` only for required client-side interaction.
- Preserve existing routing, data fetching, authentication, and API behavior.
- Use existing components and dependencies before adding new packages.
- Handle loading, empty, error, success, disabled, and hover/focus states where relevant.

## Completion checklist
- The page serves its intended task clearly.
- Layout is responsive at mobile, tablet, and desktop widths.
- No broken links, placeholder controls, or avoidable console errors.
- Existing functionality remains intact.
