// Optional manual check against public endpoints. Never needs a token.
import vm from 'node:vm';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const api=vm.runInNewContext(fs.readFileSync('js/api.js','utf8')+'\nGHApi',{fetch,AbortSignal});
const user=await api.get('/users/sshnox');
assert.equal(user.login.toLowerCase(),'sshnox');
const repos=await api.repos(user.login);
assert.ok(repos.some(r=>r.name==='github-stats'));
const all=await api.merges(user.login,false);
const external=await api.merges(user.login,true);
assert.ok(external.items.every(i=>!i.repo.toLowerCase().startsWith('sshnox/')));
console.log({repos:repos.length,merged:all.count,external:external.count});
