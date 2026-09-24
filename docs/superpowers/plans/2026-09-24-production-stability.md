# Production Stability Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the current local UniConverter tree release-buildable and add locally verifiable metadata, resilience, security, quality, and documentation safeguards.

**Architecture:** Keep `src/lib/seo.ts` as the registry-backed source of SEO data. Add a small server component for JSON-LD serialization, root App Router conventions for error and loading states, and static security headers in `next.config.ts`. Tests exercise exported deterministic helpers and configuration declarations; `verify` composes the existing local gates.

**Tech Stack:** Next.js 16.3.6 App Router, React 19, TypeScript 5.9, Vitest 4, ESLint 9.

## Global Constraints

- Work only in `/Users/yami/Documents/all-in-one`; do not create or modify `.github/`.
- Do not commit, push, create a pull request, or perform remote operations.
- Preserve unrelated uncommitted changes.
- Every behavior change starts with a failing Vitest test.
- `npm run lint`, `npm test`, and `npm run build` must pass before completion.

---

### Task 1: Repair registry-backed tool metadata

**Files:**
- Modify: `src/app/converters/background-remover/layout.tsx`
- Modify: `src/app/converters/watermark-remover/layout.tsx`
- Modify: `src/app/video/chroma-key/layout.tsx`
- Modify: `tests/seo.test.ts`

**Interfaces:**
- Consumes: `generateToolMetadata(toolId: string): Metadata` from `src/lib/seo.ts`.
- Produces: valid static `metadata` exports for the three route layouts.

- [ ] **Step 1: Add the regression test**

```ts
it.each([
  ['src/app/converters/background-remover/layout.tsx', 'background-remover'],
  ['src/app/converters/watermark-remover/layout.tsx', 'watermark-remover'],
  ['src/app/video/chroma-key/layout.tsx', 'video-chroma-key'],
])('uses the registry id for %s', (file, toolId) => {
  const source = fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');
  expect(source).toContain(`generateToolMetadata('${toolId}')`);
});
```

- [ ] **Step 2: Verify the test fails**

Run: `npm test -- tests/seo.test.ts`

Expected: FAIL because each layout currently calls `generateToolMetadata` with an object rather than its registry id.

- [ ] **Step 3: Replace stale inline metadata objects**

In each layout, replace the `generateToolMetadata({ ... })` call with the matching registry id:

```ts
export const metadata: Metadata = generateToolMetadata('background-remover');
```

Use `watermark-remover` and `video-chroma-key`; these exact ids are defined in `src/lib/tools-registry.ts`.

- [ ] **Step 4: Verify metadata tests pass**

Run: `npm test -- tests/seo.test.ts`

Expected: PASS.

### Task 2: Make structured-data serialization reusable and safe

**Files:**
- Create: `src/components/seo/JsonLd.tsx`
- Modify: `src/app/layout.tsx`
- Modify: `src/app/video/layout.tsx`
- Modify: `src/app/audio/layout.tsx`
- Modify: `src/app/pdf/layout.tsx`
- Modify: `src/app/converters/layout.tsx`
- Modify: `src/app/utilities/layout.tsx`
- Modify: `tests/seo.test.ts`

**Interfaces:**
- Consumes: JSON-compatible schema objects from `generateRootJsonLd` and `generateCategoryJsonLd`.
- Produces: `serializeJsonLd(schema: unknown): string` and `JsonLd({ schema }: { schema: unknown })`.

- [ ] **Step 1: Add serialization tests**

```ts
import { serializeJsonLd } from '@/components/seo/JsonLd';

it('escapes HTML-significant characters in JSON-LD values', () => {
  expect(serializeJsonLd({ name: '<script>&' })).toContain('\\u003cscript\\u003e\\u0026');
});
```

- [ ] **Step 2: Verify the test fails**

Run: `npm test -- tests/seo.test.ts`

Expected: FAIL because `@/components/seo/JsonLd` does not exist.

- [ ] **Step 3: Implement the serializer and component**

```tsx
export function serializeJsonLd(schema: unknown): string {
  return JSON.stringify(schema)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

export function JsonLd({ schema }: { schema: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }} />;
}
```

Replace each matching layout's `application/ld+json` script tags with `<JsonLd schema={...} />`; keep the same schemas and conditional category rendering.

- [ ] **Step 4: Verify SEO tests pass**

Run: `npm test -- tests/seo.test.ts`

Expected: PASS.

### Task 3: Add global recovery and loading interfaces

**Files:**
- Create: `src/app/error.tsx`
- Create: `src/app/loading.tsx`
- Create: `tests/app-shell.test.ts`

**Interfaces:**
- Consumes: Next App Router error boundary props `{ error: Error & { digest?: string }; reset: () => void }`.
- Produces: global error recovery UI and global loading UI.

