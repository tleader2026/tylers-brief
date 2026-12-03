# Daily public-source refresh

The GitHub workflow runs daily at 22:23 UTC and collects source data directly on a Node 24 runner using the same validated parsers as the site. It writes bounded, authenticated batches to the existing site. It does not invoke an AI model or consume Codex tokens. Failures retain last-good observations and fail the job; one successful source cannot conceal other failures. Each run uploads its JSON source report for 30 days, including on failure.

## December 2 repair

133 registered source collectors. The completed cloud run saved 84 connected and 28 partial source collections; 21 sources failed. A separate local run recovered 14 connected collections and one partial collection, including BLS, SSA, CDC sleep, USDA cotton, USACE and Kansas navigation. Combined: 98 connected, 29 partial, six errors. These are source counts, not tile counts. Partial means observations were saved with explicit coverage/review warnings; it does not mean all requested metrics exist.

The remaining six source errors were the entitled options feed; Utah and New Mexico work-zone feeds absent from the active USDOT registry; a stale/incomplete Hawaii payload; and New York/North Carolina feeds now requiring agency API keys. Agency keys are not necessarily paid subscriptions. No replacements or values were invented.

## Local fallback

BLS, SSA, CDC and USDA pages can reject cloud IPs while serving the current Windows user's network. A current-user Windows task named TylerBriefPublicFeedFallback runs the 15 affected collectors daily at 17:00 Central using Node, with a missed-run catch-up. It requires this computer to be on, the user signed in, and network access. It is not an always-on cloud service. The task was executed and completed with exit code 0 after installation. Existing refresh authorization is stored locally with current-user Windows DPAPI encryption, outside Git. Credentials never belong in source or reports.

The local fallback writes latest-run.log and daily-refresh-report.json beside its runtime. The cloud job still reports cloud-only access failures honestly. Native observation dates remain unchanged when a source has no new release. Daily checks cannot create daily survey, monthly labor or quarterly earnings observations.

## Earnings snapshots

Company reports are source-reviewed snapshots, not automatic earnings extraction. The December 2 review covers all 14 existing company records. Anthropic is Nasdaq ANT with Q3 financials from its November IPO filing. Oracle's next release is December 14; retain fiscal Q1 FY2027 until publication. Private-company estimates and news-reported figures remain labeled; absent standalone quarterly earnings are not filled with funding or parent-company results. Future earnings require source review before changing the curated company snapshot.
