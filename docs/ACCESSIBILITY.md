# Accessibility Statement

The **Academic Registration Portal (Y24 Batch)** aims to be usable by all students, faculty, and administrators across mobile, tablet, and desktop devices.

## Current Accessibility Status

### Verified in Implementation
- **Responsive Layout:** Styled with Tailwind CSS `v4.0` and custom CSS (`src/app/(frontend)/styles.css`) so student and admin workflows adapt across phone, tablet, and desktop viewports.
- **Alternative Text:** Brand logos and key images include descriptive `alt` attributes (e.g., `alt="KLEF University Logo"`).
- **Semantic Structure:** Pages use structured headings, HTML tables, and form controls.

### Partially Supported / Not Yet Verified
- **Screen Reader & ARIA Audit:** Full screen-reader testing (NVDA / VoiceOver) across all interactive modals and custom preference selectors has not been formally completed.
- **Reduced Motion (`prefers-reduced-motion`):** Not systematically audited across all CSS transitions.
- **WCAG 2.1 AA Compliance:** Formal automated and manual WCAG 2.1 AA compliance testing has **not** been performed yet, so full WCAG conformance is not claimed.

## Testing Procedures

Contributors can check accessibility locally using:
- Browser DevTools **Lighthouse** Accessibility audit
- Keyboard-only navigation (`Tab`, `Shift+Tab`, `Enter`, `Escape`) through login, course selection, and modals

## Feedback

If you encounter any accessibility barriers while using the portal, please contact **Bhaanugali@gmail.com** or **2400030952@kluniversity.in** so we can address them.
