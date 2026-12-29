# GitHub Stats

Explore public GitHub projects, compare two accounts and download a profile card. This static dashboard uses plain HTML, CSS and JavaScript with no sign-in, tracking script or build step.

[Live dashboard](https://sshnox.github.io/github-stats/) · [Try a profile on the live site](https://sshnox.github.io/github-stats/?user=sshnox) · [Release notes](CHANGELOG.md)

## Start exploring

Open `index.html` in a current browser. The starting view uses fictional data and makes no GitHub requests. Enter a username for live results. To run over HTTP and use share links locally:

```bash
python3 -m http.server 8000
```

Open [localhost:8000](http://localhost:8000). Use **Compare** to add a second username. **Copy link** includes both usernames and the selected activity scope, for example `?user=sshnox&compare=torvalds&order=recent&limit=5`. **Card** saves a 1200 × 630 PNG for the first profile. **JSON** exports the loaded data for both accounts, including activity coverage for the first once that panel has loaded.

## Reading the dashboard

| Metric | Coverage |
| --- | --- |
| Public repos and followers | Counts from the public profile |
| Stars and forks received | Totals for loaded public non-forks, including archived originals |
| Merged PRs | Public merged pull requests authored by an individual account, via GitHub issue search |
| External merges | Excludes repositories owned by the username. May include organizations the author belongs to. The five examples are sorted by last update. |
| Languages | Each non-fork counts once under its primary language. Missing values are unclassified. Click a segment to filter the table. |
| Repository activity | Commits by **all contributors** to selected non-forks. This is not the user's personal contribution graph. |

The repository list loads up to 500 entries in most-recently-pushed order. The dashboard flags incomplete coverage. Sort the heatmap sample by stars or recent pushes and select 3, 5, 10 or 20 repositories. Open **Coverage & exclusions** to inspect included names or retry missing data. Use arrow keys or hover to read a day. Blank cells indicate missing or future dates. Activity is aligned by UTC week start.

## API usage and privacy

Requests go directly to GitHub without credentials. The app may request avatars from GitHub and saves the theme preference locally. Public results are cached in memory for five minutes and disappear on reload. Cached requests share a pending response. Profile searches use separate core and search quotas. The footer shows the most recent remaining budgets reported by GitHub. Larger activity selections cost up to one request per uncached repository. GitHub can return pending statistics, incomplete search results or throttling. Missing totals display a dash. A failed fetch is not counted as zero commits.

## Verification

- Run `node --test tests/stats.test.js` on Node.js 24.
- With Google Chrome installed on Linux, run `bash tests/browser.sh` for desktop and mobile checks using synthetic data. Screenshots are written under `screenshots/`.
- Before publishing, check a small account and a larger account, switch selection while activity loads, compare profiles and inspect both exports.

See [contributing](CONTRIBUTING.md) and [license](LICENSE). MIT © Shoaib Shah
