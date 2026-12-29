const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
function script(name,variable,fetch) {
  return vm.runInNewContext(fs.readFileSync('js/'+name+'.js','utf8')+'\n'+variable,{fetch,AbortSignal});
}
const stats=script('charts','Stats');
const repo={name:'first',stars:80,forks:3,watchers_count:80,language:'Go',updated:'2023'};
const rows=[repo,{...repo,name:'fork',fork:true},{...repo,name:'last',updated:'2026',stars:1,language:null}];
test('totals exclude forks and do not duplicate stars as watchers',()=>{
  const t=stats.totals(rows);
  assert.equal(t.stars,81);assert.equal(t.forks,6);assert.equal(t.own.length,2);
  assert.equal(t.langs[1][0],'Unclassified');
  assert.equal(t.watchers,undefined);
});
test('recent mode includes smaller repos without sorting original array',()=>{
  assert.equal(stats.select(rows,'recent',1)[0].name,'last');
  assert.equal(stats.select(rows,'stars',1)[0].name,'first');
  assert.equal(rows[0].name,'first');
});
test('weekly data merges on UTC date even when different weeks are missing',()=>{
  const week=Date.parse('2026-10-04T00:00Z')/1000;
  const a={week,days:[1,2,3,4,5,6,7]};
  const b={week:week-604800,days:[9,0,0,0,0,0,0]};
  const cells=stats.combine([[a],[b,a]],week*1000+86400000);
  assert.equal(cells.length,364);assert.equal(cells.at(-14).count,9);
  assert.equal(cells.at(-7).count,2);assert.equal(cells.at(-6).count,4);
  assert.equal(cells.at(-5).count,null);assert.equal(a.days[0],1);
});
test('empty or invalid data is never treated as a week of zeroes',()=>{
  for(const bad of [{},[],[null],[{week:0,days:[0]}]])assert.equal(stats.valid(bad),false);
  assert.ok(stats.valid([{week:0,days:Array(7).fill(0)}]));
});
test('username validation blocks route fragments',()=>{
  assert.ok(stats.login('sshnox'));assert.ok(!stats.login('foo/bar'));assert.ok(!stats.login('a?x'));
});
test('overlapping requests and cached reads share a result',async()=>{
  let count=0;
  const api=script('api','GHApi',async()=>{count++;return Response.json([]);});
  await Promise.all([api.get('/sample'),api.get('/sample')]);await api.get('/sample');
  assert.equal(count,1);
});
test('pending statistics, empty results and throttling stay distinct',async()=>{
  const queue=[new Response('{}',{status:202}),new Response(null,{status:204}),
    new Response(null,{status:429,headers:{'retry-after':'60'}}),Response.json([])];
  const api=script('api','GHApi',async()=>queue.shift());
  await assert.rejects(api.get('/sample'),/preparing/);
  await assert.rejects(api.get('/sample'),/No statistics/);
  await assert.rejects(api.get('/sample'),/Rate limited/);
  await assert.rejects(api.get('/other'),/Rate limited/);
  await api.get('/search/issues');
  assert.equal(queue.length,0);
});
test('incomplete external PR results do not become a cached total',async()=>{
  let count=0;
  const api=script('api','GHApi',async url=>{
    assert.match(decodeURIComponent(url),/author:alex -user:alex/);
    return Response.json({incomplete_results:++count===1,total_count:9,items:[]});
  });
  assert.equal((await api.merges('alex',true)).count,null);
  assert.equal((await api.merges('alex',true)).count,9);
});
test('owned public repos only, pagination and deduplication',async()=>{
  let page=0;
  const api=script('api','GHApi',async()=>{
    const r={id:1,owner:{login:'Alex'}};
    return Response.json(++page===1?Array(100).fill(r):[r,{...r,id:2,private:true},{id:3,owner:{login:'other'}}]);
  });
  assert.equal((await api.repos('alex')).length,1);assert.equal(page,2);
});
test('activity limits parallel work, reports gaps and preserves selection order',async()=>{
  let active=0, peak=0;
  const api=script('api','GHApi',async url=>{
    active++;peak=Math.max(active,peak);
    await new Promise(resolve=>setTimeout(resolve,url.includes('/one/')?15:1));
    active--;
    return url.includes('/two/')?new Response(null,{status:202}):Response.json([{week:0,days:Array(7).fill(1)}]);
  });
  const selected=['one','two','three','four'].map(name=>({name}));
  const progress=[];
  const result=await api.activity('alex',selected,new AbortController().signal,n=>progress.push(n));
  assert.equal(peak,2);
  assert.equal(result.map(r=>r.name).join(','),'one,two,three,four');
  assert.match(result[1].error,/preparing/);
  assert.deepEqual(progress,[1,2,3,4]);
});
test('switching profiles stops queued activity and progress updates',async()=>{
  const controller=new AbortController();
  let calls=0;
  const api=script('api','GHApi',async()=>{
    calls++;
    controller.abort();
    return Response.json([]);
  });
  await api.activity('alex',rows,controller.signal,()=>assert.fail('stale progress'));
  assert.equal(calls,1);
});
test('empty activity is retried and unused profile fields are excluded',async()=>{
  let calls=0;
  const api=script('api','GHApi',async url=>{
    calls++;
    return Response.json(url.includes('/users/')?{login:'alex',email:'unused'}:[]);
  });
  const user=await api.get('/users/alex');
  assert.equal(user.login,'alex');
  assert.equal('email' in user,false);
  await api.get('/repos/alex/a/stats/commit_activity');
  await api.get('/repos/alex/a/stats/commit_activity');
  assert.equal(calls,3);
});
