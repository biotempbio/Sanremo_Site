# Sanremo SEO agents, stage 1

Two ordinary Python scripts, no model at runtime. Site: https://sanremomachines.ru/ only.

## State and approvals

Manual trials are authorized. Scheduling is OFF and no cron entry is installed. Site publication, main pushes, deploy scripts, forms, payments, shipping, DNS and other sites are outside this package. The five existing site changes are not part of this source change.

## Runtime

Use the existing deploy SSH account on the server selected by the owner. All runtime code/data live under `~/sanremo-seo-agents/`; no sudo, root, system packages or service/configuration changes. Python standard library only. Secrets are JSON-quoted values in deploy's `.env`, 0600, directory 0700. Only `.env.example` with empty fields is versioned. No token, key or cabinet data belongs in Git.

- `tech_audit.py`: robots/sitemaps, eligible page/link crawl, metadata, canonical/noindex, legacy HTML transitions, internal file HEAD checks, scoped coverage and HTTP timings.
- `positions.py`: read-only Yandex Webmaster and Metrika. Google API is explicitly disabled by the wrapper; no Google Cloud or Search Console setup. First data are a baseline; missing/incomplete/sampled sources are not zeros. Metrika reads only the existing goals, never CRM/sales/raw visitor logs.
- `pagespeed.py`: explicitly approved, anonymous PageSpeed API for three fixed public pages and mobile/desktop. No API key, account or billing project. Stop on quota; lab and field data remain separate.
- `run_agent.py`: bounded one-off execution, private results, public whitelist summaries; no scheduler installation.
- `publish_reports.py`: dedicated repo-only SSH deploy key and fixed `seo/reports` destination; fast-forward only. No GitHub token. SSH host keys come from GitHub's HTTPS metadata API.

The separate Yandex OAuth application has only `webmaster:hostinfo` and `metrika:read`. Authorization succeeds, but Sanremo host data return HTTP 403 ACCESS_FORBIDDEN. `YWM_ACCESS_DENIED` records this failure, so weekly runs report unavailable without repeatedly retrying. No broader scope was granted. Before enabling the statistics collector, its access and snapshot-storage guards must be resolved. Google API remains disabled by the owner's decision. Public Googlebot, canonical and sitemap checks continue in the technical auditor. Credentials stay in the server's private `.env`; values are never printed.

## Outputs

Detailed cabinet results: `~/sanremo-seo-agents/private/`, 0700/0600. Only technical reports and brief status conclusions go to branch `seo/reports`, under `reports/seo/sanremo/latest/` and `reports/seo/sanremo/runs/<run-id>/`. Reports branch has no workflows or site source and must never be merged into main. Grok may read the public summary; no automatic messages are sent.

`baseline-16.json` preserves the previously agreed 16 items and 12/16 acceptance dated 2026-12-06. Weekly public checks do not silently renew external merchant/indexing confirmations or turn a local change into a published one.

## Manual commands (no scheduling)

```sh
python3 ~/sanremo-seo-agents/current/run_agent.py --root ~/sanremo-seo-agents --agent tech
python3 ~/sanremo-seo-agents/current/run_agent.py --root ~/sanremo-seo-agents --agent positions
python3 ~/sanremo-seo-agents/current/publish_reports.py --root ~/sanremo-seo-agents
```

Run publishing only within the owner's authorization. The current CLI does not create crontab entries. The proposed Thursday 05:00/05:45 Moscow schedule needs separate acceptance of trial results first.

## Checks

`PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tools/seo-agents -p 'test_*.py'`

Tests use synthetic content and fake HTTP/OAuth responses; no cabinet calls or secrets.

## Stop and rollback

Scheduling is absent. If later approved, remove only the two explicitly owned cron lines to stop it. Restore the previous `current` symlink to revert agent code, preserving private measurements. Published Git history is not rewritten; use a new revert commit if necessary. This agent package never deploys the site.
