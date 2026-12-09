---
name: accessibility
description: Audit and improve accessibility in web interfaces, React components, and Next.js pages.
---

# Accessibility

Target WCAG 2.2 AA where practical.

## Semantic structure
- Use semantic HTML: header, nav, main, section, form, button, and appropriate headings.
- Maintain a logical heading hierarchy.
- Use buttons for actions and links for navigation.
- Associate every form control with a visible label.

## Keyboard and focus
- All interactive elements must work with a keyboard.
- Preserve visible `:focus-visible` styles.
- Ensure dialogs, menus, and popovers have appropriate focus behavior.
- Do not communicate state through color alone.

## Visual accessibility
- Check text contrast (generally 4.5:1 for normal text and 3:1 for large text).
- Support browser zoom and text resizing.
- Respect `prefers-reduced-motion`.
- Provide useful alternative text for meaningful images; use empty alt text for decorative images.

## React/Next.js
- Use accessible names for icon-only controls.
- Apply ARIA only when native HTML semantics are insufficient.
- Keep validation errors programmatically associated with their fields.
- Avoid clickable non-semantic `div` or `span` elements.

## Review output
Report issues by severity, identify the affected component, explain the user impact, and implement the fixes when requested.
