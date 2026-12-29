// Anonymous locally. CI supplies its temporary read-only token to this test process only.
import vm from 'node:vm';
import fs from 'node:fs';
import assert from 'node:assert/strict';
function publicFetch(url, options) {
  const target = new URL(url);
  assert.equal(target.origin, 'https://api.github.com');
  const headers = new Headers(options.headers);
  if (process.env.GH_TOKEN) headers.set('Authorization', 'Bearer ' + process.env.GH_TOKEN);
  return fetch(target, {...options, headers, redirect: 'error'});
}
const api=vm.runInNewContext(fs.readFileSync('js/api.js','utf8')+'\nGHApi',{fetch:publicFetch,AbortSignal});
const user=await api.get('/users/sshnox');
assert.equal(user.login.toLowerCase(),'sshnox');
const repos=await api.repos(user.login);
assert.ok(repos.some(r=>r.name==='github-stats'));
// Shared runners can exhaust GitHub's anonymous search quota.
async function search(outside) {
  try {
    return await api.merges(user.login,outside);
  } catch (error) {
    if (!error.message.startsWith('Rate limited until')) throw error;
    console.log('Waiting for the next search window before retrying once.');
    await new Promise(resolve=>setTimeout(resolve,65000));
    return api.merges(user.login,outside);
  }
}
const all=await search(false);
const external=await search(true);
assert.ok(external.items.every(i=>!i.repo.toLowerCase().startsWith('sshnox/')));
console.log({repos:repos.length,merged:all.count,external:external.count});
