# GitHub Stats

Explore a developer’s public repositories, compare profiles and see where their pull requests land. The dashboard runs in your browser without a sign-in, personal access token or build step.

[![Dashboard checks](https://github.com/sshnox/github-stats/actions/workflows/dashboard-v2.yml/badge.svg?branch=main)](https://github.com/sshnox/github-stats/actions/workflows/dashboard-v2.yml)
[![Release](https://img.shields.io/github/v/release/sshnox/github-stats?color=a53b18)](https://github.com/sshnox/github-stats/releases/latest)
[![License](https://img.shields.io/badge/license-MIT-745335)](LICENSE)

**[Open the dashboard](https://sshnox.github.io/github-stats/)** · [Explore @sshnox](https://sshnox.github.io/github-stats/?user=sshnox) · [Compare two profiles](https://sshnox.github.io/github-stats/?user=sshnox&compare=torvalds) · [Download v2.0.0](https://github.com/sshnox/github-stats/releases/download/v2.0.0/github-stats-v2.0.0.zip)

![Copper and Paper dark dashboard with an example profile, contribution metrics, heatmap and language distribution](docs/desktop.png)

*Desktop preview with sample data.* [See the mobile layout in light mode](docs/mobile.png)

## Explore a profile

1. Enter a GitHub username and select **Explore**. Without a username, the dashboard shows fictional data you can browse offline.
2. In **Repository activity**, choose **Recently pushed** to include smaller active projects, or **Most starred** to focus on popular ones. Select 3, 5, 10 or 20 repositories. Open **Coverage & exclusions** for the names and any missing results.
3. Click a language segment to filter projects. Use **Compare** to see two accounts side by side.
4. **Copy link** shares the profiles and activity settings. **Card** saves the first profile as a 1200 × 630 PNG using the current theme. **JSON** saves the loaded data for both accounts. Wait for activity to finish to include its daily breakdown.

## What the numbers mean

| Metric | How to read it |
| --- | --- |
| Public repositories and followers | Profile totals reported by GitHub. Public repository totals include forks. |
| Stars and forks received | Sums across loaded repositories owned by the account, excluding forks. Archived originals count. |
| Merged PRs | Public merged pull requests authored by an individual account. External merges exclude repositories owned directly by that username. They can include organizations the author belongs to. |
| Recent external contributions | Up to five merged PRs sorted by last update, which can be later than the merge date. |
| Primary languages | Each loaded non-fork counts once, using its primary language. Projects without a language are unclassified. |
| 52-week heatmap | Repository commits by **all contributors**, grouped by UTC date. The chart does not measure one developer’s personal contributions. Hover or use the arrow keys to inspect days. |

The dashboard loads up to **500** public repositories ordered by most recent push. For larger accounts, rankings and aggregates cover that subset. A dash means unavailable data. The previous Watchers total duplicated stars and has been removed.

## API limits and privacy

The app requests public data directly from GitHub and loads profile avatars from GitHub. Only the theme preference is saved in local storage. Results stay in memory for five minutes or until reload.

A profile lookup uses one profile request, up to five repository pages and, for individual accounts, two search requests. Activity adds up to one request per selected repository, two at a time. The footer shows the last reported core and search budgets. See [GitHub’s API limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api).

- **Activity missing** — GitHub may still be preparing statistics. Check coverage, then retry missing data.
- **Rate limited** — Wait until the displayed reset time. Reduce the number of repositories to spend fewer requests.
- **Comparison missing PR totals** — Organization accounts do not have authored PR totals. Incomplete search results also leave the total blank.

## Run locally

Extract the release ZIP and open `index.html` for a quick preview. To use shareable URLs locally, run a web server in the extracted folder or clone the repository.

```bash
git clone https://github.com/sshnox/github-stats.git
cd github-stats
python3 -m http.server 8000
```

Open [localhost:8000](http://localhost:8000). For example, [this view](http://localhost:8000/?user=sshnox&order=recent&limit=5) selects five recently pushed repositories.

## Development

| Command | Purpose |
| --- | --- |
| `node --test tests/stats.test.js` | Run the dependency-free regression suite with Node.js 24 |
| `bash tests/browser.sh` | Exercise desktop, mobile, comparison and exports in headless Google Chrome on Linux |
| `node tests/smoke.mjs` | Check live public profile, repository and PR queries. Runs anonymously by default. |
| `python3 scripts/package.py` | Build the ZIP and SHA-256 checksum in `dist/` |

The application has no runtime dependencies. The live CI check uses a temporary read-only GitHub Actions token only in the test process. Neither the website nor the download contains credentials.

[Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [Report a bug](https://github.com/sshnox/github-stats/issues/new) · [MIT license](LICENSE) © Shoaib Shah
