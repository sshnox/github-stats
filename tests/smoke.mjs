// Optional manual check against public endpoints. Never needs a token.
import vm from 'node:vm';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const api=vm.runInNewContext(fs.readFileSync('js/api.js','utf8')+'\nGHApi',{fetch,AbortSignal});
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
