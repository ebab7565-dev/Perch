# CI workflow — Eb to add directly
The GitHub App may be unable to write `.github/workflows/*`, so this file was
intentionally omitted from the Phase 0 snapshot. Create `.github/workflows/ci.yml`
in GitHub with exactly:
```yaml
name: CI
on:
  pull_request:
  push:
    branches: [main]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npm test
      - run: npm run typecheck
      - run: npm run build
```
