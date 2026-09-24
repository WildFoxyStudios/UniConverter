# Production Stability Design

## Scope

This local-only delivery makes UniConverter buildable and adds release safeguards without changing individual tool workflows. It does not add GitHub Actions, push, commit, alter existing unrelated work, or attempt the larger accessibility, E2E, and memory-optimization follow-up.

## Metadata and build correctness

`generateToolMetadata` remains the single registry-backed source of tool metadata. The three broken layouts pass their tool identifier (`background-remover`, `watermark-remover`, and `chroma-key`) instead of obsolete inline metadata objects. A server-only reusable JSON-LD component renders structured data from trusted registry values after escaping `<`, `>`, and `&`, preserving the existing SEO output while removing repeated inline script markup from layouts.

## Resilience

`src/app/error.tsx` is a client error boundary with a concise bilingual recovery interface, an accessible error message, and Next's `reset` retry callback. `src/app/loading.tsx` provides an accessible route-transition indicator. These files protect the app shell and all route segments without changing tool-specific processing state.

## Security headers

`next.config.ts` supplies headers for every route: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, a restrictive `Permissions-Policy`, and a Content Security Policy. The policy permits same-origin assets, worker/blob processing required by browser media tools, and inline styles/scripts currently required by the app and framework. It denies framing, object embeds, form submission, and unsolicited connections. The policy is intentionally documented as an incremental baseline so a nonce-based CSP can replace `unsafe-inline` later.

## Quality gates

Tests cover the corrected metadata contract, safe JSON-LD serialization, and required security-header declarations. A `verify` package script runs lint, tests, and production build locally. ESLint re-enables unused variables and React Hooks dependency checks, but leaves broad `any` migration and legacy hook-purity cleanup for a dedicated follow-up to avoid hundreds of unrelated edits.

## Documentation

The README describes UniConverter, its local-first privacy model, supported tool categories, prerequisites, local development commands, and the `verify` release gate. It identifies the build/test stack and explains that no file processing requires an application server.

## Acceptance criteria

- `npm run lint`, `npm test`, and `npm run build` pass.
- `npm run verify` composes those local checks.
- Tool metadata resolves for the three previously failing routes.
- Every route receives the defined security headers.
- Root-level loading and error UIs work as Next App Router conventions require.
- No remote service, GitHub configuration, commit, or push is performed.
