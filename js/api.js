'use strict';
const GHApi = (() => {
  const cache = new Map(), pending = new Map(), limits = {};
  function rate() {
    return Object.entries(limits).map(([k,v]) => k + ' ' + v.left + '/' + v.max).join(' · ');
  }
  // Retain only the public fields displayed in the dashboard and exports.
  function compact(path, value) {
    if (path.startsWith('/users/') && Array.isArray(value)) {
      return value.map(({id, owner, name, private: hidden, fork, archived, language,
        stargazers_count, forks_count, pushed_at, description}) => ({
        id, owner: {login: owner.login}, name, private: hidden, fork, archived, language,
        stargazers_count, forks_count, pushed_at, description
      }));
    }
    if (path.startsWith('/users/')) {
      const {login, name, type, public_repos, followers, avatar_url, bio, blog,
        location, company, created_at} = value;
      return {login, name, type, public_repos, followers, avatar_url, bio, blog,
        location, company, created_at};
    }
    if (path.startsWith('/search/') && Array.isArray(value.items)) {
      return {
        total_count: value.total_count, incomplete_results: value.incomplete_results,
        items: value.items.map(({title, html_url, repository_url}) =>
          ({title, html_url, repository_url}))
      };
    }
    return value;
  }

  async function request(path, group, signal) {
    let quota = limits[group];
    if (quota?.until > Date.now()) throw Error('Rate limited until ' + new Date(quota.until).toLocaleTimeString());
    const res = await fetch('https://api.github.com' + path, {
      signal, credentials: 'omit', headers: { Accept: 'application/vnd.github+json' }
    });
    const header = key => Number(res.headers.get('x-ratelimit-' + key));
    const reset = header('reset') * 1000;
    const retry = Number(res.headers.get('retry-after')) * 1000;
    const limited = res.status === 429 || (res.status === 403 && (retry || header('remaining') === 0));
    if (res.headers.has('x-ratelimit-remaining') || limited) {
      quota = limits[group] = { left: header('remaining'), max: header('limit'),
        until: limited || !header('remaining') ? (retry ? Date.now() + retry : reset || Date.now() + 60000) : 0 };
    }
    if (limited) throw Error('Rate limited until ' + new Date(quota.until).toLocaleTimeString());
    if (res.status === 404) throw Error('Profile or repository not found.');
    if (res.status === 202) throw Error('GitHub is preparing statistics. Retry shortly.');
    if (res.status === 204) throw Error('No statistics returned.');
    if (!res.ok) throw Error('GitHub returned ' + res.status + '.');
    const value = compact(path, await res.json());
    const activity = path.endsWith('/stats/commit_activity');
    if (!value.incomplete_results && (!activity || (Array.isArray(value) && value.length))) {
      if (cache.size >= 150) cache.delete(cache.keys().next().value);
      cache.set(path, { value, until: Date.now() + 300000 });
    }
    return value;
  }
  function get(path, signal) {
    if (signal?.aborted) return Promise.reject(signal.reason);
    const hit = cache.get(path);
    if (hit?.until > Date.now()) return Promise.resolve(hit.value);
    if (hit) cache.delete(path);
    const old = pending.get(path);
    if (old && !old.signal?.aborted) return old.promise;
    const promise = request(path, path.startsWith('/search/') ? 'search' : 'core',
      AbortSignal.any([AbortSignal.timeout(16000), ...(signal ? [signal] : [])]))
      .finally(() => { if (pending.get(path)?.promise === promise) pending.delete(path); });
    pending.set(path, { promise, signal });
    return promise;
  }
  async function repos(login, signal) {
    const rows = new Map();
    for (let page = 1; page <= 5; page++) {
      const batch = await get('/users/' + login + '/repos?type=owner&sort=pushed&per_page=100&page=' + page, signal);
      for (const r of batch) {
        if (r.private || r.owner.login.toLowerCase() !== login.toLowerCase()) continue;
        rows.set(r.id, { name:r.name, fork:r.fork, archived:r.archived, language:r.language,
          stars:r.stargazers_count, forks:r.forks_count, updated:r.pushed_at, description:r.description });
      }
      if (batch.length < 100) break;
    }
    return [...rows.values()];
  }
  function query(login, outside) {
    return 'is:pr is:merged is:public author:' + login + (outside ? ' -user:' + login : '');
  }
  async function merges(login, outside, signal) {
    const data = await get('/search/issues?q=' + encodeURIComponent(query(login, outside)) + '&sort=updated&order=desc&per_page=5',signal);
    return { count:data.incomplete_results ? null : data.total_count, partial:data.incomplete_results,
      items:data.items.map(i => ({ title:i.title, url:i.html_url, repo:i.repository_url.split('/').slice(-2).join('/') })) };
  }
  // Each worker claims a distinct slot; keep results in the selected order.
  async function activity(login, selected, signal, progress) {
    let cursor = 0, completed = 0;
    const results = new Array(selected.length);
    async function worker() {
      while (cursor < selected.length && !signal.aborted) {
        const index = cursor++;
        const { name } = selected[index];
        try {
          const weeks = await get('/repos/' + login + '/' + name + '/stats/commit_activity', signal);
          results[index] = { name, weeks };
        } catch (error) {
          results[index] = { name, error: error.message };
        }
        if (!signal.aborted) progress(++completed);
      }
    }
    await Promise.all([worker(), worker()]);
    return results;
  }
  return { get, repos, query, merges, rate, activity };
})();
