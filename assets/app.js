/* Musa Store — app wiring: dashboard, drawer, categories, portfolio, feed */
(function(){
'use strict';
var $=function(s,c){return (c||document).querySelector(s)};
var $$=function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var WA='923114033546';
var seed={projects:[],categories:[],videos:[],settings:{}};
var projects=[],videos=[],categories=[];

/* ---------- drawer ---------- */
function setDrawer(open){
  var d=$('#drawer'),o=$('#drawerOverlay'),b=$('#burgerBtn');
  if(!d)return;
  d.classList.toggle('is-open',open); if(o)o.classList.toggle('is-open',open);
  document.body.classList.toggle('ms-drawer-open',open);
  d.setAttribute('aria-hidden',open?'false':'true');
  if(b)b.setAttribute('aria-expanded',open?'true':'false');
}
document.addEventListener('click',function(e){
  if(e.target.closest('#burgerBtn')){setDrawer(!$('#drawer').classList.contains('is-open'));return}
  if(e.target.closest('#drawerClose')||e.target.id==='drawerOverlay'){setDrawer(false);return}
  var nav=e.target.closest('[data-nav]');
  if(nav){
    var k=nav.getAttribute('data-nav'); setDrawer(false);
    if(k==='resellers-login'){e.preventDefault();openReseller();return}
    if(k==='videos'){e.preventDefault();openVideosFeed();return}
    if(k==='create-category'){e.preventDefault();openCategories();return}
    var map={services:'#services','selling-point':'#selling-point',courses:'#courses',contact:'#contact',social:'#social',dashboard:'#dashboard',portfolio:'#portfolio'};
    if(map[k]){e.preventDefault();var t=$(map[k]);if(t)t.scrollIntoView({behavior:'smooth'})}
  }
});


/* ---------- videos feed + reseller internal view ---------- */
function openVideosFeed(){
  if(window.MusaFeed){MusaFeed.open(feedVideos(),0)}
}
var RESELLER_URL='https://zayhhfhhbhbhgbnhkk.github.io/musa-store-reseller/';
function openReseller(){
  var v=$('#resellerView'); if(!v)return;
  var f=$('#resellerFrame'),load=$('#resellerLoading');
  if(f&&!f.getAttribute('src')){
    if(load)load.style.display='grid';
    f.onload=function(){if(load)load.style.display='none'};
    f.src=RESELLER_URL;
  }
  v.classList.add('is-open'); document.body.classList.add('ms-lock');
}
function closeReseller(){
  var v=$('#resellerView'); if(v)v.classList.remove('is-open');
  document.body.classList.remove('ms-lock');
}

/* ---------- reveal ---------- */
function reveal(){
  var io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){en.target.classList.add('is-visible');io.unobserve(en.target)}})},{threshold:.12});
  $$('.ms-reveal:not(.is-visible)').forEach(function(el){io.observe(el)});
}

