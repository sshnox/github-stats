'use strict';
const Stats = (() => {
  const day = 86400000;
  function totals(repos) {
    const own = repos.filter(r => !r.fork);
    const langs = new Map();
    let stars = 0, forks = 0;
    for (const r of own) {
      stars += r.stars;
      forks += r.forks;
      const lang = r.language || 'Unclassified';
      langs.set(lang, (langs.get(lang) || 0) + 1);
    }
    return { own, stars, forks, langs:[...langs].sort((a,b)=>b[1]-a[1]) };
  }
  function select(repos, order, n) {
    return repos.filter(r=>!r.fork).sort((a,b)=>order === 'recent' ?
      (b.updated || '').localeCompare(a.updated || '') : b.stars-a.stars).slice(0,n);
  }
  function combine(series, now = Date.now()) {
    const date = new Date(now);
    const today = Math.floor(now / day) * day;
    const start = today - (51*7 + date.getUTCDay()) * day;
    const result = Array.from({length:364}, (_,i)=>({ date:start+i*day, count:null }));
    for (const weeks of series) {
      for (const week of weeks) {
        const offset = (week.week * 1000 - start) / day;
        week.days.forEach((count,i)=>{
          const cell = result[offset+i];
          if (cell && cell.date <= today) cell.count = (cell.count ?? 0) + count;
        });
      }
    }
    return result;
  }
  function valid(weeks) {
    return Array.isArray(weeks) && weeks.length > 0 && weeks.every(w =>
      Number.isInteger(w?.week) && w.week % 86400 === 0 && Array.isArray(w.days) &&
      w.days.length === 7 && w.days.every(n=>Number.isSafeInteger(n) && n>=0));
  }
  function login(value) {
    return /^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i.test(value);
  }
  return { totals, select, combine, valid, login };
})();
