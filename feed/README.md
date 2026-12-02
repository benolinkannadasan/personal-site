# The other window

A first implementation of Benolin's personal X feed, added to the existing GitHub Pages repository.

- All 639 exported usernames are enabled. The source X profile showed 640; one account remains unaccounted for.
- Five interest groups: Premier League and UEFA Champions League; Tamil Nadu and Indian politics, political philosophy/science and sociology; AI/ML, data science and LLM updates; Indian economics, public policy, economics research, behavioural economics and markets; Indian startup performance, new companies and updates.
- An All posts view and Elsewhere preserve casual and off-topic posts.
- Keyword tags are browsing aids and may be imperfect; they never discard a verified post.
- Finite chronological reader, post and account search, original links, supporting evidence, India timestamps, date-unknown section, CSV export and explicit coverage.

## Current blocker
The 29 November scheduled GitHub publishing test succeeded and its exact file was read back.
The initial 2 December cloud web-tool trial returned unrelated help pages and failed to open profiles. A later direct unauthenticated HTTP test from the user's computer returned 200 and real post content. Repeated GitHub Actions probes then returned 403 challenge pages for KartiPC and karpathy profiles, but 200 with expected content for a known individual post. Public access is therefore route-dependent: cloud profile discovery is blocked, while a known post can be read. Only trial accounts have been tested, not all 639. The shipped feed remains empty because no complete collection has run. See QA.md for exact results.

This is a review build, not a running collector. No paid API, X login credential, change to your follows or recurring automation is enabled. A query plan is not a retrieval engine; the agent must execute it with a working source.

## Run (Node 22+, no packages)
- node scripts/feed.mjs plan
- node --test scripts/feed.test.mjs
- node scripts/feed.mjs check
- node scripts/feed.mjs ingest collection.json feed/collection-plan.json
- node scripts/build.mjs

After merging, the existing GitHub Pages workflow includes feed/index.html. URL: https://benolinkannadasan.github.io/personal-site/feed/index.html

Agent instructions: AGENT.md.
Configuration: feed-config.json.
Collection plan: all enabled accounts, grouped in eight for search (80 groups for 639).
Each verified post needs author/permalink agreement, evidence and a retrieval timestamp. Publication dates require additional evidence. Known posts outside the lookback are rejected; older saved items expire after 14 days. Duplicate IDs merge across X and Twitter URLs. Failed collection retains last good content and its update time.

The CI workflow runs syntax checks, 23 behavioural/integrity tests, saved-data validation, plan generation, the full existing site build and an output-asset check. Reader control tests run against a minimal DOM model. A real-browser visual check was not completed because the local computer disconnected.

Next gate: solve discovery of new post URLs from the cloud before enabling unattended updates. Known-post reads alone do not cover account timelines. Browser-assisted capture is possible with a connected signed-in browser but is not a laptop-independent cloud source. Do not claim a complete timeline or silently change this into a general-news product.
