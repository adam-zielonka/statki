# Development

Use Node.js 24.22+ (24–26) and pnpm 12. The repository pins pnpm through `packageManager`;
CI runs Node.js 24.22.0 through `actions/setup-node`.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm lint
pnpm test
pnpm build
pnpm audit --audit-level=high
```

Pull requests run validation without deploying. Pages deployment is restricted to
the default branch. Dependabot checks compatible updates weekly; major updates
are reviewed separately.

`pnpm lint` checks the whole repository, including tests and configuration.

Engine tests cover complete matches, legal targeting, fleet integrity, hidden information, pace changes,
restart cancellation, moving and turning ships before the battle, and the opponents' order of strength
on 120 seeded fleets (each opponent needs fewer shots than the previous one). `generateShips(random)`
accepts a seeded generator for reproducible fleets. The i18n tests fail when an interface text has no
English translation, when a translation drops a placeholder, or when the dictionary keeps an unused entry;
write every `t()` argument as a string literal or add its catalogue to `tests/i18n.test.js`.

Browser regression checks use native Chromium timers against the production build:

```sh
pnpm exec playwright install --only-shell chromium
pnpm build
pnpm test:browser
```

Do not replace the browser clock in these checks: fake timers can mask invalid
receivers on Window.setTimeout and Window.clearTimeout. Engine tests also assert
the receiver used by the default timer adapters. To shorten a test, select the fast
pace in Settings instead.

In CI, `test.only` fails the run, a failed test is retried once only to record a trace,
and a test that passes on retry still fails. Traces from failed runs are uploaded as
the `playwright-traces` artifact.

## Fonts

`public/fonts/` holds WOFF2 subsets of the variable Caveat and DM Sans fonts with all
axes kept: U+0020–017F (Basic Latin, Latin-1 and Latin Extended-A, which covers Polish),
U+2010–2044 (dashes, quotes, ellipsis), € and ™. To add characters, subset the upstream
TTFs again, for example with fonttools and brotli:

```sh
pyftsubset Caveat.ttf --unicodes='U+0020-017F,U+2010-2044,U+20AC,U+2122' \
  --layout-features='*' --flavor=woff2 --output-file=public/fonts/caveat.woff2
```

To check an already published version with the same native-timer tests, set
`PLAYWRIGHT_BASE_URL=https://adam-zielonka.github.io/statki/` when running
`pnpm test:browser`. This skips the local preview server.
