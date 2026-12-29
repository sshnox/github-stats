// Injected into a temporary copy of the dashboard only.
(async()=>{
  function check(ok,message){if(!ok)throw Error(message);}
  check(document.documentElement.scrollWidth<=innerWidth,'overflow');
  check(document.querySelectorAll('.weekgrid button').length===364,'calendar');
  $('compare').click();
  await new Promise(r=>setTimeout(r,10));
  check($('comparison').querySelectorAll('tbody tr').length===6,'compare');
  $('overview').click();
  $('filter').value='Rust';$('filter').oninput();
  check($('repos').textContent.includes('Rust'),'filter');
  $('filter').value='';$('filter').oninput();
  $('order').value='recent';$('limit').value='10';$('order').onchange();
  check($('coverage').textContent.includes('10/10'),'coverage');
  $('order').value='stars';$('limit').value='3';$('order').onchange();
  const light = location.search.includes('light');
  if(root.classList.contains('light')!==light)$('theme').click();
  check(root.classList.contains('light')===light,'theme');
  const palette=getComputedStyle(root);
  check(palette.getPropertyValue('--accent').trim()===(light?'#a53b18':'#ffb477'),'accent color');
  check(getComputedStyle(document.querySelector('h1')).fontFamily.includes('Georgia'),'heading font');
  const downloads=[];
  const original=download;
  download=(blob,ext)=>downloads.push({blob,ext});
  $('json').click();
  const snapshot=JSON.parse(await downloads[0].blob.text());
  check(snapshot.profile.activity.covered.length===3,'JSON coverage');
  // Read the export canvas directly before encoding. A second async bitmap
  // decode can outlive headless Chrome's virtual-time budget.
  let rgb;
  const encode=HTMLCanvasElement.prototype.toBlob;
  HTMLCanvasElement.prototype.toBlob=function(...args){
    rgb=this.getContext('2d').getImageData(0,0,1,1).data.slice(0,3).join(',');
    return encode.apply(this,args);
  };
  $('png').click();
  HTMLCanvasElement.prototype.toBlob=encode;
  check(rgb===(light?'245,241,233':'24,23,21'),'export theme');
  for(let i=0;i<80 && downloads.length<2;i++)await new Promise(r=>setTimeout(r,25));
  check(downloads[1]?.blob.type==='image/png','PNG export');
  download=original;
  check(document.documentElement.scrollWidth<=innerWidth,'mobile width');
  document.body.dataset.check='passed';
})().catch(e=>document.body.dataset.failure=e.message);
