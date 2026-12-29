'use strict';
const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number = n => n == null ? '—' : n.toLocaleString('en-US');
const link = (url,label) => /^https?:\/\//i.test(url) ? '<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(label)+'</a>' : esc(label);
const git = 'https://github.com/';
const labels = ['Public repos','Stars','Forks received','Followers','Merged PRs'];
const colors = ['#46cba1','#84a6fb','#edbc60','#bb95ef','#f28b89','#81cce2','#90a0af'];
let current, rival, request, compareRequest, activityRequest, visible = 10;
const fmt = time => new Date(time).toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'});
function notify(text) { $('notice').textContent = text; }
function quota() { $('quota').textContent = GHApi.rate() ? 'API remaining · '+GHApi.rate() : '5-minute session cache'; }
function demo(other=false) {
  const login = other ? 'river-example' : 'atlas-example';
  const repos = Array.from({length:other?18:26},(_,i)=>({
    name:['vector-search','paper-trail','orbit-ui','notebook-tools','query-engine','map-kit'][i] || 'project-'+(i+1),
    description:['Semantic search for small document collections','A reading list with local annotations','Accessible components for developer tools'][i],
    stars:Math.floor((other?575:843)/(i+1)**1.65), forks:Math.floor(105/(i+1)),fork:i%9===8,
    language:['Python','TypeScript','Python','Rust','JavaScript','Python','TypeScript','Go'][i%8],
    archived:i===14, updated:new Date(Date.now()-(26-i)*86400000).toISOString()
  }));
  return { sample:true,user:{login,name:other?'River Lane':'Alex Morgan',public_repos:repos.length,
    bio:'Building open-source tools for search, data and developer workflows.',location:'Sample profile',followers:other?890:1240},
    repos, total:{count:other?62:86}, outside:{count:other?23:34,items:[
      {repo:'sample-labs/search',title:'Improve indexing for multilingual documents'},
      {repo:'open-sample/dashboard',title:'Preserve chart labels on small screens'}
    ]} };
}
async function profile(login,signal) {
  const user = await GHApi.get('/users/'+login.toLowerCase(),signal);
  const data = {user};
  const jobs = {repos:GHApi.repos(user.login,signal)};
  if (user.type === 'User') {
    jobs.total = GHApi.merges(user.login,false,signal);
    jobs.outside = GHApi.merges(user.login,true,signal);
  }
  await Promise.all(Object.entries(jobs).map(async ([key,promise])=>{
    try { data[key] = await promise; }
    catch (e) { data[key+'Error'] = e.message; }
  }));
  return data;
}
function metrics(data) {
  const t = data.repos && Stats.totals(data.repos);
  return [data.user.public_repos,t?.stars,t?.forks,data.user.followers,data.total?.count];
}
function render(data) {
  const u=data.user, t=Stats.totals(data.repos || []);
  const blog=u.blog && (/^https?:\/\//i.test(u.blog)?u.blog:'https://'+u.blog);
  $('identity').innerHTML=(data.sample?'<div class="avatar">'+(u.name.split(' ').map(w=>w[0]).join(''))+'</div>':
    '<img alt="" referrerpolicy="no-referrer" src="'+esc(u.avatar_url)+'">')+
    '<div class="person"><h1>'+esc(u.name || u.login)+'</h1>'+
    (data.sample?'@'+u.login:link(git+u.login,'@'+u.login+' ↗'))+
    '<div>'+esc(u.bio)+'</div><div class="meta">'+[u.location,u.company,u.created_at && 'Joined '+fmt(u.created_at)].filter(Boolean).map(v=>'<span>'+esc(v)+'</span>').join('')+
    (blog?link(blog,u.blog):'')+'</div></div><small>'+ (data.sample?'Illustrative data':data.repos? t.own.length+' originals · '+data.repos.length+' of '+u.public_repos+' repos loaded':esc(data.reposError))+'</small>';
  $('metrics').innerHTML=metrics(data).map((v,i)=>'<div class="metric"><span>'+labels[i]+'</span><b>'+number(v)+'</b></div>').join('');
  const partial = data.repos && data.repos.length < u.public_repos;
  if (!data.sample) notify(partial?'Partial data. Stars, forks and languages cover loaded non-forks only.':'Stars, forks and languages cover loaded non-forks. PRs are authored by this account.');
  renderLanguages(t);
  const outside = data.outside;
  $('prLink').innerHTML = data.sample || u.type==='Organization'?'':link(git+'search?type=pullrequests&q='+encodeURIComponent(GHApi.query(u.login,true)),'View external PRs ↗');
  $('pulls').innerHTML = u.type === 'Organization' ? '<p>Authored PRs are available for individual accounts.</p>' :
    '<p>'+number(outside?.count)+' merged outside this account · '+number(data.total?.count)+' merged overall. Latest external merges by update date.</p>'+
    [data.totalError,data.outsideError,(outside?.partial || data.total?.partial) && 'GitHub returned partial search results.'].filter(Boolean).map(s=>'<p>'+esc(s)+'</p>').join('')+
    (outside?.items || []).map(i=>'<div class="pull"><span>'+link(i.url,i.title)+'</span><small>'+esc(i.repo)+'</small></div>').join('');
  $('filter').value=''; $('scope').value='own'; visible=10;
  table(); activity(); quota();
}
function renderLanguages(t) {
  const langs = t.langs.slice(0,6);
  if (t.langs.length>6) langs.push(['Other languages',t.langs.slice(6).reduce((a,b)=>a+b[1],0)]);
  $('languages').innerHTML = !langs.length?'<p>No language breakdown available.</p>':'<div class="stack">'+langs.map(([name,n],i)=>
    '<button style="--c:'+colors[i]+';flex:'+n+'" title="'+esc(name)+'" aria-label="Show '+esc(name)+'" data-lang="'+i+'"></button>').join('')+'</div>'+
    langs.map(([name,n],i)=>'<div class="language"><span class="dot" style="--c:'+colors[i]+'"></span>'+esc(name)+'<b>'+n+'</b><small>'+Math.round(100*n/t.own.length)+'%</small></div>').join('');
  $('languages').querySelectorAll('button').forEach(b=>b.onclick=()=>{
    $('scope').value='own'; $('filter').value=langs[b.dataset.lang][0];visible=10;table();$('filter').focus();
  });
}
function table() {
  if (!current) return;
  const mode=$('scope').value, sort=$('sort').value, q=$('filter').value.trim().toLowerCase();
  const all=current.repos || [];
  const other=Stats.totals(all).langs.slice(6).map(([l])=>l);
  const rows=all.filter(r=>mode==='all'||(mode==='own'?!r.fork:r[mode]))
    .filter(r=>q==='other languages'?other.includes(r.language || 'Unclassified'):(r.name+' '+(r.language || 'Unclassified')).toLowerCase().includes(q))
    .sort((a,b)=>sort==='name'?a.name.localeCompare(b.name):sort==='updated'?(b.updated||'').localeCompare(a.updated||''):b[sort]-a[sort]);
  $('repoHeading').textContent='Repositories · '+rows.length;
  $('repos').innerHTML=rows.slice(0,visible).map(r=>'<div class="repo"><div>'+
    (current.sample?esc(r.name):link(git+current.user.login+'/'+r.name,r.name))+
    (r.fork?' · fork':'')+(r.archived?' · archived':'')+'<p>'+esc(r.description)+'</p></div><span>'+esc(r.language || '—')+'</span><span>★ '+number(r.stars)+'</span><span>'+number(r.forks)+' forks</span><small>'+(r.updated?fmt(r.updated):'—')+'</small></div>').join('') || '<p>'+esc(current.reposError || 'No matching repositories.')+'</p>';
  $('more').hidden=visible>=rows.length;
}
function draw(cells) {
  const peak=Math.max(1,...cells.map(c=>c.count || 0));
  let months='',html='';
  for(let w=0;w<52;w++){
    const d=new Date(cells[w*7].date);
    if (d.getUTCDate()<=7 && w<50) months+='<span style="grid-column:'+(w+1)+'">'+d.toLocaleString('en',{month:'short',timeZone:'UTC'})+'</span>';
  }
  for(let i=0;i<364;i++){
    const {date,count}=cells[i],row=i%7;
    const level=Math.ceil(4*Math.sqrt((count || 0)/peak));
    const label=fmt(date)+' · '+(count===null?'No data':number(count)+' commits');
    const weekday=i===1||i===3||i===5?' data-day="'+['','Mon','','Wed','','Fri'][i]+'"':'';
    html+='<button tabindex="'+(i===0?0:-1)+'" aria-label="'+label+'" title="'+label+'"'+weekday+
      ' style="grid-area:'+(row+1)+' / '+(1+Math.floor(i/7))+';background:'+(count===null?'transparent':'color-mix(in srgb,var(--heat) '+level*25+'%,var(--zero))')+'"></button>';
  }
  $('calendar').innerHTML='<div class="months">'+months+'</div><div class="weekgrid">'+html+'</div>';
  const nodes=$('calendar').querySelectorAll('button');
  nodes.forEach((b,i)=>{
    b.onfocus=b.onmouseenter=b.onclick=()=>{ $('dayInfo').textContent=b.title; };
    b.onkeydown=e=>{
      const jump={ArrowRight:7,ArrowLeft:-7,ArrowUp:-1,ArrowDown:1}[e.key];
      if(jump && nodes[i+jump]){e.preventDefault();b.tabIndex=-1;nodes[i+jump].tabIndex=0;nodes[i+jump].focus();}
    };
  });
}
async function activity() {
  if(!current) return;
  activityRequest?.abort();
  const ctrl=activityRequest=new AbortController(), data=current;
  const order=$('order').value, limit=Number($('limit').value);
  const selected=Stats.select(data.repos || [],order,limit);
  const covered=[], skipped=[], series=[];
  $('calendar').innerHTML=''; $('dayInfo').textContent='All contributors · UTC';
  $('retry').hidden=true; $('included').textContent='All contributors to the selected public repositories.';
  $('coverage').textContent='Loading '+selected.length+' repositories…';
  data.activity=null;
  if (data.sample) {
    const start = Stats.combine([])[0].date / 1000;
    for (const repo of selected) {
      const index = data.repos.indexOf(repo);
      const weeks = Array.from({length:52}, (_,w) => ({
        week: start + w * 604800,
        days: Array.from({length:7}, (_,d) => {
          const x = Math.abs(Math.sin(17*w + 71*d + index*101));
          return x > .76 ? Math.floor(40*(x-.75)) : 0;
        })
      }));
      covered.push(repo.name);
      series.push(weeks);
    }
  } else {
    const results = await GHApi.activity(data.user.login, selected, ctrl.signal, completed => {
      quota();
      $('coverage').textContent = 'Checked ' + completed + ' of ' + selected.length + ' repositories…';
    });
    if (ctrl.signal.aborted) return;
    for (const { name, weeks, error } of results) {
      if (Stats.valid(weeks)) {
        covered.push(name);
        series.push(weeks);
      } else {
        skipped.push(name + ' — ' + (error || 'Statistics not ready.'));
      }
    }
  }
  const cells=Stats.combine(series);
  const sum=cells.reduce((s,c)=>s+(c.count || 0),0);
  data.activity={order,limit,covered,skipped,cells};
  $('coverage').textContent=(covered.length?number(sum)+' commits':'Unavailable')+' · '+covered.length+'/'+selected.length+' repos · 52 weeks · all contributors';
  $('included').textContent='Included: '+(covered.join(', ')||'none')+'. '+skipped.join(' · ');
  $('retry').hidden=!skipped.length;
  if(covered.length) draw(cells);
  else $('calendar').textContent=data.reposError || (selected.length?'No statistics returned. See coverage for details.':'No non-fork repositories.');
}

function locationFor() {
  const url=new URL(location.href);
  url.search='';url.hash='';
  if(!current.sample) url.searchParams.set('user',current.user.login);
  if(rival) url.searchParams.set('compare',rival.user.login);
  if($('order').value==='recent') url.searchParams.set('order','recent');
  if($('limit').value!=='3') url.searchParams.set('limit',$('limit').value);
  return url.href;
}
function sync() {
  if(location.protocol.startsWith('http') && current) history.replaceState(null,'',locationFor());
}
function setTab(compare) {
  $('against').hidden=!compare;
  $('overview').setAttribute('aria-pressed',String(!compare));
  $('compare').setAttribute('aria-pressed',String(compare));
  if(!compare) {
    compareRequest?.abort();rival=null;$('comparison').hidden=true;sync();
  } else $('second').focus();
}
async function compare(login) {
  if(!current || !Stats.login(login)) return notify('Enter a valid GitHub username.');
  compareRequest?.abort();
  const ctrl=compareRequest=new AbortController();
  rival=null;sync();
  const panel=$('comparison');
  panel.hidden=false;panel.textContent='Loading comparison…';
  try {
    const data=current.sample && login==='river-example'?demo(true):await profile(login,ctrl.signal);
    if(ctrl.signal.aborted)return;
    rival=data;
    const a=metrics(current),b=metrics(data);
    panel.innerHTML='<table><thead><tr><th>Metric</th><th>@'+esc(current.user.login)+'</th><th>@'+esc(data.user.login)+'</th></tr></thead><tbody>'+
      [...labels,'External merges'].map((label,i)=>'<tr><th>'+label+'</th><td>'+number(i===5?current.outside?.count:a[i])+'</td><td>'+number(i===5?data.outside?.count:b[i])+'</td></tr>').join('')+
      '</tbody></table><p>Loaded repos: '+(current.repos?.length ?? '—')+' / '+current.user.public_repos+' and '+(data.repos?.length ?? '—')+' / '+data.user.public_repos+'. Dashes indicate unavailable data.</p>';
    sync();quota();
  } catch(e){ if(!ctrl.signal.aborted) panel.textContent=e.message; }
}
async function load(login,other) {
  if(login && !Stats.login(login)){
    if(!current){current=demo();render(current);}
    return notify('Enter a valid GitHub username. Showing '+(current.sample?'sample data.':'@'+current.user.login+'.'));
  }
  request?.abort();compareRequest?.abort();activityRequest?.abort();
  const ctrl=request=new AbortController();
  setTab(false);
  $('compare').disabled=true;
  notify('Loading public GitHub profile…');
  try {
    const data=login?await profile(login,ctrl.signal):demo();
    if(ctrl.signal.aborted)return;
    current=data;
    $('username').value=login || '';
    if(data.sample) notify('Sample data · Enter a GitHub username to explore a real profile.');
    render(data);sync();
    if(other){setTab(true);$('second').value=other;compare(other);}
  } catch(e) {
    if(ctrl.signal.aborted)return;
    if(!current){current=demo();render(current);}
    else if (!current.activity) activity();
    notify(e.message+' Showing '+(current.sample?'sample data.':'@'+current.user.login+'.'));
    quota();
  } finally { if (!ctrl.signal.aborted) $('compare').disabled=false; }
}
function download(blob,ext) {
  const a=document.createElement('a');
  a.download='github-stats-'+current.user.login+'.'+ext;
  a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function card() {
  if(!current)return;
  const canvas=document.createElement('canvas');
  canvas.width=1200;canvas.height=630;
  const ctx=canvas.getContext('2d');
  const theme=getComputedStyle(document.documentElement);
  const ink=name=>theme.getPropertyValue('--'+name).trim();
  ctx.fillStyle=ink('bg');ctx.fillRect(0,0,1200,630);
  function line(text,x,y,size,color,max=1040){
    ctx.fillStyle=color;ctx.font='600 '+size+'px '+(size>=40?'Georgia, serif':'system-ui');ctx.fillText(text,x,y,max);
  }
  line('GITHUB STATS'+(current.sample?'    /    SAMPLE DATA':''),72,86,24,ink('accent'));
  line('@'+current.user.login,72,195,70,ink('fg'));
  metrics(current).forEach((v,i)=>{
    line(number(v),72+i*215,340,47,ink('fg'),196);
    line(labels[i],72+i*215,388,22,ink('muted'),200);
  });
  let x=72;
  const t=Stats.totals(current.repos || []);
  t.langs.forEach(([,n],i)=>{
    const width=n*1056/t.own.length;ctx.fillStyle=colors[Math.min(i,6)];ctx.fillRect(x,465,width,16);x+=width;
  });
  line(t.langs.slice(0,5).map(([l,n])=>l+' '+n).join('   ·   '),72,531,24,ink('fg'));
  line('Stars, forks and languages across '+t.own.length+' loaded non-forks   /   '+fmt(Date.now()),72,586,20,ink('muted'));
  canvas.toBlob(blob=>download(blob,'png'));
}
$('search').onsubmit=e=>{e.preventDefault();load($('username').value.trim().replace(/^@/,''));};
$('against').onsubmit=e=>{e.preventDefault();compare($('second').value.trim().replace(/^@/,''));};
$('overview').onclick=()=>setTab(false);
$('compare').onclick=()=>{setTab(true);if(current?.sample){$('second').value='river-example';compare('river-example');}};
for(const id of ['order','limit']) $(id).onchange=()=>{sync();activity();};
$('retry').onclick=activity;
for(const id of ['filter','sort','scope']) $(id).oninput=()=>{visible=10;table();};
$('more').onclick=()=>{visible+=20;table();};
$('png').onclick=card;
$('json').onclick=()=>{
  if(!current)return;
  const exportData=d=>d && ({...d,metrics:Object.fromEntries(labels.map((l,i)=>[l,metrics(d)[i]??null]))});
  download(new Blob([JSON.stringify({generatedAt:new Date(),profile:exportData(current),comparison:exportData(rival)},null,2)],{type:'application/json'}),'json');
};
$('share').onclick=async()=>{
  if(!current)return;
  if(!location.protocol.startsWith('http')){
    const query=new URL(locationFor()).search.slice(1);
    window.prompt('Open the same preview file and append this fragment to its address', '#'+query);
    return;
  }
  try {await navigator.clipboard.writeText(locationFor());notify('Link copied'+(current.sample?' · Sample data':''));}
  catch {window.prompt('Copy profile URL',locationFor());}
};
const root=document.documentElement;
try {root.classList.toggle('light',localStorage.getItem('ghstats-theme')==='light');} catch {}
$('theme').onclick=()=>{
  const light=root.classList.toggle('light');
  try {localStorage.setItem('ghstats-theme',light?'light':'dark');} catch {}
};
const params=new URLSearchParams(location.search || location.hash.slice(1));
if(['3','5','10','20'].includes(params.get('limit'))) $('limit').value=params.get('limit');
if(params.get('order')==='recent') $('order').value='recent';
load(params.get('user'),params.get('compare'));