/* ---------- render ---------- */
function stat(k,v){var el=document.querySelector('[data-stat="'+k+'"]');if(el)el.textContent=v}
function renderStats(){
  var demo=projects.filter(function(p){return p.status!=='live'}).length;
  var live=projects.filter(function(p){return p.status==='live'}).length;
  stat('total',projects.length);stat('demo',demo);stat('live',live);
}
function projectCard(p){
  var live=p.status==='live';
  return '<article class="ms-project-card ms-reveal is-visible" data-project="'+esc(p.id)+'">'
   +'<div class="ms-project-media"><img loading="lazy" src="'+esc(p.image||p.logo||'')+'" alt="'+esc(p.name)+'">'
   +'<span class="ms-badge '+(live?'ms-badge--live':'ms-badge--demo')+'">'+(live?'Live':'Demo')+'</span></div>'
   +'<div class="ms-project-body"><div class="ms-project-head">'
   +(p.logo?'<img class="ms-project-logo" loading="lazy" src="'+esc(p.logo)+'" alt="">':'')
   +'<div><h3 class="ms-project-title">'+esc(p.name)+'</h3><p class="ms-project-cat">'+esc(p.category||'')+'</p></div></div>'
   +'<p class="ms-project-desc">'+esc(p.description||'')+'</p>'
   +'<div class="ms-project-actions"><button class="ms-btn ms-btn--primary ms-btn--sm" data-open-project="'+esc(p.id)+'">View '+(live?'Website':'Demo')+'</button>'
   +'<a class="ms-btn ms-btn--ghost ms-btn--sm" target="_blank" rel="noopener" href="https://wa.me/'+WA+'?text='+encodeURIComponent('Assalam o Alaikum, mujhe '+p.name+' jaisi website chahiye. Free demo bana dein.')+'">I Want This</a></div>'
   +'</div></article>';
}
function renderPortfolio(){
  var g=$('#portfolioGrid'); if(g)g.innerHTML=projects.map(projectCard).join('');
}
function renderSocial(list){
  var row=$('#socialRow'); if(!row)return;
  if(!list||!list.length){row.innerHTML='<p class="ms-section-sub">Follow Musa Store on WhatsApp for daily updates and new demos.</p>';return}
  row.innerHTML=list.map(function(s){
    return '<a class="ms-social-chip" target="_blank" rel="noopener" href="'+esc(s.url||'#')+'"><span class="ms-social-meta"><b>'+esc(s.name||s.platform||'')+'</b><small>'+esc(s.handle||'')+'</small></span></a>';
  }).join('');
}
function renderVideoCards(){
  var g=$('#videosGrid'); if(!g)return;
  g.innerHTML=videos.slice(0,12).map(function(v,i){
    return '<article class="ms-video-card" data-feed-index="'+i+'" tabindex="0"><div class="ms-video-thumb">'
     +(v.poster?'<img loading="lazy" src="'+esc(v.poster)+'" alt="">':'')
     +'<svg class="ms-icon"><use href="#ms-i-play"/></svg></div><h3 class="ms-video-title">'+esc(v.title)+'</h3></article>';
  }).join('');
}

/* ---------- project viewer ---------- */
function openProject(id){
  var p=projects.filter(function(x){return x.id===id})[0]; if(!p)return;
  var v=$('#projectViewer'); if(!v)return;
  $('#pvTitle').textContent=p.name;
  $('#pvFrame').src=p.link||'about:blank';
  $('#pvOpen').href=p.link||'#';
  $('#pvWhats').href='https://wa.me/'+WA+'?text='+encodeURIComponent('Assalam o Alaikum, mujhe '+p.name+' jaisi website chahiye. Free demo bana dein.');
  v.classList.add('is-open'); document.body.classList.add('ms-lock');
}
function closeProject(){
  var v=$('#projectViewer'); if(!v)return;
  v.classList.remove('is-open'); $('#pvFrame').src='about:blank';
  document.body.classList.remove('ms-lock');
}

/* ---------- categories view ---------- */
function openCategories(){
  var v=$('#categoriesView'); if(!v)return;
  v.classList.add('is-open'); document.body.classList.add('ms-lock');
  renderCategories('');
  var s=$('#catSearch'); if(s){s.value='';setTimeout(function(){s.focus()},350)}
}
function closeCategories(){
  var v=$('#categoriesView'); if(v)v.classList.remove('is-open');
  document.body.classList.remove('ms-lock');
}
function renderCategories(q){
  var g=$('#catGrid'); if(!g)return;
  q=(q||'').toLowerCase();
  var list=categories.filter(function(c){return !q||c.name.toLowerCase().indexOf(q)>-1});
  g.innerHTML=list.map(function(c){
    return '<button class="ms-cat-card" data-category="'+esc(c.id)+'"><span class="ms-cat-name">'+esc(c.name)+'</span>'
     +'<span class="ms-cat-tag">'+esc(c.tag||'Website + ordering + admin panel')+'</span></button>';
  }).join('')||'<p class="ms-section-sub">No category found. Message us on WhatsApp, we will make it for you.</p>';
}
function openCategory(id){
  var c=categories.filter(function(x){return x.id===id})[0]; if(!c)return;
  var idx=videos.findIndex(function(v){return v.id===id});
  var demos=(c.demos||[]).map(function(did){return projects.filter(function(p){return p.id===did})[0]}).filter(Boolean);
  $('#catDetailTitle').textContent=c.name+' Website';
  $('#catDetailDemos').innerHTML=demos.map(projectCard).join('');
  $('#catWhats').href='https://wa.me/'+WA+'?text='+encodeURIComponent('Assalam o Alaikum, mujhe apne '+c.name+' business ke liye website chahiye. Free demo bana dein.');
  var watch=$('#catWatch');
  watch.onclick=function(){ if(window.MusaFeed)MusaFeed.open(feedVideos(),Math.max(0,idx)) };
  $('#catDetail').classList.add('is-open');
  $('#catDetail').scrollIntoView({behavior:'smooth'});
}
function feedVideos(){
  return videos.map(function(v){return{id:v.id,title:v.title,category:v.categoryName||v.category,src:v.src,desc:v.desc||'Free demo first. Pasand aaye tab deal final.',poster:v.poster||''}});
}

