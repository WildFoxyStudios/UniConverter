# Browser Quality Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add locally runnable browser regression tests, safe object URL ownership, and accessible shared file-upload interaction.

**Architecture:** A small framework-independent controller owns one object URL and a React hook disposes it on unmount. SmartDropzone becomes keyboard-operable without changing its file callback API. Playwright uses a local Webpack-backed Next development server and bundled text fixtures.

**Tech Stack:** Next.js 16.3.6, React 19, TypeScript, Vitest, Playwright.

## Global Constraints

- Work only in the local repository; do not create or modify `.github/`, commit, push, or use remote services.
- Do not automate camera, microphone, screen-share, or third-party network access.
- Add behavior tests before production implementation.
- Preserve unrelated uncommitted changes.

---

### Task 1: Add deterministic object URL ownership

**Files:**
- Create: `src/lib/browser/object-url.ts`
- Create: `tests/object-url.test.ts`
- Create: `src/hooks/useObjectUrl.ts`

**Interfaces:**
- Produces `ObjectUrlController` with `replace(blob: Blob): string`, `clear(): void`, and `current: string | null`.
- Produces `useObjectUrl(): { url: string | null; replace(blob: Blob): string; clear(): void }`.

- [ ] **Step 1: Write the failing controller test**

```ts
it('revokes the previous URL before replacing it and when cleared', () => {
  const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValueOnce('blob:first').mockReturnValueOnce('blob:second');
  const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL');
  const controller = new ObjectUrlController();
  controller.replace(new Blob(['first']));
  controller.replace(new Blob(['second']));
  controller.clear();
  expect(revokeObjectURL).toHaveBeenNthCalledWith(1, 'blob:first');
  expect(revokeObjectURL).toHaveBeenNthCalledWith(2, 'blob:second');
  expect(createObjectURL).toHaveBeenCalledTimes(2);
});
```

- [ ] **Step 2: Verify red**

Run: `npm test -- tests/object-url.test.ts`

Expected: FAIL because the module does not exist.

- [ ] **Step 3: Implement minimal controller and hook**

```ts
export class ObjectUrlController {
  current: string | null = null;
  replace(blob: Blob) { this.clear(); return (this.current = URL.createObjectURL(blob)); }
  clear() { if (this.current) URL.revokeObjectURL(this.current); this.current = null; }
}
```

The hook creates one controller with `useRef`, exposes stable callbacks with `useCallback`, and calls `clear` from a cleanup-only `useEffect`.

- [ ] **Step 4: Verify green**

Run: `npm test -- tests/object-url.test.ts`

Expected: PASS.

### Task 2: Make SmartDropzone keyboard-accessible

**Files:**
- Modify: `src/components/shared/SmartDropzone.tsx`
- Create: `tests/smart-dropzone.test.ts`

**Interfaces:**
- Preserves existing `SmartDropzoneProps` callback signatures.
- Produces a keyboard-focusable upload trigger with `aria-label`, `role="button"`, `tabIndex={0}`, and Enter/Space activation.

- [ ] **Step 1: Write a source contract test**

```ts
it('exposes keyboard upload semantics', () => {
  const source = fs.readFileSync(path.resolve(__dirname, '../src/components/shared/SmartDropzone.tsx'), 'utf8');
  expect(source).toContain('role="button"');
  expect(source).toContain('onKeyDown={onKeyDown}');
  expect(source).toContain('aria-label={displayTitle}');
});
```

- [ ] **Step 2: Verify red**

Run: `npm test -- tests/smart-dropzone.test.ts`

Expected: FAIL because the root drop target has no keyboard semantics.

- [ ] **Step 3: Implement interaction semantics**

Add `onKeyDown` that prevents default and triggers `fileInputRef.current?.click()` for Enter or Space. Add `role`, `tabIndex`, `aria-label`, and an `aria-live="polite"` status element describing drag state or detected filename. Keep the inner visual button non-interactive.

- [ ] **Step 4: Verify green**

Run: `npm test -- tests/smart-dropzone.test.ts`

Expected: PASS.

### Task 3: Install and configure local browser tests

**Files:**
- Modify: `package.json`
- Create: `playwright.config.ts`
- Create: `e2e/app.spec.ts`
- Modify: `README.md`

**Interfaces:**
- Produces `npm run test:e2e` running `playwright test`.
- Produces a web server command `npm run dev -- --webpack --port 3100` for Playwright.

- [ ] **Step 1: Add test command contract**

```ts
it('provides the browser test command', () => {
  expect(packageJson.scripts['test:e2e']).toBe('playwright test');
});
```

- [ ] **Step 2: Verify red**

Run: `npm test -- tests/project-quality.test.ts`

Expected: FAIL because `test:e2e` is missing.

- [ ] **Step 3: Install and configure**

Run: `npm install --save-dev @playwright/test`

Create `playwright.config.ts` with `testDir: './e2e'`, base URL `http://127.0.0.1:3100`, Chromium, and `webServer.command: 'npm run dev -- --webpack --port 3100'`. Add the `test:e2e` script and README instructions for `npx playwright install chromium`.

- [ ] **Step 4: Add browser tests**

`e2e/app.spec.ts` must assert the home heading is visible, a video-tool link navigates to `/video/trim`, the home upload input accepts a generated `note.txt` fixture, the drop target can be focused by keyboard, and the root response contains `X-Content-Type-Options: nosniff` and `X-Frame-Options: DENY`.

- [ ] **Step 5: Verify browser tests**

Run: `npm run test:e2e`

Expected: PASS after Chromium has been installed locally.

### Task 4: Run local release checks

**Files:**
- Modify only files identified by test failures in Tasks 1-3.

- [ ] **Step 1: Run static checks**

Run: `npm run lint && npm test && npm run build -- --webpack`

Expected: lint exits without errors, all Vitest tests pass, and the production build generates the application routes.

- [ ] **Step 2: Review local diff**

Run: `git diff --check && git status --short`

Expected: no whitespace errors. Do not stage, commit, push, or modify `.github/`.
