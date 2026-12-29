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
  if(location.search.includes('light'))$('theme').click();
  document.body.dataset.check='passed';
})().catch(e=>document.body.dataset.failure=e.message);
