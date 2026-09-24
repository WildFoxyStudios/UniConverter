# Browser Quality Design

## Scope

This local-only delivery adds browser-level regression coverage, safe object-URL lifecycle management, and targeted accessibility safeguards. It does not create GitHub configuration, commit, push, test camera or microphone permissions, or mechanically rewrite every existing page.

## Object URL lifecycle

`src/lib/browser/object-url.ts` exposes an `ObjectUrlController` that owns one current object URL. Calling `replace(file)` revokes the prior URL before creating the next; `clear()` revokes the active URL. `src/hooks/useObjectUrl.ts` wraps that controller for React and clears it on unmount. Shared upload and preview components use this hook for newly introduced preview state; existing pages are migrated only when their lifecycle is straightforward and covered by tests.

## Accessibility

The lint configuration re-enables `jsx-a11y/alt-text`. Shared interactive components receive focused improvements: native labels or `aria-label` values for file inputs, keyboard reachable actions, and status text with live regions. Accessibility checks use Playwright's built-in locator and keyboard APIs, avoiding an extra runtime dependency for a single audit.

## Browser testing

Playwright is installed as a development dependency and configured to start `next dev --webpack` on a local port. Tests cover the home page, navigation to the video trim tool, file upload feedback in the common dropzone, global error UI recovery controls, and response security headers. Browser tests use bundled fixture data and never access camera, microphone, screen sharing, or external URLs.

## Quality gates

`test:e2e` runs Playwright. `verify` keeps unit tests and production build; it gains the E2E step only after the browser binary is installed locally. The README documents `npx playwright install` as a local prerequisite and the separate E2E command.

## Acceptance criteria

- Object URLs created through the new controller are revoked on replacement and cleanup.
- Shared upload interaction is keyboard reachable and announces its state.
- Playwright runs the defined browser flows against a local server.
- The security headers from the first delivery are observable on a browser response.
- No remote service, GitHub configuration, commit, or push is performed.
