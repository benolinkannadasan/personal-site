# Validation on 2 December 2026

PR: https://github.com/benolinkannadasan/personal-site/pull/1

## Application checks
Code commit: 2c715f472d94cef8c084ee18e9a31fd115f8f842
CI run: https://github.com/benolinkannadasan/personal-site/actions/runs/46913861407
- 23 tests passed, zero failures: 16 collection/data tests and seven reader control tests.
- Reader tests cover empty/blocked display, coverage toggle, @handle and bare-handle search, topic filtering, post pagination, 639-account directory search/pagination and text-only rendering.
- Corrected @handle search, which previously failed to match usernames.
- All 639 enabled accounts occur exactly once across 80 query groups.
- Saved-feed validation and the full site build passed. Required reader assets exist in dist/feed/.
- A real-browser visual check was not completed: the local computer disconnected. The seven reader tests use a minimal DOM model, not a full browser.
- The PR is a draft and is not deployed. No recurring collector is enabled.

## Unauthenticated access from a GitHub-hosted runner
Repeated in runs 46913541231 and 46913861407. No X cookies, credentials or authentication headers were provided.

| Target | HTTP | Content |
| --- | --- | --- |
| example.com control | 200 | Expected page |
| x.com/KartiPC profile | 403 | Just a moment... challenge, no post payload |
| x.com/karpathy profile | 403 | Just a moment... challenge, no post payload |
| x.com/KartiPC/status/2128085308658860094 | 200 | Expected post ID, text and post payload |

The diagnostic job completes successfully when it records results; that does not mean collection passed. Its explicit PUBLIC_X_CONTENT_ACCESS result is false. The JSON report is retained as a workflow artifact for seven days.

## Interpretation
The local computer previously received 200 with actual profile/post content without cookies, and signed-in Chrome worked. No evidence points to the user's network being the blocker. Cloud results depend on the access route: profile discovery is challenged while the known individual post works. The exact anti-bot decision (IP reputation, client properties, route or another signal) is not exposed and has not been determined.

The next collection problem is discovering new post URLs for all 639 accounts. Successfully reading an already-known post is insufficient. Do not bypass challenges, claim exhaustive coverage or enable a cloud schedule based on this test.