- [ ] **Step 1: Add file-convention tests**

```ts
it('ships root error and loading App Router conventions', () => {
  expect(fs.existsSync(path.resolve(__dirname, '../src/app/error.tsx'))).toBe(true);
  expect(fs.existsSync(path.resolve(__dirname, '../src/app/loading.tsx'))).toBe(true);
});
```

- [ ] **Step 2: Verify the test fails**

Run: `npm test -- tests/app-shell.test.ts`

Expected: FAIL because neither convention file exists.

- [ ] **Step 3: Implement accessible fallback UIs**

Create `error.tsx` as a client component. It must render an `h1`, a `role="alert"` explanation in English and Spanish, and a button with `onClick={reset}`. Log the error through `useEffect` only in development. Create `loading.tsx` with `role="status"`, `aria-live="polite"`, and visually clear progress text in both languages.

- [ ] **Step 4: Verify the UI convention test passes**

Run: `npm test -- tests/app-shell.test.ts`

Expected: PASS.

### Task 4: Apply and test static security headers

**Files:**
- Modify: `next.config.ts`
- Create: `tests/security-headers.test.ts`
- Modify: `README.md`

**Interfaces:**
- Produces: `nextConfig.headers(): Promise<Array<{ source: string; headers: Array<{ key: string; value: string }> }>>`.

- [ ] **Step 1: Add configuration assertions**

```ts
import nextConfig from '../next.config';

it('defines defensive headers for every route', async () => {
  const rules = await nextConfig.headers!();
  const headers = new Map(rules[0].headers.map(({ key, value }) => [key, value]));
  expect(rules[0].source).toBe('/:path*');
  expect(headers.get('X-Content-Type-Options')).toBe('nosniff');
  expect(headers.get('X-Frame-Options')).toBe('DENY');
  expect(headers.get('Content-Security-Policy')).toContain("object-src 'none'");
});
```

- [ ] **Step 2: Verify the test fails**

Run: `npm test -- tests/security-headers.test.ts`

Expected: FAIL because `headers` is not defined.

- [ ] **Step 3: Implement a static CSP baseline**

Add an async `headers` function to `next.config.ts` with one `/:path*` rule. Set `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, and `Content-Security-Policy`. The CSP must include `default-src 'self'`, `img-src 'self' blob: data:`, `media-src 'self' blob:`, `worker-src 'self' blob:`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`, and the narrowly documented framework compatibility allowances `script-src 'self' 'unsafe-inline'` and `style-src 'self' 'unsafe-inline'`.

- [ ] **Step 4: Document the CSP trade-off and verify tests**

Add the same nonce-migration note to the README security section. Run: `npm test -- tests/security-headers.test.ts`

Expected: PASS.

### Task 5: Establish local quality gates and project documentation

**Files:**
- Modify: `package.json`
- Modify: `eslint.config.mjs`
- Modify: `README.md`
- Create: `tests/project-quality.test.ts`

**Interfaces:**
- Produces: `npm run verify` executing `npm run lint && npm test && npm run build`.

- [ ] **Step 1: Add package contract test**

```ts
it('provides a local verify script', () => {
  const packageJson = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../package.json'), 'utf8'));
  expect(packageJson.scripts.verify).toBe('npm run lint && npm test && npm run build');
});
```

- [ ] **Step 2: Verify the test fails**

Run: `npm test -- tests/project-quality.test.ts`

Expected: FAIL because `scripts.verify` is absent.

- [ ] **Step 3: Add the release command and safe lint checks**

Add `"verify": "npm run lint && npm test && npm run build"` to `package.json`. Remove only the `@typescript-eslint/no-unused-vars` and `react-hooks/exhaustive-deps` overrides from `eslint.config.mjs`; fix resulting lint errors in touched source files rather than suppressing them. Rewrite README with product overview, privacy model, requirements, `dev`, `lint`, `test`, `build`, and `verify` commands, route categories, security headers, and CSP limitation.

- [ ] **Step 4: Verify the package contract passes**

Run: `npm test -- tests/project-quality.test.ts`

Expected: PASS.

### Task 6: Run complete local release verification

**Files:**
- Modify only files identified by failures in Tasks 1-5.

**Interfaces:**
- Consumes: the `verify` package script from Task 5.
- Produces: a locally confirmed production build.

- [ ] **Step 1: Run full quality gate**

Run: `npm run verify`

Expected: ESLint completes without errors, all Vitest suites pass, and Next.js production build completes successfully.

- [ ] **Step 2: Review the local diff**

Run: `git diff --check && git status --short`

Expected: no whitespace errors; only planned files plus pre-existing user changes appear. Do not stage, commit, push, or alter `.github/`.