/* ---------- events ---------- */
document.addEventListener('click',function(e){
  var op=e.target.closest('[data-open-project]');
  if(op){openProject(op.getAttribute('data-open-project'));return}
  if(e.target.closest('#pvClose')){closeProject();return}
  if(e.target.closest('[data-open-videos]')){openVideosFeed();return}
  if(e.target.closest('#resellerBack')){closeReseller();return}
  if(e.target.closest('#btnCreateWebsite')){openCategories();return}
  if(e.target.closest('#catClose')){closeCategories();return}
  var cat=e.target.closest('[data-category]');
  if(cat){openCategory(cat.getAttribute('data-category'));return}
  var vc=e.target.closest('[data-feed-index]');
  if(vc&&window.MusaFeed){MusaFeed.open(feedVideos(),parseInt(vc.getAttribute('data-feed-index'),10)||0);return}
  if(e.target.closest('#btnVideos')){
    var panel=$('#videosPanel'),btn=$('#btnVideos');
    var open=panel&&panel.classList.toggle('is-open');
    if(btn)btn.setAttribute('aria-expanded',open?'true':'false');
    if(panel)panel.setAttribute('aria-hidden',open?'false':'true');
    if(open&&window.MusaFeed){MusaFeed.open(feedVideos(),0)}
  }
});
document.addEventListener('input',function(e){
  if(e.target.id==='catSearch')renderCategories(e.target.value);
});
document.addEventListener('keydown',function(e){
  if(e.key==='Escape'){setDrawer(false);closeProject();closeCategories();closeReseller()}
});

/* ---------- data load: seed + backend merge ---------- */
function applyData(){
  projects=seed.projects||[]; categories=seed.categories||[]; videos=seed.videos||[];
  var catName={}; categories.forEach(function(c){catName[c.id]=c.name});
  videos.forEach(function(v){v.categoryName=catName[v.category]||v.category});
  renderStats();renderPortfolio();renderVideoCards();
  renderSocial((seed.settings&&seed.settings.socialAccounts)||[]);
  reveal();
}
function mergeBackend(){
  if(!window.MusaDB)return;
  try{
    MusaDB.init().then(function(st){console.log('[MusaStore] backend',st)});
    if(MusaDB.guestId)MusaDB.guestId();
    Promise.all([
      MusaDB.getProjects?MusaDB.getProjects():[],
      MusaDB.getVideos?MusaDB.getVideos():[],
      MusaDB.getSettings?MusaDB.getSettings():null
    ]).then(function(r){
      if(r[0]&&r[0].length){projects=r[0].map(function(p){return{id:p.id,name:p.name||p.title,status:p.status||'demo',link:p.link||p.url,logo:p.logo,image:p.image||p.screenshot,category:p.category,description:p.description,features:p.features||[]}})}
      if(r[1]&&r[1].length){var extra=r[1].map(function(v){return{id:v.id,title:v.title,category:v.category,src:v.src||v.url,desc:v.desc||v.description,poster:v.poster||v.thumbnail}});
        var seen={};videos.forEach(function(v){seen[v.id]=1});
        extra.forEach(function(v){if(!seen[v.id])videos.unshift(v)});}
      if(r[2]&&r[2].socialAccounts&&r[2].socialAccounts.length)renderSocial(r[2].socialAccounts);
      renderStats();renderPortfolio();renderVideoCards();
    }).catch(function(err){console.warn('[MusaStore] backend merge fail, seed data chal raha hai',err)});
  }catch(err){console.warn('[MusaStore] backend init fail',err)}
}
fetch('data/seed.json').then(function(r){return r.json()}).then(function(d){
  seed=d;applyData();mergeBackend();
}).catch(function(err){
  console.warn('[MusaStore] seed load fail',err);applyData();mergeBackend();
});
})();
