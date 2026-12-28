/* Musa Store — app wiring: dashboard, drawer, categories, portfolio, feed.
   Settings: seed.settings se shuru, backend (admin panel) settings
   non-empty values se jeet-ti hain — applySettings() har setting ko
   frontend par asal dikhata hai. */
(function(){
'use strict';
var $=function(s,c){return (c||document).querySelector(s)};
var $$=function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var seed={projects:[],categories:[],videos:[],settings:{}};
var projects=[],videos=[],categories=[];
var settings={};
var settingsSaved=false; /* backend settings admin ne save ki hain (updatedAt) */

/* ---------- settings helpers ---------- */
function isObj(v){return v&&typeof v==='object'&&!Array.isArray(v)}
function nonEmpty(v){return v!==undefined&&v!==null&&v!==''&&!(Array.isArray(v)&&!v.length)}
/* deep merge: over ki non-empty values jeeten, khaali seed/default ko na mitayen.
   false/0 asal values hain (dashboard.auto=false) — woh jeet-ti hain. */
function mergeNonEmpty(base,over){
  if(!isObj(over))return base;
  var out=isObj(base)?JSON.parse(JSON.stringify(base)):{};
  Object.keys(over).forEach(function(k){
    var v=over[k];
    if(isObj(v))out[k]=mergeNonEmpty(out[k],v);
    else if(Array.isArray(v)){if(v.length||settingsSaved)out[k]=JSON.parse(JSON.stringify(v))}
    else if(nonEmpty(v)||v===false||v===0)out[k]=v;
  });
  return out;
}
/* seed.settings ka purana shape schema mein normalize karo */
function normalizeSeedSettings(s){
  s=s||{};
  var wa=(s.contact&&s.contact.whatsapp)||[];
  return {
    siteName:s.siteName||'', tagline:s.tagline||'', logo:s.logo||'',
    hero:{eyebrow:(s.hero&&(s.hero.eyebrow||s.hero.pill))||'',
          heading:(s.hero&&s.hero.heading)||'',
          subheading:(s.hero&&s.hero.subheading)||'',
          freeDemoText:(s.hero&&s.hero.freeDemoText)||''},
    dashboard:s.dashboard||{},
    contacts:s.contacts||{whatsapp1:(wa[0]&&wa[0].display)||'',whatsapp2:(wa[1]&&wa[1].display)||'',
                          phone:'',email:'',address:''},
    readyMessages:s.readyMessages||{},
    social:s.social||{}, socialAccounts:s.socialAccounts||[],
    services:s.services||[], courses:s.courses||[], sellingPoints:s.sellingPoints||[],
    reseller:isObj(s.reseller)?s.reseller:{url:s.resellerLogin||''},
    footerLine:s.footerLine||'', servicesText:s.servicesText||'', coursesText:s.coursesText||''
  };
}
function waIntl(display){
  var d=String(display||'').replace(/\D/g,'');
  if(!d)return '';
  if(d.charAt(0)==='0')d='92'+d.slice(1);
  return d;
}
function waNumber(which){
  var c=settings.contacts||{};
  return waIntl(which===2?c.whatsapp2:c.whatsapp1)||'923114033546';
}
function readyMsg(kind,vars){
  var m=(settings.readyMessages||{})[kind]||'';
  if(!m)m=(settings.readyMessages||{}).general||'Assalam o Alaikum, mujhe apne business ke liye website chahiye. Free demo bana dein.';
  vars=vars||{};
  return m.replace(/\{name\}/g,vars.name||'').replace(/\{category\}/g,vars.category||'');
}
function waLink(which,msg){return 'https://wa.me/'+waNumber(which)+'?text='+encodeURIComponent(msg)}
function setText(el,text){
  if(!el||!nonEmpty(text))return;
  /* wahi text ho to maujooda markup (gradient/bold spans) na todo */
  if(el.textContent.replace(/\s+/g,' ').trim()===String(text).replace(/\s+/g,' ').trim())return;
  el.textContent=text;
}
function setAll(sel,text){$$(sel).forEach(function(el){setText(el,text)})}

/* icon naam -> SVG sprite id (unknown = default spark) */
var ICONS={web:'layout',website:'layout',layout:'layout',social:'share',share:'share',
  crown:'star',premium:'star',star:'star',course:'book',book:'book',growth:'chart',
  chart:'chart',order:'cart',cart:'cart',admin:'services',services:'services',
  mobile:'phone',phone:'phone',shield:'shield',bolt:'spark',spark:'spark',
  heart:'gift',gift:'gift',clock:'check',check:'check',eye:'eye',globe:'globe',
  layers:'layers',chat:'chat',video:'video',play:'play',login:'login',arrow:'arrow'};
function iconSvg(name){return '<svg class="ms-icon"><use href="#ms-i-'+(ICONS[String(name||'').toLowerCase()]||'spark')+'"/></svg>'}
function byOrder(list){
  return (list||[]).map(function(x,i){return{x:x,i:i}}).sort(function(a,b){
    var oa=typeof a.x.order==='number'?a.x.order:999,ob=typeof b.x.order==='number'?b.x.order:999;
    return (oa-ob)||(a.i-b.i);
  }).map(function(o){return o.x});
}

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
function resellerUrl(){
  return (settings.reseller&&settings.reseller.url)||'https://zayhhfhhbhbhgbnhkk.github.io/musa-store-reseller/';
}
function openReseller(){
  var v=$('#resellerView'); if(!v)return;
  var f=$('#resellerFrame'),load=$('#resellerLoading');
  if(f&&f.getAttribute('src')!==resellerUrl()){
    if(load)load.style.display='grid';
    f.onload=function(){if(load)load.style.display='none'};
    f.src=resellerUrl();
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

/* ---------- applySettings: har admin setting frontend par ---------- */
function applySettings(){
  var s=settings,c=s.contacts||{},h=s.hero||{},r=s.reseller||{};
  if(nonEmpty(s.logo))$$('[data-logo]').forEach(function(el){
    if(el.tagName==='LINK')el.href=s.logo; else el.src=s.logo;
  });
  setAll('[data-site-name]',s.siteName);
  setAll('[data-tagline]',s.tagline);
  if(nonEmpty(s.siteName))document.title=s.siteName+' — Professional Websites, Social Media, Premium Accounts & Courses';
  setAll('[data-hero-eyebrow]',h.eyebrow);
  setAll('[data-hero-heading]',h.heading);
  setAll('[data-hero-subheading]',h.subheading);
  setAll('[data-free-demo-text]',h.freeDemoText);
  setAll('[data-free-demo-label]',(s.dashboard||{}).freeDemoLabel);
  /* dono WhatsApp numbers: links, tel, displayed numbers */
  $$('[data-wa]').forEach(function(a){
    a.href=waLink(parseInt(a.getAttribute('data-wa'),10)||1,
                  readyMsg(a.getAttribute('data-wa-msg')||'general'));
  });
  $$('[data-tel]').forEach(function(a){
    a.href='tel:+'+waNumber(parseInt(a.getAttribute('data-tel'),10)||1);
  });
  $$('[data-number]').forEach(function(el){
    setText(el,el.getAttribute('data-number')==='2'?c.whatsapp2:c.whatsapp1);
  });
  if(nonEmpty(c.whatsapp1)||nonEmpty(c.whatsapp2))
    setAll('[data-numbers-line]',[c.whatsapp1,c.whatsapp2].filter(nonEmpty).join('  |  '));
  var extra=$('[data-contact-extra]');
  if(extra){
    var bits=[c.phone,c.email,c.address].filter(nonEmpty);
    extra.hidden=!bits.length;
    if(bits.length)extra.textContent=bits.join('  |  ');
  }
  /* reseller card + view */
  setAll('[data-reseller-title]',r.title);
  setAll('[data-reseller-text]',r.text);
  setAll('[data-reseller-button]',r.button);
  if(nonEmpty(r.title))setAll('[data-reseller-subtitle]',(s.siteName||'Musa Store')+' partner panel');
  setAll('[data-footer-line]',s.footerLine);
  if(nonEmpty(s.servicesText))setText($('#servicesSub'),s.servicesText);
  if(nonEmpty(s.coursesText))setText($('#coursesSub'),s.coursesText);
  renderServices();renderCourses();renderSelling();renderSocial();renderStats();
}

/* ---------- render ---------- */
function stat(k,v){var el=document.querySelector('[data-stat="'+k+'"]');if(el)el.textContent=v}
function renderStats(){
  var demo=projects.filter(function(p){return p.status!=='live'}).length;
  var live=projects.filter(function(p){return p.status==='live'}).length;
  var d=settings.dashboard||{};
  function pick(override,auto){return (override!==null&&override!==undefined&&override!=='')?override:auto}
  stat('total',pick(d.totalOverride,projects.length));
  stat('demo',pick(d.demoOverride,demo));
  stat('live',pick(d.liveOverride,live));
}
function featureCard(item,opts){
  opts=opts||{};
  var name=item.name||item.title||'';
  var feats=(item.features||[]).map(function(f){
    return '<li>'+iconSvg('check')+' '+esc(f)+'</li>';
  }).join('');
  var btn='';
  if(opts.button&&(opts.forceButton||item.button||item.whatsappMessage)){
    var msg=(item.whatsappMessage||readyMsg('freeDemo',{name:name}))
      .replace(/\{name\}/g,name);
    btn='<a class="ms-btn ms-btn--primary ms-btn--sm" target="_blank" rel="noopener" href="'
      +esc(waLink(1,msg))+'">'+esc(item.button||'Chat on WhatsApp')+'</a>';
  }
  return '<article class="ms-feature-card ms-reveal is-visible">'
    +(opts.step?'<span class="ms-step-num">'+opts.step+'</span>':'')
    +'<div class="ms-feature-ico">'+iconSvg(item.icon)+'</div>'
    +'<h3>'+esc(name)+'</h3><p>'+esc(item.description||'')+'</p>'
    +(feats?'<ul class="ms-feature-list">'+feats+'</ul>':'')+btn+'</article>';
}
function renderList(gridId,list,opts){
  var g=$(gridId); if(!g)return;
  var items=byOrder(list);
  var section=g.closest('section');
  if(!items.length&&settingsSaved){if(section)section.style.display='none';g.innerHTML='';return}
  if(section)section.style.display='';
  if(!items.length)return; /* seed bhi khaali: static HTML cards rehne do */
  g.innerHTML=items.map(function(item,i){
    var o={button:opts.button,forceButton:opts.forceButton};
    if(opts.step)o.step=('0'+(i+1)).slice(-2);
    return featureCard(item,o);
  }).join('');
}
function renderServices(){renderList('#servicesGrid',settings.services,{button:true,forceButton:true})}
function renderCourses(){renderList('#coursesGrid',settings.courses,{button:true,forceButton:true})}
function renderSelling(){renderList('#sellingGrid',settings.sellingPoints,{button:true,step:true})}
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
   +'<a class="ms-btn ms-btn--ghost ms-btn--sm" target="_blank" rel="noopener" href="'+esc(waLink(1,readyMsg('project',{name:p.name})))+'">I Want This</a></div>'
   +'</div></article>';
}
function renderPortfolio(){
  var g=$('#portfolioGrid'); if(g)g.innerHTML=projects.map(projectCard).join('');
}
function renderSocial(){
  var row=$('#socialRow'); if(!row)return;
  var list=[],seen={};
  (settings.socialAccounts||[]).forEach(function(a){
    if(a&&nonEmpty(a.url)){list.push(a);seen[String(a.platform||a.name||'').toLowerCase()]=1;seen[a.url]=1}
  });
  var social=settings.social||{};
  Object.keys(social).forEach(function(platform){
    var url=social[platform];
    if(!nonEmpty(url)||seen[platform.toLowerCase()]||seen[url])return;
    list.push({platform:platform,name:platform.charAt(0).toUpperCase()+platform.slice(1),handle:'',url:url});
  });
  var section=row.closest('section');
  if(!list.length){
    if(settingsSaved){if(section)section.style.display='none';row.innerHTML='';return}
    if(section)section.style.display='';
    row.innerHTML='<p class="ms-section-sub">Follow '+(esc(settings.siteName||'Musa Store'))+' on WhatsApp for daily updates and new demos.</p>';
    return;
  }
  if(section)section.style.display='';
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
  $('#pvWhats').href=waLink(1,readyMsg('project',{name:p.name}));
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
  $('#catWhats').href=waLink(1,readyMsg('category',{category:c.name}));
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
function nameVideos(){
  var catName={}; categories.forEach(function(c){catName[c.id]=c.name});
  videos.forEach(function(v){v.categoryName=v.categoryName||catName[v.category]||v.category});
}
function applyData(){
  projects=seed.projects||[]; categories=seed.categories||[]; videos=seed.videos||[];
  settings=normalizeSeedSettings(seed.settings);
  nameVideos();
  applySettings();
  renderPortfolio();renderVideoCards();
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
      MusaDB.getSettings?MusaDB.getSettings():null,
      MusaDB.getCategories?MusaDB.getCategories():[]
    ]).then(function(r){
      /* settings pehle: baaki renders naye numbers/messages use karen.
         Sirf admin-saved settings (updatedAt) seed par jeeten, warna
         backend defaults seed ki asal values ko na badlen. */
      if(r[2]&&r[2].updatedAt){
        settingsSaved=true;
        settings=mergeNonEmpty(settings,r[2]);
      }
      /* projects: backend non-empty to poori admin list hi final */
      if(r[0]&&r[0].length){projects=r[0].map(function(p){return{id:p.id,name:p.name||p.title,status:p.status||'demo',link:p.link||p.url,logo:p.logo,image:p.image||p.screenshot,screenshots:p.screenshots||[],category:p.category,description:p.description,features:p.features||[]}})}
      /* categories: backend non-empty to seed ki jagah wohi */
      if(r[3]&&r[3].length){categories=r[3]}
      /* videos: same id admin wali replace kare, nayi aage add hon */
      if(r[1]&&r[1].length){
        var fresh=[];
        r[1].forEach(function(bv){
          var v={id:bv.id,title:bv.title,category:bv.category,categoryName:bv.categoryName||'',
                 src:bv.src||bv.url,desc:bv.desc||bv.description,poster:bv.poster||bv.thumb||bv.thumbnail||''};
          var i=videos.findIndex(function(x){return x.id===v.id});
          if(i>-1){
            var old=videos[i];
            videos[i]={id:v.id,title:v.title||old.title,category:v.category||old.category,
                       categoryName:v.categoryName||old.categoryName||'',
                       src:v.src||old.src,desc:v.desc||old.desc,poster:v.poster||old.poster||''};
          }else fresh.push(v);
        });
        videos=fresh.concat(videos);
      }
      nameVideos();
      applySettings();
      renderPortfolio();renderVideoCards();
      if($('#categoriesView')&&$('#categoriesView').classList.contains('is-open'))renderCategories($('#catSearch')?$('#catSearch').value:'');
    }).catch(function(err){console.warn('[MusaStore] backend merge fail, seed data chal raha hai',err)});
  }catch(err){console.warn('[MusaStore] backend init fail',err)}
}
fetch('data/seed.json').then(function(r){return r.json()}).then(function(d){
  seed=d;applyData();mergeBackend();
}).catch(function(err){
  console.warn('[MusaStore] seed load fail',err);applyData();mergeBackend();
});
})();
