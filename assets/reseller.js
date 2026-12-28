/* ==========================================================================
   MUSA STORE — Reseller panel, native inside this website.
   No iframe, no separate URL: the panel opens as a full-screen view
   over the dashboard and the Back button returns to the dashboard.

   Same backend as before (Firebase project musa-whatsapp-bot):
     msr_users/{uid}    reseller account + allowed sections (permissions)
     msr_claimed/{id}   hide record, readable by every logged-in reseller
     msr_claims/{id}    full detail + who took it (own history only)
   Lead data (copied into this site):
     data/reseller/counts.json
     data/reseller/leads-<section>.json
     data/reseller/targets-index.json
   One tap on the message button = lead auto-claims, hides from every
   other reseller and lands in My History. Saving runs in the
   background with a retry queue, so the message app opens instantly.
   ========================================================================== */
(function(){
'use strict';

/* ---------- sections (order = dashboard order) ---------- */
var SECTIONS={
  t1:{name:'Best Chance Leads',desc:'Highest-chance leads first. Open a country, then a city, then the leads.',icon:'pin'},
  t2:{name:'Top Leads',desc:'Strong-chance leads. Open a country, then a city, then the leads.',icon:'pin'},
  t3:{name:'More Leads',desc:'More leads from every country and city. Country, then city, then leads.',icon:'pin'},
  t4:{name:'All Leads',desc:'All remaining leads. Open a country, then a city, then the leads.',icon:'pin'},
  ff:{name:'Factories',desc:'Factories and manufacturers in Pakistan and abroad. Pipe, plastic, textile and industrial units.',icon:'factory'},
  fsd:{name:'Faisalabad',desc:'Faisalabad first: every area, every business. Area first, then category, then leads.',icon:'pin'},
  sgr:{name:'Sargodha Restaurants',desc:'Sargodha restaurants, pizza, fast food, cafes and bakeries for menu and WhatsApp ordering websites.',icon:'pizza'},
  dec:{name:'Decoration',desc:'Decoration businesses for shop, restaurant and business openings, weddings and events.',icon:'balloon'},
  hot:{name:'Hot Website Countries',desc:'Countries with the highest website demand: Gulf, Malaysia, Thailand, Egypt, Turkey and more.',icon:'globe'},
  pks:{name:'Pakistan Sellers',desc:'Small Pakistani sellers and cloth brands without their own website. Product listing plus WhatsApp orders.',icon:'shirt'},
  eml:{name:'Email Leads',desc:'Big businesses worldwide without a website. One tap opens your email app with subject and message ready.',icon:'mail'},
  web:{name:'Website Leads',desc:'Businesses that need a professional website.',icon:'globe'},
  meta:{name:'Meta Ads Leads',desc:'Businesses for animation ad videos and Meta ads.',icon:'megaphone'},
  tb:{name:'TradeBull Leads',desc:'Small Forex, Deriv and Binance Futures traders.',icon:'chart'},
  job:{name:'Work Wanted',desc:'People looking for online work.',icon:'briefcase'},
  need:{name:'Website Wanted',desc:'People who posted that they need a website.',icon:'search'},
  smg:{name:'Smog Hub / Smoke Hub',desc:'Smog Hub and Smoke Hub shops in Faisalabad, Sargodha, Lahore, Rawalpindi and abroad.',icon:'store'}
};
var SECTION_ORDER=Object.keys(SECTIONS);
var TARGET_SECS=['t1','t2','t3','t4'];
function isTarget(k){return TARGET_SECS.indexOf(k)>-1}
/* sections that group by category before country/city (as before) */
var HAS_CAT=['web','need','meta','ff','fsd','sgr','smg','dec','hot','pks','eml'];
var DATA_BASE='data/reseller/';
var PAGE_CARDS=24,PAGE_ROWS=60;

/* ---------- icons (inline SVG, stroke) ---------- */
var ICONS={
globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z"/>',
chart:'<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
search:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
briefcase:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
factory:'<path d="M3 21V10l6 4v-4l6 4V5h4v16z"/><path d="M2 21h20M7 17h2M12 17h2M17 17h2"/>',
megaphone:'<path d="M3 11v3l4 1 2 5h2l-1.8-5.2L21 18V5L7 10H3z"/>',
pizza:'<path d="M12 21L3 6a15 15 0 0 1 18 0z"/><circle cx="10" cy="10" r="1.6"/><circle cx="14.5" cy="13" r="1.6"/>',
food:'<path d="M5 3v8M9 3v8M7 11v10M17 3c-2 0-3 3-3 6 0 2 1 3 3 3v9"/>',
car:'<path d="M5 16l1.5-6A2 2 0 0 1 8.4 8.5h7.2a2 2 0 0 1 1.9 1.5L19 16M4 16h16v4h-2.5M4 20h2.5M7.5 20h9"/><circle cx="7.5" cy="17.5" r="1.4"/><circle cx="16.5" cy="17.5" r="1.4"/>',
wash:'<path d="M5 17l1.4-5.4A2 2 0 0 1 8.3 10h7.4a2 2 0 0 1 1.9 1.6L19 17M4 17h16M6 21v-4M18 21v-4"/><path d="M8 6c0-1.5 1.5-1.5 1.5-3M13 6c0-1.5 1.5-1.5 1.5-3"/>',
scissors:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.5 8L20 19M8.5 16L20 5"/>',
phone:'<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
shirt:'<path d="M8 4L3 8l3 3 2-1.5V20h8V9.5L18 11l3-3-5-4a4 4 0 0 1-8 0z"/>',
gem:'<path d="M7 3h10l4 6-9 12L3 9z"/><path d="M3 9h18M12 21L8.5 9 12 3l3.5 6z"/>',
medical:'<path d="M12 4v16M4 12h16"/><rect x="3" y="3" width="18" height="18" rx="4"/>',
home:'<path d="M3 11l9-8 9 8M5 9.5V21h14V9.5"/>',
school:'<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.5V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.5M22 9v5"/>',
hotel:'<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M10 21v-4h4v4"/>',
store:'<path d="M4 7l1.5-4h13L20 7M4 7a3 3 0 0 0 6 0 3 3 0 0 0 4 0 3 3 0 0 0 6 0M5 10v11h14V10M9.5 21v-6h5v6"/>',
sofa:'<path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3M3 13a2 2 0 0 1 4 0v1h10v-1a2 2 0 0 1 4 0v4H3zM5 20v-3M19 20v-3"/>',
cake:'<path d="M4 21h16M5 21v-6h14v6M5 15c2 1.6 4-1.6 7 0s5-1.6 7 0M12 11V8M12 5.5a1.5 1.5 0 1 0 0-.01"/>',
wrench:'<path d="M14.7 6.3a4.5 4.5 0 0 0-6 6L3 18l3 3 5.7-5.7a4.5 4.5 0 0 0 6-6L14 13l-3-3z"/>',
shield:'<path d="M12 3l8 3v6c0 4.5-3.2 7.7-8 9-4.8-1.3-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
paint:'<rect x="3" y="3" width="13" height="7" rx="1"/><path d="M16 6h4v5h-9v3M10 14h2v7h-2z"/>',
tile:'<rect x="3" y="3" width="8" height="8"/><rect x="13" y="3" width="8" height="8"/><rect x="3" y="13" width="8" height="8"/><rect x="13" y="13" width="8" height="8"/>',
msg:'<path d="M21 12a9 9 0 1 1-4-7.5L21 3l-1.3 4A8.96 8.96 0 0 1 21 12z"/><path d="M8.5 10.5c.5 2.5 2.5 4.5 5 5l1.5-1.5 3 1.5c-.3 1.7-1.6 2.5-3.5 2.3C9.8 17.2 6.8 14.2 6.2 9.5 6 7.6 6.8 6.3 8.5 6L10 9z"/>',
cam:'<rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8 7l1.5-3h5L16 7"/>',
play:'<circle cx="12" cy="12" r="9"/><path d="M10 8.5l6 3.5-6 3.5z"/>',
at:'<circle cx="12" cy="12" r="4"/><path d="M16 12v1.5a2.5 2.5 0 0 0 5 0V12a9 9 0 1 0-3.5 7.1"/>',
pin:'<path d="M12 21s-7-5.5-7-11a7 7 0 0 1 14 0c0 5.5-7 11-7 11z"/><circle cx="12" cy="10" r="2.6"/>',
users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.4 3.4-5 6.5-5s5.7 1.6 6.5 5M16 5a3.5 3.5 0 0 1 0 6.6M17.5 15.3c2 .6 3.4 2.1 4 4.7"/>',
copy:'<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
send:'<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>',
sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
gym:'<path d="M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11"/>',
balloon:'<path d="M12 3a6 7 0 0 1 6 7c0 4-3.5 7-6 7s-6-3-6-7a6 7 0 0 1 6-7z"/><path d="M10.5 17h3l-1.5 2zM12 19c0 1.5-1.5 1.5-1.5 3"/>',
mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
arrow:'<path d="M4 12h15M13 6l6 6-6 6"/>',
chev:'<path d="M9 5l7 7-7 7"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
logout:'<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 8l-4 4 4 4M6 12h11"/>',
check:'<path d="M4 12.5l5 5L20 6.5"/>',
layers:'<path d="M12 3l9 5-9 5-9-5z"/><path d="M3.5 13L12 17.5 20.5 13"/>',
alert:'<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18.5v.01"/>',
ext:'<path d="M14 4h6v6M20 4L11 13M9 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3"/>'
};
function icon(n){return '<svg class="rs-icon" viewBox="0 0 24 24" aria-hidden="true">'+(ICONS[n]||ICONS.store)+'</svg>'}
var FLAGS={US:'us',Czechia:'cz',Eswatini:'sz',Lesotho:'ls',Lithuania:'lt',Malta:'mt',Pakistan:'pk',India:'in','United States':'us',USA:'us',America:'us',Canada:'ca','Saudi Arabia':'sa','United Arab Emirates':'ae',UAE:'ae','United Kingdom':'gb',UK:'gb',Iran:'ir',Nepal:'np',Oman:'om',Bangladesh:'bd',Nigeria:'ng',Kenya:'ke',Ghana:'gh',Malaysia:'my',Indonesia:'id','Sri Lanka':'lk',Philippines:'ph',Thailand:'th',Egypt:'eg',Morocco:'ma',Tanzania:'tz',Qatar:'qa',Kuwait:'kw',Vietnam:'vn',Turkey:'tr','South Africa':'za',Uganda:'ug',Australia:'au',France:'fr',Germany:'de',China:'cn',Japan:'jp',Brazil:'br',Mexico:'mx',Spain:'es',Italy:'it',Netherlands:'nl',Singapore:'sg',Iraq:'iq',Jordan:'jo',Lebanon:'lb',Yemen:'ye',Afghanistan:'af',Myanmar:'mm',Cambodia:'kh',Ethiopia:'et',Cameroon:'cm',Zambia:'zm',Zimbabwe:'zw',Mozambique:'mz',Angola:'ao',Algeria:'dz',Tunisia:'tn',Libya:'ly',Sudan:'sd',Somalia:'so',Rwanda:'rw',Malawi:'mw',Botswana:'bw',Namibia:'na',Senegal:'sn','Ivory Coast':'ci',Mali:'ml','Burkina Faso':'bf',Niger:'ne',Chad:'td',Benin:'bj',Togo:'tg',Guinea:'gn',Liberia:'lr','Sierra Leone':'sl',Mauritania:'mr',Gambia:'gm',Gabon:'ga',Congo:'cg','DR Congo':'cd',Madagascar:'mg',Mauritius:'mu',Seychelles:'sc',Bahrain:'bh',Cyprus:'cy',Georgia:'ge',Armenia:'am',Azerbaijan:'az',Kazakhstan:'kz',Uzbekistan:'uz',Kyrgyzstan:'kg',Tajikistan:'tj',Turkmenistan:'tm',Mongolia:'mn',Bhutan:'bt',Maldives:'mv',Brunei:'bn',Laos:'la','South Korea':'kr',Korea:'kr',Taiwan:'tw','Hong Kong':'hk','New Zealand':'nz',Ireland:'ie',Portugal:'pt',Greece:'gr',Poland:'pl',Romania:'ro',Hungary:'hu','Czech Republic':'cz',Slovakia:'sk',Croatia:'hr',Serbia:'rs',Bulgaria:'bg',Ukraine:'ua',Russia:'ru',Sweden:'se',Norway:'no',Denmark:'dk',Finland:'fi',Belgium:'be',Switzerland:'ch',Austria:'at',Argentina:'ar',Chile:'cl',Colombia:'co',Peru:'pe',Venezuela:'ve',Ecuador:'ec',Bolivia:'bo',Paraguay:'py',Uruguay:'uy',Panama:'pa','Costa Rica':'cr',Guatemala:'gt',Honduras:'hn','El Salvador':'sv',Nicaragua:'ni',Cuba:'cu',Jamaica:'jm',Bahamas:'bs',Barbados:'bb','Trinidad and Tobago':'tt',Guyana:'gy',Suriname:'sr',Belize:'bz',Haiti:'ht','Dominican Republic':'do','Puerto Rico':'pr'};

/* ---------- small helpers ---------- */
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function fmt(n){return (Number(n)||0).toLocaleString('en-US')}
function fmtDate(ts){try{var d=ts&&ts.toDate?ts.toDate():new Date(ts);if(isNaN(d))return'';return d.toLocaleString('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'})}catch(e){return''}}
function normUrl(raw){raw=String(raw||'').trim();if(raw&&!/^[a-z][a-z0-9+.-]*:/i.test(raw))raw='https://'+raw.replace(/^\/+/,'');return raw}
var IS_ANDROID=(typeof navigator!=='undefined')&&/Android/i.test(navigator.userAgent||'');
function appIntent(httpsUrl,pkg){
  try{var u=new URL(httpsUrl);
    return 'intent://'+u.host+u.pathname+u.search+'#Intent;scheme=https;package='+pkg+';S.browser_fallback_url='+encodeURIComponent(httpsUrl)+';end';
  }catch(e){return httpsUrl}
}
function chLabel(c){var m={whatsapp:'WhatsApp',email:'Email',facebook:'Facebook',instagram:'Instagram',threads:'Threads',x:'X',youtube:'YouTube',olx:'OLX',linkedin:'LinkedIn',airtasker:'Airtasker'};return m[String(c||'').toLowerCase()]||String(c||'Online')}
function chIcon(c){c=String(c||'').toLowerCase();if(c==='email')return'mail';if(c==='whatsapp')return'msg';if(c==='instagram')return'cam';if(c==='youtube')return'play';if(c==='threads'||c==='x'||c==='twitter')return'at';return'users'}

/* ---------- business identity (real logo if data has one, else initials) ---------- */
var BIZ_COLORS={'Pizza / Food':['linear-gradient(135deg,#fb923c,#dc2626)','#dc2626'],'Factory / Unit':['linear-gradient(135deg,#64748b,#1e293b)','#334155'],'Textile / Garments':['linear-gradient(135deg,#a855f7,#6d28d9)','#7c3aed'],'Mobile Shop':['linear-gradient(135deg,#38bdf8,#0369a1)','#0284c7'],'Pharmacy / Medical':['linear-gradient(135deg,#34d399,#047857)','#059669'],'Salon / Beauty':['linear-gradient(135deg,#f472b6,#be185d)','#db2777'],'Furniture':['linear-gradient(135deg,#d97706,#92400e)','#b45309'],'Smog Hub':['linear-gradient(135deg,#64748b,#1e293b)','#475569'],'Rent a Car':['linear-gradient(135deg,#facc15,#ea580c)','#ea580c'],'School / Academy':['linear-gradient(135deg,#60a5fa,#1d4ed8)','#2563eb'],'Gym / Fitness':['linear-gradient(135deg,#f87171,#991b1b)','#b91c1c'],'Property Dealer':['linear-gradient(135deg,#2dd4bf,#0f766e)','#0d9488'],'Solar / Electric':['linear-gradient(135deg,#fbbf24,#d97706)','#d97706'],'Marriage Hall':['linear-gradient(135deg,#e879f9,#86198f)','#a21caf'],'Sanitary / Tiles / Building Material':['linear-gradient(135deg,#94a3b8,#334155)','#475569'],'Steel / Engineering':['linear-gradient(135deg,#78716c,#292524)','#44403c'],'Packaging / Plastic':['linear-gradient(135deg,#4ade80,#15803d)','#16a34a'],'Chemicals':['linear-gradient(135deg,#22d3ee,#155e75)','#0891b2'],'Electronics / Computer':['linear-gradient(135deg,#818cf8,#3730a3)','#4f46e5'],'Clothing / Fashion':['linear-gradient(135deg,#fb7185,#9f1239)','#e11d48'],'Consultancy':['linear-gradient(135deg,#0ea5e9,#1e3a8a)','#0369a1'],'Decoration':['linear-gradient(135deg,#f472b6,#7c3aed)','#a21caf'],'General Shop / Services':['linear-gradient(135deg,#38bdf8,#0284c7)','#0284c7'],'Other Business':['linear-gradient(135deg,#38bdf8,#0284c7)','#0284c7']};
function bizOf(l){var t=((l.name||'')+' '+(l.type||'')).toLowerCase();
  function has(){for(var i=0;i<arguments.length;i++)if(t.indexOf(arguments[i])>-1)return true;return false}
  if(has('decoration','decor','balloon','event planner','wedding planner'))return'Decoration';
  if(has('smog hub','smoke hub','smoker hub','smog store','smog apparel','vape','tobacco store'))return'Smog Hub';
  if(has('consultancy','consultants','visa consultant'))return'Consultancy';
  if(has('rent a car','rent-a-car','car rental'))return'Rent a Car';
  if(has('mobile shop','mobile phone','mobiles','mobile store'))return'Mobile Shop';
  if(has('pharmacy','medical store','clinic','hospital','homeopathic','optical','dental'))return'Pharmacy / Medical';
  if(has('salon','saloon','beauty','cosmetics','makeup'))return'Salon / Beauty';
  if(has('gym','fitness club','fitness hub'))return'Gym / Fitness';
  if(has('academy','school','college','education','quran academy','institute of learning'))return'School / Academy';
  if(has('property dealer','real estate','home builder','property'))return'Property Dealer';
  if(has('solar'))return'Solar / Electric';
  if(has('marquee','banquet','marriage hall','wedding hall'))return'Marriage Hall';
  if(has('pizza','fast food','restaurant','cafe','bakery','bakers','sweets','nashta','pakwan','catering','shawarma','burger','tikka','karahi','dhaba','food court','ice cream','milk shop','chai','grill','fried chicken','food point'))return'Pizza / Food';
  if(has('furniture','sofa','wood work','wood works','interior','decors','timber'))return'Furniture';
  if(has('sanitary','tiles','tile house','building material','cement','hardware','paint'))return'Sanitary / Tiles / Building Material';
  if(has('hosiery','knitwear','garments','garment','apparel','textile','weaving','power loom','power-loom','fabric','knitted','woven','embroidery','dyeing','spinning','cloth','labels'))return'Textile / Garments';
  if(has('plastic','packaging','packages','paper mill','pvc pipe','pipes banate'))return'Packaging / Plastic';
  if(has('chemical','dyes','soap','detergent'))return'Chemicals';
  if(has('steel','aluminium','aluminum','welding','engineering','machinery','machine shop','pumps','concrete pavers','fabrication'))return'Steel / Engineering';
  if(has('computer','electronics','lcd','electric store','electrical','cable store','appliances'))return'Electronics / Computer';
  if(has('clothing','fashion','boutique','shoes','footwear','jewel'))return'Clothing / Fashion';
  if(has('factory','unit','mill','industries','industry','manufacturer','manufacturing','workshop','flour','rice mill','food products'))return'Factory / Unit';
  if(has('shop','store','traders','dealer','general store','services','mart','center','centre'))return'General Shop / Services';
  return'Other Business'}
function bizIcon(b){var m={'Decoration':'balloon','Smog Hub':'store','Consultancy':'shield','Pizza / Food':'pizza','Mobile Shop':'phone','Pharmacy / Medical':'medical','Factory / Unit':'factory','Textile / Garments':'shirt','Furniture':'sofa','Salon / Beauty':'scissors','Rent a Car':'car','School / Academy':'school','Gym / Fitness':'gym','Property Dealer':'home','Solar / Electric':'sun','Marriage Hall':'home','Sanitary / Tiles / Building Material':'tile','Steel / Engineering':'wrench','Packaging / Plastic':'store','Chemicals':'paint','Electronics / Computer':'wrench','Clothing / Fashion':'shirt','General Shop / Services':'store','Other Business':'store'};return m[b]||'store'}
var BIZ_ORDER=['Decoration','Smog Hub','Pizza / Food','Consultancy','Mobile Shop','Pharmacy / Medical','Factory / Unit','Textile / Garments','Furniture','Salon / Beauty','Rent a Car','School / Academy','Gym / Fitness','Property Dealer','Solar / Electric','Marriage Hall','Sanitary / Tiles / Building Material','Steel / Engineering','Packaging / Plastic','Chemicals','Electronics / Computer','Clothing / Fashion','General Shop / Services','Other Business'];
function bizInitials(name){var w=String(name||'').replace(/['’]/g,'').replace(/[^A-Za-z0-9 ]+/g,' ').split(/\s+/).filter(function(x){return x&&!/^(the|and|of|al)$/i.test(x)});
  if(w.length>2&&w[0].length>1&&w[1].length===1)w=w.filter(function(x,i){return i!==1});
  if(!w.length)return'MS';if(w.length===1)return w[0].slice(0,2).toUpperCase();return(w[0][0]+w[1][0]).toUpperCase()}
function bizOfCard(l){var b=bizOf(l);
  if(b==='Packaging / Plastic'&&/factor|industr|manufacturer/i.test(l.type||''))return'Factory / Unit';
  return b}
function catIcon(c){c=String(c||'').toLowerCase();
  if(c.indexOf('decoration')>-1||c.indexOf('decor')>-1||c.indexOf('balloon')>-1||c.indexOf('wedding')>-1||c.indexOf('event')>-1||c.indexOf('birthday')>-1)return'balloon';
  if(c.indexOf('pizza')>-1)return'pizza';if(c.indexOf('car wash')>-1||c.indexOf('wash')>-1)return'wash';
  if(c.indexOf('rent a car')>-1||c.indexOf('showroom')>-1||c.indexOf('auto')>-1)return'car';
  if(c.indexOf('salon')>-1||c.indexOf('beauty')>-1)return'scissors';
  if(c.indexOf('mobile')>-1)return'phone';if(c.indexOf('garment')>-1||c.indexOf('fabric')>-1)return'shirt';
  if(c.indexOf('jewel')>-1)return'gem';if(c.indexOf('medical')>-1||c.indexOf('pharmacy')>-1||c.indexOf('clinic')>-1)return'medical';
  if(c.indexOf('education')>-1||c.indexOf('academy')>-1||c.indexOf('school')>-1)return'school';
  if(c.indexOf('hotel')>-1)return'hotel';if(c.indexOf('furniture')>-1)return'sofa';
  if(c.indexOf('cafe')>-1||c.indexOf('bakery')>-1)return'cake';
  if(c.indexOf('restaurant')>-1||c.indexOf('food')>-1)return'food';
  if(c.indexOf('security')>-1||c.indexOf('cctv')>-1)return'shield';
  if(c.indexOf('paint')>-1||c.indexOf('hardware')>-1)return'paint';
  if(c.indexOf('tile')>-1||c.indexOf('marble')>-1)return'tile';
  if(c.indexOf('marriage')>-1||c.indexOf('banquet')>-1)return'home';
  if(c.indexOf('electronic')>-1)return'wrench';
  if(c.indexOf('factor')>-1||c.indexOf('industr')>-1)return'factory';
  if(c.indexOf('market')>-1||c.indexOf('bazar')>-1)return'store';
  return'store'}

/* ---------- where the lead came from / where the message goes ---------- */
function leadKind(l){
  if(l.kind)return l.kind;
  var ch=String(l.ch||l.channel||'').toLowerCase();
  var src=normUrl(l.srclink||''),link=normUrl(l.link||'');
  function hostOf(u){try{return new URL(u).hostname.replace(/^www\./,'').toLowerCase()}catch(e){return''}}
  function partsOf(u){try{return new URL(u).pathname.split('/').filter(Boolean)}catch(e){return[]}}
  var sh=hostOf(src),sp=partsOf(src),lh=hostOf(link),lp=partsOf(link),origin='',contact='';
  if(/facebook\.com$/.test(sh)||sh==='m.me')origin=sp[0]==='groups'?'Facebook Group Post':(['reel','watch','videos','video'].indexOf(sp[0])>-1?'Facebook Reel/Video':(sp.length>1||['permalink.php','story.php','photo','photos','share'].indexOf(sp[0])>-1?'Facebook Post':'Facebook Profile'));
  else if(/instagram\.com$/.test(sh)||sh==='ig.me')origin=['reel','reels'].indexOf(sp[0])>-1?'Instagram Reel':(sp[0]==='p'?'Instagram Post':(['explore','stories'].indexOf(sp[0])>-1?'Instagram Listing':'Instagram Profile'));
  else if(/youtube\.com$/.test(sh)||sh==='youtu.be')origin=sp[0]==='shorts'?'YouTube Short':(sp[0]==='watch'||sh==='youtu.be'?'YouTube Video':'YouTube Channel');
  else if(sh.indexOf('threads.')>-1)origin=sp.indexOf('post')>-1?'Threads Post':'Threads Profile';
  else if(sh==='x.com'||sh==='twitter.com')origin=lp[1]==='status'||sp[1]==='status'?'X Post':'X Profile';
  else if(/linkedin\.com$/.test(sh))origin=['posts','feed'].indexOf(sp[0])>-1?'LinkedIn Post':(sp[0]==='company'?'LinkedIn Company':'LinkedIn Profile');
  else if(sh.indexOf('olx.')>-1)origin='OLX Ad';
  else if(sh.indexOf('airtasker')>-1)origin='Airtasker Task Post';
  else if(sh.indexOf('tiktok')>-1)origin=sp.indexOf('video')>-1?'TikTok Video':'TikTok Profile';
  else if(src)origin='Online Listing';
  if(ch==='email'||String(l.link||'').trim().toLowerCase().indexOf('mailto:')===0)contact='Email Ready Message';
  else if(lh==='wa.me'||ch==='whatsapp')contact='WhatsApp Direct Message';
  else if(lh==='m.me'||lh==='messenger.com')contact='Messenger DM';
  else if(lh==='ig.me')contact='Instagram DM';
  else if(/facebook\.com$/.test(lh))contact='Open Facebook Post';
  else if(/instagram\.com$/.test(lh))contact='Open Instagram Post';
  else if(lh.indexOf('threads.')>-1)contact='Threads Profile — DM';
  else if(lh==='x.com'||lh==='twitter.com')contact=lp[1]==='status'?'X Post':'X Profile — DM';
  else if(/youtube\.com$/.test(lh)||lh==='youtu.be')contact=lp[0]==='shorts'?'YouTube Short — Comment':(lp[0]==='watch'||lh==='youtu.be'?'YouTube Video — Comment':'YouTube Channel');
  else if(/linkedin\.com$/.test(lh))contact=['posts','feed'].indexOf(lp[0])>-1?'LinkedIn Post':'LinkedIn Profile — Message';
  else if(lh.indexOf('olx.')>-1)contact='Contact Seller';
  else if(lh.indexOf('airtasker')>-1)contact='Reply on Task';
  else contact='Open Profile — Message';
  if(!origin)return contact==='Email Ready Message'?'Public Email Listing → Email Ready Message':contact;
  if(/DM$/.test(contact)&&origin.replace(' Profile','')===contact.replace(' DM','').replace(' — DM',''))return origin+' — DM';
  if(origin===contact)return origin;
  return origin+' → '+contact;
}
function emailOf(l){if(!l)return'';
  var direct=String(l.email||l.mail||'').trim();if(direct.indexOf('@')>-1)return direct;
  var link=String(l.link||'').trim();
  if(/^mailto:/i.test(link)){var a=link.slice(7).split('?')[0];try{return decodeURIComponent(a)}catch(e){return a}}
  if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(link))return link;
  var ph=String(l.phone||'').trim();if(ph.indexOf('@')>-1)return ph;
  return direct}
function emailParts(l){var body=String(l.pitch||''),subj=String(l.subject||l.subj||'').trim();
  var m=body.match(/^\s*subject\s*:\s*(.+)\n+/i);
  if(m){if(!subj)subj=m[1].trim();body=body.slice(m[0].length)}
  if(!subj)subj=l.name?('Professional website for '+l.name+' — free demo'):'Professional website — free demo';
  return{subject:subj,body:body}}
/* Direct app deep links: Android intent opens the real app
   (WhatsApp Business first), https fallback if the app is missing.
   WhatsApp and Email pre-fill the message; Messenger / Instagram /
   others auto-copy it for paste and send. */
function leadTarget(l){
  var raw=normUrl(l.link),ch=String(l.ch||l.channel||'').toLowerCase(),kind=String(l.kind||'');
  function T(url,pkg,label,copy,hint,btnClass){return{url:url,appUrl:(IS_ANDROID&&pkg)?appIntent(url,pkg):null,label:label,copy:copy,hint:hint,btnClass:btnClass||'rs-btn--msg'}}
  if(ch==='email'||/^mailto:/i.test(String(l.link||'').trim())||(!ch&&emailOf(l))){
    var addr=emailOf(l),parts2=emailParts(l),subj=parts2.subject,body=parts2.body;
    try{var q=new URL(String(l.link||'').trim()).searchParams;
      if(q.get('subject'))subj=q.get('subject');if(q.get('body'))body=q.get('body')}catch(e){}
    var url=addr?('mailto:'+addr+'?subject='+encodeURIComponent(subj)+'&body='+encodeURIComponent(body)):'#';
    return T(url,null,'Send Email',false,'Opens your email app with the subject and message ready. Just tap send.','rs-btn--mail')}
  var u;try{u=new URL(raw)}catch(e){return{url:raw||'#',appUrl:null,label:'Open Profile — Paste and Send',copy:true,hint:'The message auto-copies. Paste it there and send.',btnClass:'rs-btn--msg'}}
  var host=u.hostname.replace(/^www\./,'').toLowerCase(),parts=u.pathname.split('/').filter(Boolean);
  if(ch==='whatsapp'||host==='wa.me'){
    var wa=(raw.indexOf('text=')>-1||!l.pitch)?raw:('https://wa.me/'+String(l.phone||'').replace(/\D/g,'')+'?text='+encodeURIComponent(l.pitch));
    return T(wa,'com.whatsapp.w4b','Message on WhatsApp',false,'Opens WhatsApp Business with the message ready. If Business is not installed, simple WhatsApp opens instead. Just tap send.')}
  if(ch==='facebook'){
    var user='';
    if(host==='m.me'||host==='messenger.com')user=parts[0]||'';
    else if(/facebook\.com$/.test(host)){
      if(parts[0]==='profile.php'||parts[0]==='permalink.php')user=u.searchParams.get('id')||'';
      else if(parts[0]==='people')user=parts[2]||'';
      else if(parts.length&&['groups','reel','watch','videos','video','photo','photos','share','events','marketplace','search','story.php','login','pages','hashtag'].indexOf(parts[0])===-1)user=parts[0];
    }
    if(user&&/^[A-Za-z0-9.]+$/.test(user))
      return T('https://m.me/'+user,'com.facebook.orca','Message on Messenger',true,'Opens the Messenger app. The message auto-copies, paste it in the chat and send.');
    if(/facebook\.com$/.test(host))
      return T(raw,'com.facebook.katana','Open Facebook Post',true,'Opens the post in the Facebook app. The message auto-copies, paste it in the comments and send.');
    return T(raw,null,'Open Link — Paste and Send',true,'The message auto-copies. Paste it there and send.');
  }
  if(ch==='instagram'){
    var iu='';
    if(host==='ig.me')iu=parts[1]||parts[0]||'';
    else if(/instagram\.com$/.test(host)&&parts.length&&['p','reel','reels','stories','explore'].indexOf(parts[0])===-1)iu=parts[0];
    if(iu&&/^[A-Za-z0-9._]+$/.test(iu))
      return T('https://ig.me/m/'+iu,'com.instagram.android','Message on Instagram',true,'Opens the Instagram app DM. The message auto-copies, paste it in the chat and send.');
    return T(raw,'com.instagram.android','Open Instagram Post',true,'Opens the post in the Instagram app. The message auto-copies, paste it in the comments and send.');
  }
  if(ch==='threads'&&host.indexOf('threads.')>-1)
    return T(raw,'com.instagram.barcelona','Open Threads',true,'Opens the Threads app. The message auto-copies, paste it in DM or reply and send.');
  if((ch==='x'||ch==='twitter')&&(host==='x.com'||host==='twitter.com')){
    var isPost=parts[1]==='status';
    return T(raw,'com.twitter.android',isPost?'Open X Post':'Open X Profile',true,'Opens the X app. The message auto-copies, paste it and send.');}
  if(ch==='youtube'&&(/youtube\.com$/.test(host)||host==='youtu.be')){
    var isChannel=(parts[0]&&parts[0][0]==='@')||['channel','c','user'].indexOf(parts[0])>-1;
    return T(raw,'com.google.android.youtube',isChannel?'Open YouTube Channel':'Open YouTube Video',true,isChannel?'Opens the YouTube app. The message auto-copies, paste it and send.':'Opens the video in the YouTube app. The message auto-copies, paste it in the comments and send.');}
  if(ch==='linkedin'&&/linkedin\.com$/.test(host))
    return T(raw,'com.linkedin.android',parts[0]==='in'?'Open LinkedIn':'Open LinkedIn Post',true,'Opens the LinkedIn app. The message auto-copies, paste it and send.');
  if(ch==='olx'&&host.indexOf('olx.')>-1)
    return T(raw,'com.olx.pk','Open OLX Ad',true,'Opens OLX. The message auto-copies, paste it in the seller chat and send.');
  if(/comment/i.test(kind))
    return T(raw,null,'Open Post — Comment and Send',true,'The message auto-copies. Paste it in the comments and send.');
  return T(raw,null,'Open Profile — Paste and Send',true,'The message auto-copies. Paste it there and send.');
}

/* ---------- pitch rules kept from the previous panel ---------- */
/* Decoration: every pitch carries the simple website portfolio link,
   in the lead country language, added here if a new lead lacks it. */
var DEC_PORTFOLIO='https://zayhhfhhbhbhgbnhkk.github.io/musa-portfolio/';
function decPortfolioLine(country){
  var L={'Pakistan':'Hamare saare website projects is portfolio mein listing mein pare hain, aap ja kar dekh bhi sakte hain: ','India':'Hamare saare website projects is portfolio mein listing mein pare hain, aap ja kar dekh bhi sakte hain: ','Bangladesh':'আমাদের সব ওয়েবসাইট প্রজেক্ট এই পোর্টফোলিওতে তালিকায় আছে, আপনি গিয়ে দেখতে পারেন: ','Nepal':'हाम्रा सबै वेबसाइट प्रोजेक्टहरू यो पोर्टफोलियोमा सूचीमा छन्, तपाईं गएर हेर्न सक्नुहुन्छ: ','Sri Lanka':'අපේ සියලුම වෙබ් අඩවි ව්‍යාපෘති මෙම portfolio එකේ ලැයිස්තුගත කර ඇත, ඔබට ගොස් බලන්න පුළුවන්: ','Malaysia':'Semua projek laman web kami disenaraikan dalam portfolio ini, anda boleh pergi melihatnya: ','Indonesia':'Semua projek laman web kami disenaraikan dalam portfolio ini, anda boleh pergi melihatnya: ','Thailand':'โปรเจกต์เว็บไซต์ทั้งหมดของเราอยู่ในรายการพอร์ตโฟลิโอนี้ คุณสามารถเข้าไปดูได้: ','Vietnam':'Tất cả các dự án website của chúng tôi đều có trong danh sách portfolio này, bạn có thể vào xem: ','Turkey':'Tüm web sitesi projelerimiz bu portföyde listeleniyor, gidip bakabilirsiniz: '};
  var arab=['UAE','Saudi Arabia','Qatar','Oman','Kuwait','Egypt','Morocco','Bahrain'];
  if(L[country])return L[country]+DEC_PORTFOLIO;
  if(arab.indexOf(country)>-1)return 'جميع مشاريع مواقعنا الإلكترونية موجودة في قائمة هذا البورتفوليو، يمكنكم الدخول ومشاهدتها: '+DEC_PORTFOLIO;
  return 'All our website projects are listed in this portfolio, you can go and see them: '+DEC_PORTFOLIO}
function decFixPitch(d){if(Array.isArray(d))d.forEach(function(l){if(l&&l.pitch&&l.pitch.indexOf(DEC_PORTFOLIO)===-1)l.pitch=l.pitch.replace(/\s+$/,'')+' '+decPortfolioLine(l.country)});return d}
var ROYAL_DEMO='https://zayhhfhhbhbhgbnhkk.github.io/royal-chicks-demo/';
function royalFixPitch(d){if(Array.isArray(d))d.forEach(function(l){if(!l)return;['pitch','link'].forEach(function(k){if(l[k])l[k]=l[k].replace(/https:\/\/zayhhfhhbhbhgbnhkk\.github\.io\/(charsi-shinwari-demo|pizza-viza-hut-demo|foodys-demo|dash-diner-demo)\/?/g,ROYAL_DEMO).replace(/charsi-shinwari-demo|pizza-viza-hut-demo/g,'royal-chicks-demo')});if(l.pitch&&l.pitch.indexOf(ROYAL_DEMO)===-1)l.pitch=l.pitch.replace(/\s+$/,'')+' Ek professional restaurant website ki misaal dekh lein: '+ROYAL_DEMO});return d}

/* ---------- Firebase (same public config as assets/backend.js) ---------- */
var FIREBASE_CONFIG={
  apiKey:'AIzaSyCPQczy7UOuJOwd7MuMsgM8lELoS6VjPtE',
  authDomain:'musa-whatsapp-bot.firebaseapp.com',
  projectId:'musa-whatsapp-bot',
  storageBucket:'musa-whatsapp-bot.firebasestorage.app',
  messagingSenderId:'128619669418',
  appId:'1:128619669418:web:9fd8faddbe20da42422dd3'
};
var SDK_BASE='https://www.gstatic.com/firebasejs/10.12.2/';
var fbAuth=null,fbDb=null,fbReady=null;
function loadScript(src){return new Promise(function(resolve,reject){
  var s=document.createElement('script');s.src=src;s.onload=resolve;
  s.onerror=function(){reject(new Error('sdk load failed'))};document.head.appendChild(s)})}
function ensureFirebase(){
  if(fbReady)return fbReady;
  fbReady=(function(){
    if(window.firebase&&firebase.firestore&&firebase.auth)return Promise.resolve();
    var chain=Promise.resolve();
    if(!(window.firebase&&firebase.app))chain=chain.then(function(){return loadScript(SDK_BASE+'firebase-app-compat.js')});
    chain=chain.then(function(){return loadScript(SDK_BASE+'firebase-auth-compat.js')});
    chain=chain.then(function(){return loadScript(SDK_BASE+'firebase-firestore-compat.js')});
    return chain;
  })().then(function(){
    if(!firebase.apps.length)firebase.initializeApp(FIREBASE_CONFIG);
    fbAuth=firebase.auth();fbDb=firebase.firestore();
    return true;
  }).catch(function(e){fbReady=null;throw e});
  return fbReady;
}
function msrEmail(u){return u.trim().toLowerCase()+'@musastorereseller.local'}
function msrErr(e){var c=(e&&e.code)||'';
  if(c.indexOf('permission-denied')>-1)return 'Database access is not allowed yet. Please contact Musa Store.';
  if(c.indexOf('invalid-credential')>-1||c.indexOf('wrong-password')>-1||c.indexOf('user-not-found')>-1||c.indexOf('invalid-login-credentials')>-1)return 'Wrong username or password. Please check and try again.';
  if(c.indexOf('network')>-1)return 'Network problem. Please check your connection and try again.';
  if(c.indexOf('too-many-requests')>-1)return 'Too many tries. Please wait a little and try again.';
  return 'Something went wrong. Please try again.'}
function waitAuthUser(){return new Promise(function(res){
  if(!fbAuth)return res(null);
  if(fbAuth.currentUser)return res(fbAuth.currentUser);
  var done=false,t=setTimeout(function(){if(!done){done=true;res(fbAuth.currentUser)}},5000);
  var un=fbAuth.onAuthStateChanged(function(u){if(u&&!done){done=true;clearTimeout(t);try{un()}catch(e){}res(u)}});
})}

/* ---------- session (same keys as the previous panel) ---------- */
function session(){try{var s=JSON.parse(localStorage.getItem('msr_user_session'));
  if(s&&s.role==='user')return s;
  var o=JSON.parse(localStorage.getItem('msr_session'));
  if(o&&o.role==='user'){localStorage.setItem('msr_user_session',JSON.stringify(o));return o}
  return null}catch(e){return null}}
function setSession(s){try{
  if(s&&s.role==='user')localStorage.setItem('msr_user_session',JSON.stringify(s));
  else{localStorage.removeItem('msr_user_session');
    var o=JSON.parse(localStorage.getItem('msr_session'));
    if(o&&o.role==='user')localStorage.removeItem('msr_session')}
}catch(e){}}
function mySections(){var s=session();if(!s)return[];
  var list=Array.isArray(s.sections)?s.sections:[];
  return SECTION_ORDER.filter(function(k){return list.indexOf(k)>-1})}

/* ---------- counts + lead data ---------- */
var COUNTS={},COUNTS_LOADED=false,COUNTS_PROMISE=null;
var LEADS={},LEADS_LOADING={},TARGET_INDEX=null,TARGET_FULL={};
function fetchJson(url){return fetch(url,{cache:'no-cache'}).then(function(r){
  if(!r.ok)throw new Error('load '+r.status);return r.json()})}
function loadCounts(){
  if(COUNTS_LOADED)return Promise.resolve(COUNTS);
  if(COUNTS_PROMISE)return COUNTS_PROMISE;
  COUNTS_PROMISE=fetchJson(DATA_BASE+'counts.json').then(function(d){
    COUNTS=d||{};COUNTS_LOADED=true;updateAvailDOM();return COUNTS;
  }).catch(function(e){COUNTS_PROMISE=null;throw e});
  return COUNTS_PROMISE;
}
function ensureSection(sec){
  if(isTarget(sec))return ensureTarget(sec);
  if(LEADS[sec])return Promise.resolve(LEADS[sec]);
  if(LEADS_LOADING[sec])return LEADS_LOADING[sec];
  LEADS_LOADING[sec]=fetchJson(DATA_BASE+'leads-'+sec+'.json?v='+(COUNTS[sec]||0)).then(function(d){
    if(sec==='dec')d=decFixPitch(d);
    if(sec==='sgr')d=royalFixPitch(d);
    if(sec==='eml'&&Array.isArray(d))d.forEach(function(l){
      if(!l.ch)l.ch='email';if(!l.cat)l.cat=l.type||'Email Leads';
      if(!l.country)l.country='Other';if(!l.city)l.city='Online';if(!l.area)l.area='Email'});
    LEADS[sec]=Array.isArray(d)?d:[];
    /* real file length is the truth for the tile count */
    COUNTS[sec]=LEADS[sec].length;updateAvailDOM();
    return LEADS[sec];
  }).catch(function(e){delete LEADS_LOADING[sec];throw e});
  return LEADS_LOADING[sec];
}
function ensureTarget(t){
  if(LEADS[t])return Promise.resolve(LEADS[t]);
  if(LEADS_LOADING[t])return LEADS_LOADING[t];
  LEADS_LOADING[t]=fetchJson(DATA_BASE+'targets-index.json?v='+((COUNTS.t1||0)+(COUNTS.t2||0)+(COUNTS.eml||0))).then(function(idx){
    TARGET_INDEX=idx;
    TARGET_SECS.forEach(function(k){
      LEADS[k]=(idx[k]||[]).map(function(a){return{osec:a[0],id:a[1],country:a[2]||'',city:a[3]||'',
        name:a[4]||'',cat:a[5]||'',type:a[5]||'',ch:(a[0]==='eml'?'email':'whatsapp'),
        area:'',phone:a[6]||'',email:(a[6]&&String(a[6]).indexOf('@')>-1?a[6]:''),pitch:'',link:''}});
      COUNTS[k]=LEADS[k].length;
    });
    updateAvailDOM();
    return LEADS[t];
  }).catch(function(e){delete LEADS_LOADING[t];throw e});
  return LEADS_LOADING[t];
}
function targetCityFull(t,country,city){
  var key=t+'|'+country+'|'+city;
  if(TARGET_FULL[key])return Promise.resolve();
  var stubs=(LEADS[t]||[]).filter(function(l){return l.country===country&&l.city===city});
  var secs=[];stubs.forEach(function(l){if(secs.indexOf(l.osec)===-1)secs.push(l.osec)});
  return Promise.all(secs.map(function(s){return ensureSection(s).catch(function(){return[]})})).then(function(){
    var byId={};
    secs.forEach(function(s){(LEADS[s]||[]).forEach(function(l){
      var copy={};for(var k in l)copy[k]=l[k];copy.osec=s;byId[l.id]=copy})});
    LEADS[t]=LEADS[t].map(function(l){
      return(l.country===country&&l.city===city&&byId[l.id])?byId[l.id]:l});
    TARGET_FULL[key]=true;
  });
}
var PREFETCHED=false;
function prefetchSections(){
  if(PREFETCHED)return;PREFETCHED=true;
  /* small sections first in idle time; big files load on open so the
     phone never chokes. Targets index loads in background because it
     makes the Best Chance / Top / More / All counts exact. */
  var secs=mySections().filter(function(k){return !isTarget(k)&&(COUNTS[k]||0)<=2600})
    .sort(function(a,b){return (COUNTS[a]||0)-(COUNTS[b]||0)});
  var needTarget=mySections().some(isTarget);
  function next(){var k=secs.shift();if(!k){if(needTarget)ensureTarget('t1').catch(function(){});return}
    ensureSection(k).then(next).catch(next)}
  if(window.requestIdleCallback)requestIdleCallback(next,{timeout:4000});
  else setTimeout(next,800);
}

/* ---------- claim / history state ---------- */
var CLAIMED=new Set(),CLAIMED_BY_SEC={},MY_CLAIMS=[];
var CLAIMS_STATE='idle',CLAIMS_ERR='',CLAIM_UNSUB=[],HISTORY_STATE='idle';
var CLAIMS_RETRY=0,CLAIMS_RETRY_TIMER=null;
var PENDING=[],QUEUE_RUNNING=false,QUEUE_TIMER=null;
var PERM_WATCHED=false,PERM_UNSUB=null,PERM_RETRY=0,PERM_RETRY_TIMER=null;

function availCount(sec){
  var total=COUNTS[sec];
  if(total==null)return null; /* counts not loaded yet: show nothing false */
  if(LEADS[sec]){
    /* exact: file leads minus claimed minus hidden, plus added */
    var n=0;
    LEADS[sec].forEach(function(l){
      if(!CLAIMED.has(l.id)&&!HIDDEN_IDS.has(l.id))n++});
    (ADDED_BY_SEC[sec]||[]).forEach(function(l){
      if(CLAIMED.has(l.id)||HIDDEN_IDS.has(l.id))return;
      if(LEADS[sec].some(function(x){return x.id===l.id}))return;
      n++});
    return n;
  }
  /* file not loaded yet: counts.json minus claimed, minus hidden
     in this section, plus added in this section */
  var hiddenHere=0;
  Object.keys(OVERRIDES).forEach(function(id){var o=OVERRIDES[id];
    if(o&&o.section===sec&&(o.hidden||o.deleted)&&!CLAIMED.has(id))hiddenHere++});
  var addedHere=(ADDED_BY_SEC[sec]||[]).filter(function(l){
    return !CLAIMED.has(l.id)&&!HIDDEN_IDS.has(l.id)}).length;
  return Math.max(0,total-(CLAIMED_BY_SEC[sec]||0)-hiddenHere+addedHere);
}
function loadPending(){try{PENDING=JSON.parse(localStorage.getItem('msr_pending_v1')||'[]');
  if(!Array.isArray(PENDING))PENDING=[]}catch(e){PENDING=[]}}
function savePending(){try{localStorage.setItem('msr_pending_v1',JSON.stringify(PENDING))}catch(e){}}
function loadCachedHistory(uid){try{var c=JSON.parse(localStorage.getItem('msr_hist_'+uid)||'[]');
  if(Array.isArray(c))MY_CLAIMS=c}catch(e){}}
function saveCachedHistory(uid){try{localStorage.setItem('msr_hist_'+uid,
  JSON.stringify(MY_CLAIMS.slice(0,300).map(function(c){
    var copy={};for(var k in c)copy[k]=c[k];
    copy.claimedAt=c.claimedAt&&c.claimedAt.toMillis?c.claimedAt.toMillis():c.claimedAt;
    return copy})))}catch(e){}}
/* Pending claims (server save still running) stay hidden from the very
   first render, even after a refresh. */
function seedPending(){var s=session();PENDING.forEach(function(p){
  if(s&&s.uid&&p.uid!==s.uid)return;
  if(!CLAIMED.has(p.id)){CLAIMED.add(p.id);
    CLAIMED_BY_SEC[p.sec]=(CLAIMED_BY_SEC[p.sec]||0)+1}})}
function claimsReset(){
  CLAIM_UNSUB.forEach(function(u){try{u()}catch(e){}});CLAIM_UNSUB=[];
  CLAIMED=new Set();CLAIMED_BY_SEC={};MY_CLAIMS=[];
  CLAIMS_STATE='idle';CLAIMS_ERR='';HISTORY_STATE='idle';CLAIMS_RETRY=0;
  if(CLAIMS_RETRY_TIMER){clearTimeout(CLAIMS_RETRY_TIMER);CLAIMS_RETRY_TIMER=null}
  if(PERM_UNSUB){try{PERM_UNSUB()}catch(e){}PERM_UNSUB=null}
  PERM_WATCHED=false;PERM_RETRY=0;
  if(PERM_RETRY_TIMER){clearTimeout(PERM_RETRY_TIMER);PERM_RETRY_TIMER=null}
  PREFETCHED=false;
}
function scheduleClaimsRetry(){
  if(CLAIMS_RETRY_TIMER)return;
  var delay=Math.min(30000,1500*Math.pow(2,CLAIMS_RETRY));CLAIMS_RETRY++;
  CLAIMS_RETRY_TIMER=setTimeout(function(){CLAIMS_RETRY_TIMER=null;
    var s=session();if(!s)return;
    CLAIM_UNSUB.forEach(function(u){try{u()}catch(e){}});CLAIM_UNSUB=[];
    CLAIMS_STATE='idle';HISTORY_STATE='idle';ensureClaims()},delay);
}
function schedulePermRetry(){
  if(PERM_RETRY_TIMER)return;
  var delay=Math.min(30000,1500*Math.pow(2,PERM_RETRY));PERM_RETRY++;
  PERM_RETRY_TIMER=setTimeout(function(){PERM_RETRY_TIMER=null;watchMyPermissions()},delay);
}
/* Live permissions: if Musa Store changes this reseller sections,
   the panel updates itself. Inactive account = logged out. */
function watchMyPermissions(){
  if(PERM_WATCHED||!fbDb)return;
  var s=session();if(!s||!s.uid)return;
  PERM_WATCHED=true;
  waitAuthUser().then(function(u){
    var cur0=session();
    if(!u||u.uid!==s.uid||!cur0||cur0.uid!==s.uid){PERM_WATCHED=false;schedulePermRetry();return}
    PERM_UNSUB=fbDb.collection('msr_users').doc(s.uid).onSnapshot(function(doc){
      PERM_RETRY=0;
      var cur=session();if(!cur||cur.uid!==s.uid)return;
      if(!doc.exists||doc.data().active===false){
        toast('This account is not active. Please contact Musa Store.');doLogout();return}
      var secs=doc.data().sections||[];
      if(JSON.stringify(secs)!==JSON.stringify(cur.sections||[])){
        cur.sections=secs;setSession(cur);PREFETCHED=false;
        toast('Your lead sections have been updated.');
        if(VIEW.name==='section'&&mySections().indexOf(VIEW.sec)===-1)VIEW={name:'home'};
        renderApp(true);
      }
    },function(){PERM_WATCHED=false;PERM_UNSUB=null;schedulePermRetry()});
  });
}
function ensureClaims(){
  watchMyPermissions();
  if(CLAIMS_STATE==='ready'||CLAIMS_STATE==='loading')return;
  var s=session();if(!s)return;
  CLAIMS_STATE='loading';seedPending();loadCachedHistory(s.uid);
  PENDING.filter(function(p){return p.uid===s.uid}).forEach(function(p){
    if(!CLAIMED.has(p.id)){CLAIMED.add(p.id);
      CLAIMED_BY_SEC[p.sec]=(CLAIMED_BY_SEC[p.sec]||0)+1}
    if(!MY_CLAIMS.some(function(c){return c.id===p.id})){
      var rec={id:p.id,section:p.sec,claimedAt:p.at};
      for(var k in p.lead)rec[k]=p.lead[k];
      MY_CLAIMS.unshift(rec)}});
  ensureFirebase().then(function(){return waitAuthUser()}).then(function(u){
    if(!u||u.uid!==s.uid){
      CLAIMS_STATE='error';CLAIMS_ERR='Please login again to open your leads.';
      scheduleClaimsRetry();renderApp(true);return}
    startOverrides();
    var first=true;
    CLAIM_UNSUB.push(fbDb.collection('msr_claimed').onSnapshot(function(snap){
      if(first){first=false;CLAIMED=new Set();CLAIMED_BY_SEC={};
        snap.forEach(function(d){CLAIMED.add(d.id);var sec=d.data().section;
          CLAIMED_BY_SEC[sec]=(CLAIMED_BY_SEC[sec]||0)+1});
        PENDING.filter(function(p){return p.uid===s.uid}).forEach(function(p){
          if(!CLAIMED.has(p.id)){CLAIMED.add(p.id);
            CLAIMED_BY_SEC[p.sec]=(CLAIMED_BY_SEC[p.sec]||0)+1}});
        CLAIMS_STATE='ready';seedPending();updateAvailDOM();
        document.querySelectorAll('#resellerApp [data-leadid]').forEach(function(el){
          if(CLAIMED.has(el.getAttribute('data-leadid')))el.remove()});
        if(VIEW.name==='section')paintCards();
        if(VIEW.name==='home')renderApp(true);
      }else{
        snap.docChanges().forEach(function(ch){var sec=ch.doc.data().section;
          if(ch.type==='added'&&!CLAIMED.has(ch.doc.id)){CLAIMED.add(ch.doc.id);
            CLAIMED_BY_SEC[sec]=(CLAIMED_BY_SEC[sec]||0)+1;removeCardDOM(ch.doc.id)}
          if(ch.type==='removed'&&CLAIMED.has(ch.doc.id)&&
             !PENDING.some(function(p){return p.id===ch.doc.id})){
            CLAIMED.delete(ch.doc.id);
            CLAIMED_BY_SEC[sec]=Math.max(0,(CLAIMED_BY_SEC[sec]||1)-1)}
        });
        updateAvailDOM();
      }
    },function(){CLAIMS_STATE='error';
      CLAIMS_ERR='Lead protection could not load. Please check your connection and try again.';
      scheduleClaimsRetry();renderApp(true)}));
    CLAIM_UNSUB.push(fbDb.collection('msr_claims').where('resellerUid','==',s.uid)
      .onSnapshot(function(snap){
        var fromDb=snap.docs.map(function(d){var v=d.data();v.id=d.id;return v});
        var pend=PENDING.filter(function(p){return p.uid===s.uid&&
            !fromDb.some(function(c){return c.id===p.id})})
          .map(function(p){var rec={id:p.id,section:p.sec,claimedAt:p.at};
            for(var k in p.lead)rec[k]=p.lead[k];return rec});
        MY_CLAIMS=pend.concat(fromDb).sort(function(a,b){
          var ta=a.claimedAt&&a.claimedAt.toMillis?a.claimedAt.toMillis():(a.claimedAt||0);
          var tb=b.claimedAt&&b.claimedAt.toMillis?b.claimedAt.toMillis():(b.claimedAt||0);
          return tb-ta});
        HISTORY_STATE='ready';saveCachedHistory(s.uid);updateAvailDOM();
        if(VIEW.name==='history')paintHistory();
      },function(){HISTORY_STATE='error';scheduleClaimsRetry()}));
    processQueue();
  }).catch(function(){
    CLAIMS_STATE='error';
    CLAIMS_ERR='Lead protection could not load. Please check your connection and try again.';
    scheduleClaimsRetry();renderApp(true)});
}

/* ---------- one tap: message opens, lead claims + hides + history ---------- */
function copyText(t){
  var ok=false;
  try{var ta=document.createElement('textarea');ta.value=t;
    ta.style.position='fixed';ta.style.opacity='0';
    document.body.appendChild(ta);ta.focus();ta.select();
    ta.setSelectionRange(0,ta.value.length);
    ok=document.execCommand('copy');ta.remove()}catch(e){}
  if(!ok&&navigator.clipboard&&navigator.clipboard.writeText)
    navigator.clipboard.writeText(t).catch(function(){});
  return ok;
}
function openTarget(t,pitch){
  if(t.copy)copyText(pitch||'');
  if(t.appUrl){window.location.href=t.appUrl}
  else if(String(t.url).toLowerCase().indexOf('mailto:')===0){window.location.href=t.url}
  else window.open(t.url,'_blank');
}
function claimLead(sec,id){
  var s=session();if(!s)return;
  var l=findEffectiveLead(sec,id);if(!l)return;
  if(CLAIMED.has(id)&&!PENDING.some(function(p){return p.id===id})){
    toast('This lead was already taken by another reseller.');
    removeCardDOM(id);updateAvailDOM();return}
  var target=leadTarget(l);
  if(PENDING.some(function(p){return p.id===id})){openTarget(target,l.pitch);return}
  var lead={name:l.name,type:l.type,channel:l.ch,category:l.cat||'',
    country:l.country,city:l.city,area:l.area,
    phone:(l.phone&&String(l.phone).indexOf('@')===-1)?l.phone:(emailOf(l)||l.phone||''),
    link:target.url,pitch:l.pitch,resellerUid:s.uid,resellerUsername:s.name,
    kind:l.kind||'',source:l.source||'',srclink:l.srclink||'',logo:l.logo||''};
  /* pending record is saved on this phone FIRST, so even if the app
     switch closes the page, the lead stays hidden and in history */
  PENDING.push({sec:(l.osec||sec),id:id,uid:s.uid,username:s.name,lead:lead,at:Date.now(),tries:0});
  savePending();
  if(!CLAIMED.has(id)){CLAIMED.add(id);
    CLAIMED_BY_SEC[l.osec||sec]=(CLAIMED_BY_SEC[l.osec||sec]||0)+1}
  if(!MY_CLAIMS.some(function(c){return c.id===id})){
    var rec={id:id,section:(l.osec||sec),claimedAt:Date.now()};
    for(var k in lead)rec[k]=lead[k];
    MY_CLAIMS.unshift(rec)}
  removeCardDOM(id);updateAvailDOM();saveCachedHistory(s.uid);
  toast(target.copy?'Lead saved in your history. Message copied, paste it and send.'
    :(String(target.url).toLowerCase().indexOf('mailto:')===0
      ?'Lead saved in your history. Email is ready, just tap send.'
      :'Lead saved in your history. Message is ready, just tap send.'));
  processQueue();
  openTarget(target,l.pitch);
}
function queueDone(item){PENDING=PENDING.filter(function(p){
  return!(p.id===item.id&&p.uid===item.uid)});savePending()}
function scheduleQueue(ms){clearTimeout(QUEUE_TIMER);
  QUEUE_TIMER=setTimeout(processQueue,ms)}
function processQueue(){
  if(QUEUE_RUNNING||!PENDING.length||!fbDb)return;
  var s=session();if(!s)return;
  var item=PENDING.filter(function(p){return p.uid===s.uid})[0];if(!item)return;
  QUEUE_RUNNING=true;
  ensureFirebase().then(function(){return waitAuthUser()}).then(function(u){
    if(!u||u.uid!==item.uid)throw{code:'login-again'};
    var claimedRef=fbDb.collection('msr_claimed').doc(item.id);
    var claimRef=fbDb.collection('msr_claims').doc(item.id);
    var takenByOther=false;
    return fbDb.runTransaction(function(tx){
      /* Only read msr_claimed (readable by every logged-in reseller).
         Reading msr_claims here fails for a fresh lead. */
      return tx.get(claimedRef).then(function(a){
        if(a.exists){takenByOther=true;return}
        var now=firebase.firestore.FieldValue.serverTimestamp();
        tx.set(claimedRef,{section:item.sec,leadId:item.id,claimedAt:now});
        var rec={leadId:item.id,section:item.sec,claimedAt:now};
        for(var k in item.lead)rec[k]=item.lead[k];
        tx.set(claimRef,rec);
      });
    }).then(function(){
      if(!takenByOther){queueDone(item);return}
      /* already saved: mine (retry after a lost reply) or someone else */
      return claimRef.get().then(function(d){
        return d.exists&&d.data().resellerUid===item.uid;
      }).catch(function(){return false}).then(function(mine){
        queueDone(item);
        if(!mine){MY_CLAIMS=MY_CLAIMS.filter(function(c){return c.id!==item.id});
          saveCachedHistory(item.uid);updateAvailDOM();
          if(VIEW.name==='history')paintHistory();
          toast('That lead was already taken by another reseller.')}
      });
    });
  }).catch(function(e){
    item.tries=(item.tries||0)+1;savePending();
    if(e&&e.code==='permission-denied'&&item.tries>=2){
      return fbDb.collection('msr_claims').doc(item.id).get().then(function(d){
        var exists=d.exists,mine=exists&&d.data().resellerUid===item.uid;
        if(exists&&!mine){queueDone(item);
          MY_CLAIMS=MY_CLAIMS.filter(function(c){return c.id!==item.id});
          saveCachedHistory(item.uid);updateAvailDOM();
          toast('That lead was already taken by another reseller.');return}
        if(mine){ /* detail saved, only the hide record is missing */
          return fbDb.collection('msr_claimed').doc(item.id)
            .set({section:item.sec,leadId:item.id,
              claimedAt:firebase.firestore.FieldValue.serverTimestamp()})
            .then(function(){queueDone(item)}).catch(function(){})}
      }).catch(function(){});
    }
    if(e&&e.code==='permission-denied'&&item.tries===2)
      toast('Lead is saved in your history on this phone. Server save is pending and will finish automatically. Do not message this lead again.');
    scheduleQueue(Math.min(60000,4000*Math.pow(2,Math.min(item.tries,4))));
  }).then(function(){
    QUEUE_RUNNING=false;
    var s2=session();
    if(s2&&PENDING.some(function(p){return p.uid===s2.uid}))scheduleQueue(800);
  });
}

/* ---------- card pieces ---------- */
function avatarHTML(l){
  var biz=bizOfCard(l),col=BIZ_COLORS[biz]||BIZ_COLORS['Other Business'];
  var img=l.logo||l.img||l.image||'';
  return '<div class="rs-avatar" style="background:'+col[0]+'" aria-hidden="true">'
    +'<span>'+esc(bizInitials(l.name))+'</span>'
    +(img?'<img src="'+esc(normUrl(img))+'" alt="" loading="lazy" onerror="this.remove()">':'')
    +'<span class="rs-avatar-badge" style="color:'+col[1]+'">'+icon(bizIcon(biz))+'</span></div>';
}
function bizHeadHTML(l){
  var biz=bizOfCard(l);
  var typeLine=[l.type,biz].filter(function(x,i,a){return x&&a.indexOf(x)===i}).join(' · ');
  var loc=[l.area,l.city,l.country].filter(function(x,i,a){return x&&a.indexOf(x)===i}).join(', ');
  var phone=(l.phone&&String(l.phone).indexOf('@')===-1)?l.phone:'';
  var email=emailOf(l);
  return '<div class="rs-bizhead">'+avatarHTML(l)+'<div class="rs-bizinfo">'
    +'<div class="rs-bizname">'+esc(l.name||'Business')+'</div>'
    +(typeLine?'<div class="rs-biztype">'+esc(typeLine)+'</div>':'')
    +(loc?'<div class="rs-bizloc">'+icon('pin')+'<span>'+esc(loc)+'</span></div>':'')
    +(phone?'<div class="rs-bizloc">'+icon('phone')+'<span>'+esc(phone)+'</span></div>':'')
    +(email?'<div class="rs-bizloc">'+icon('mail')+'<span>'+esc(email)+'</span></div>':'')
    +'</div></div>';
}
var SRC_EN={'Facebook se mili':'Found on Facebook','Instagram se mili':'Found on Instagram',
'Threads se mili':'Found on Threads','TikTok se mili':'Found on TikTok',
'YouTube se mili':'Found on YouTube','Google listing se mili':'Found on Google listing',
'OLX se mili':'Found on OLX','Online listing se mili':'Found on online listing',
'Online search se mili':'Found by online search'};
function sourceText(l){
  var src=String(l.source||'').trim();
  if(!src)return'';
  if(SRC_EN[src])return SRC_EN[src];
  if(/^https?:\/\//i.test(src))return''; /* raw URL: View source link covers it */
  return src;
}
function srcBoxHTML(l,tgt){
  var src=sourceText(l);
  return '<div class="rs-srcbox">'
    +'<div class="rs-srcrow"><span class="rs-srclabel">Where this lead came from</span>'
    +'<span class="rs-srcval">'+esc(leadKind(l))
    +(src?' — '+esc(src):'')
    +(l.srclink?' · <a href="'+esc(normUrl(l.srclink))+'" target="_blank" rel="noopener">View source</a>':'')
    +'</span></div>'
    +'<div class="rs-srcrow"><span class="rs-srclabel">Where your message will go</span>'
    +'<span class="rs-srcval">'+esc(chLabel(l.ch||l.channel))+' — '+esc(tgt.hint)+'</span></div>'
    +'</div>';
}
function pitchHTML(pitch){
  var long=String(pitch||'').length>300;
  return '<div class="rs-pitchlabel">'+icon('msg')+'Ready message</div>'
    +'<div class="rs-pitch'+(long?' is-clamped':'')+'">'+esc(pitch)+'</div>'
    +(long?'<button class="rs-pitch-toggle" type="button" data-rs="pitch-toggle">Show full message</button>':'');
}
function leadCardHTML(l,sec){
  var tgt=leadTarget(l);
  var ch=l.ch||l.channel||'';
  return '<article class="rs-card" data-leadid="'+esc(l.id)+'">'
    +bizHeadHTML(l)
    +'<div class="rs-badges">'
    +'<span class="rs-badge rs-badge--kind">'+icon('shield')+esc(leadKind(l))+'</span>'
    +'<span class="rs-badge">'+icon(chIcon(ch))+esc(chLabel(ch))+'</span>'
    +(l.cat?'<span class="rs-badge">'+icon(catIcon(l.cat))+esc(l.cat)+'</span>':'')
    +'</div>'
    +srcBoxHTML(l,tgt)
    +pitchHTML(l.pitch)
    +'<div class="rs-actions">'
    +'<button class="rs-btn '+tgt.btnClass+'" type="button" data-rs="claim" data-sec="'+esc(sec)+'" data-id="'+esc(l.id)+'">'
    +icon(tgt.btnClass==='rs-btn--mail'?'mail':'send')+esc(tgt.label)+'</button>'
    +'<button class="rs-btn rs-btn--ghost" type="button" data-rs="copy" data-id="'+esc(l.id)+'" data-sec="'+esc(sec)+'">'
    +icon('copy')+'Copy Message</button>'
    +'</div></article>';
}
function historyCardHTML(c){
  var saving=PENDING.some(function(p){return p.id===c.id});
  var lead={name:c.name,type:c.type,ch:c.channel,channel:c.channel,cat:c.category,
    country:c.country,city:c.city,area:c.area,phone:c.phone,link:c.link,
    pitch:c.pitch,kind:c.kind,source:c.source,srclink:c.srclink,logo:c.logo};
  var tgt=leadTarget(lead);
  return '<article class="rs-card" data-histid="'+esc(c.id)+'">'
    +bizHeadHTML(lead)
    +'<div class="rs-badges">'
    +'<span class="rs-badge">'+icon(SECTIONS[c.section]?SECTIONS[c.section].icon:'layers')
    +esc(SECTIONS[c.section]?SECTIONS[c.section].name:c.section)+'</span>'
    +'<span class="rs-badge rs-badge--done">'+icon('check')+'Messaged on '+esc(fmtDate(c.claimedAt))+'</span>'
    +(saving?'<span class="rs-badge rs-badge--warn">'+icon('alert')
      +'Saving to server — this lead is yours, do not message again</span>':'')
    +'</div>'
    +srcBoxHTML(lead,tgt)
    +pitchHTML(c.pitch)
    +'<div class="rs-actions">'
    +'<button class="rs-btn '+tgt.btnClass+'" type="button" data-rs="reopen" data-id="'+esc(c.id)+'">'
    +icon(tgt.btnClass==='rs-btn--mail'?'mail':'send')+esc(tgt.label)+'</button>'
    +'<button class="rs-btn rs-btn--ghost" type="button" data-rs="copy-hist" data-id="'+esc(c.id)+'">'
    +icon('copy')+'Copy Message</button>'
    +'</div></article>';
}

/* ---------- lead overrides (msr_lead_overrides) ----------
   Record: {leadId, section, hidden, deleted, edited, added, lead:{...}}
   hidden/deleted leads never show, edited leads show the new detail,
   added leads join their section list. Matched by leadId, so target
   sections (t1-t4) follow the same rule. If the collection cannot be
   read (rules), overrides are skipped and the panel works as before. */
var OVERRIDES={},OVERRIDE_UNSUB=null,OVERRIDES_STATE='idle';
var HIDDEN_IDS=new Set(),EDITED_LEADS={},ADDED_BY_SEC={};
function rebuildOverrideMaps(){
  HIDDEN_IDS=new Set();EDITED_LEADS={};ADDED_BY_SEC={};
  Object.keys(OVERRIDES).forEach(function(id){
    var o=OVERRIDES[id]||{};
    if(o.hidden||o.deleted)HIDDEN_IDS.add(id);
    if(o.lead&&typeof o.lead==='object'){
      if(o.edited)EDITED_LEADS[id]=o.lead;
      if(o.added&&o.section&&!o.hidden&&!o.deleted){
        var lead={};for(var k in o.lead)lead[k]=o.lead[k];
        lead.id=lead.id||id;
        if(!lead.osec&&!isTarget(o.section))lead.osec=o.section;
        (ADDED_BY_SEC[o.section]=ADDED_BY_SEC[o.section]||[]).push(lead);
      }
    }
  });
}
function effectiveLead(l){
  var ed=EDITED_LEADS[l.id];
  if(!ed)return l;
  var out={};for(var k in l)out[k]=l[k];
  for(var k2 in ed)out[k2]=ed[k2];
  out.id=l.id;if(l.osec)out.osec=l.osec;
  return out;
}
function buildEffectiveList(raw,sec,maps){
  maps=maps||{hidden:HIDDEN_IDS,edited:EDITED_LEADS,added:ADDED_BY_SEC};
  var out=[],seen={};
  (raw||[]).forEach(function(l){
    if(maps.hidden.has(l.id))return;
    seen[l.id]=1;
    var ed=maps.edited[l.id];
    if(ed){var m={};for(var k in l)m[k]=l[k];for(var k2 in ed)m[k2]=ed[k2];
      m.id=l.id;if(l.osec)m.osec=l.osec;out.push(m)}
    else out.push(l);
  });
  ((maps.added||{})[sec]||[]).forEach(function(l){
    if(maps.hidden.has(l.id)||seen[l.id])return;
    out.push(l);
  });
  return out;
}
function visibleList(sec){return buildEffectiveList(LEADS[sec]||[],sec)}
function findEffectiveLead(sec,id){
  var raw=(LEADS[sec]||[]).filter(function(x){return x.id===id})[0];
  if(raw)return HIDDEN_IDS.has(id)?null:effectiveLead(raw);
  var added=(ADDED_BY_SEC[sec]||[]).filter(function(x){return x.id===id})[0];
  return added&&!HIDDEN_IDS.has(id)?added:null;
}
function startOverrides(){
  if(OVERRIDE_UNSUB||!fbDb)return;
  try{
    OVERRIDE_UNSUB=fbDb.collection('msr_lead_overrides').onSnapshot(function(snap){
      OVERRIDES={};
      snap.forEach(function(d){var v=d.data()||{};v.leadId=v.leadId||d.id;
        OVERRIDES[v.leadId]=v});
      rebuildOverrideMaps();OVERRIDES_STATE='ready';
      updateAvailDOM();
      var ae=document.activeElement;
      var typing=ae&&ae.id&&ae.id.indexOf('rs')===0&&ae.tagName==='INPUT';
      if(VIEW.name==='section'&&!typing)renderApp(true);
      else if(VIEW.name==='section'){
        document.querySelectorAll('#resellerApp [data-leadid]').forEach(function(el){
          if(HIDDEN_IDS.has(el.getAttribute('data-leadid')))el.remove()});
      }
      if(VIEW.name==='home')renderApp(true);
    },function(e){
      /* rules may not allow this read yet: skip overrides, panel stays up */
      OVERRIDES_STATE='skipped';OVERRIDE_UNSUB=null;
      try{console.warn('[MusaReseller] lead overrides skipped:',(e&&e.code)||e)}catch(_){}
    });
  }catch(e){OVERRIDES_STATE='skipped';OVERRIDE_UNSUB=null}
}
function stopOverrides(){
  if(OVERRIDE_UNSUB){try{OVERRIDE_UNSUB()}catch(e){}OVERRIDE_UNSUB=null}
  OVERRIDES={};OVERRIDES_STATE='idle';rebuildOverrideMaps();
}

/* ---------- view state ---------- */
var VIEW={name:'login'};
var LOGIN_MSG='';
var CARD_ALL=[],CARD_FILTERED=[],CARD_SEC='',CARD_SHOWN=PAGE_CARDS;
var ROW_ALL=[],ROW_SHOWN=PAGE_ROWS,ROW_FIELD='';
var HIST_SHOWN=PAGE_CARDS;
var SEARCH_TIMER=null;

function appEl(){return document.getElementById('resellerApp')}
function toast(t){
  var el=document.getElementById('rsToast');
  if(!el){el=document.createElement('div');el.id='rsToast';el.className='rs-toast';
    document.body.appendChild(el)}
  el.textContent=t;el.classList.add('is-show');
  clearTimeout(el._t);el._t=setTimeout(function(){el.classList.remove('is-show')},3400);
}
function updateAvailDOM(){
  if(typeof document==='undefined')return;
  document.querySelectorAll('#resellerApp [data-avail]').forEach(function(el){
    var v=availCount(el.getAttribute('data-avail'));
    el.textContent=v==null?'...':fmt(v)});
  document.querySelectorAll('#resellerApp [data-histcount]').forEach(function(el){
    el.textContent=fmt(MY_CLAIMS.length)});
  document.querySelectorAll('#resellerApp [data-totalavail]').forEach(function(el){
    var secs=mySections(),sum=0,known=true;
    secs.forEach(function(k){var v=availCount(k);if(v==null)known=false;else sum+=v});
    el.textContent=known?fmt(sum):'...'});
}
function removeCardDOM(id){
  var el=document.querySelector('#resellerApp [data-leadid="'+id+'"]');
  if(el)el.remove();
}
function subbarHTML(active){
  var s=session();if(!s)return'';
  return '<div class="rs-subbar rs-anim">'
    +'<div class="rs-user"><span class="rs-user-ava">'+esc(bizInitials(s.name))+'</span>'
    +'<span><b>'+esc(s.name)+'</b><small>Reseller Partner</small></span></div>'
    +'<button class="rs-navbtn'+(active==='home'?' is-active':'')+'" type="button" data-rs="nav-home">'
    +icon('layers')+'My Leads</button>'
    +'<button class="rs-navbtn'+(active==='history'?' is-active':'')+'" type="button" data-rs="nav-history">'
    +icon('clock')+'My History (<span data-histcount>'+fmt(MY_CLAIMS.length)+'</span>)</button>'
    +'<button class="rs-navbtn rs-navbtn--logout" type="button" data-rs="logout">'
    +icon('logout')+'Logout</button></div>';
}
function bannerHTML(){
  var h='';
  if(CLAIMS_STATE==='error'&&CLAIMS_ERR)
    h+='<div class="rs-banner">'+icon('alert')+'<span>'+esc(CLAIMS_ERR)+'</span></div>';
  return h;
}

/* ---------- login ---------- */
function loginHTML(){
  return '<div class="rs-wrap"><div class="rs-login-wrap">'
    +'<img class="rs-login-logo" src="images/musa-logo-cut.png" alt="Musa Store logo">'
    +'<div class="rs-anim" style="text-align:center"><h1 class="rs-h1">Musa Store <span class="rs-grad">Resellers</span></h1>'
    +'<p class="rs-lead" style="margin-inline:auto">Professional leads for professional resellers, right here inside Musa Store. Login, open your sections, message a lead in one tap.</p></div>'
    +'<div class="rs-login-card rs-anim-zoom"><h2>Reseller Login</h2>'
    +'<p class="rs-login-sub">Enter the username and password given to you by Musa Store.</p>'
    +'<div class="rs-field"><label for="rsUser">Username</label>'
    +'<input class="rs-input" id="rsUser" autocomplete="username" placeholder="Your username"></div>'
    +'<div class="rs-field"><label for="rsPass">Password</label>'
    +'<input class="rs-input" id="rsPass" type="password" autocomplete="current-password" placeholder="Your password"></div>'
    +'<div class="rs-err'+(LOGIN_MSG?' is-show':'')+'" id="rsLoginErr">'+esc(LOGIN_MSG)+'</div>'
    +'<button class="rs-btn rs-btn--primary rs-btn--block" style="margin-top:22px;padding:17px" type="button" id="rsLoginBtn" data-rs="login">'
    +icon('send')+'Login</button>'
    +'<p class="rs-login-note">No account? Reseller accounts are created by Musa Store only.</p></div>'
    +'<div class="rs-steps rs-anim"><h3>How it works</h3>'
    +'<div class="rs-step"><span class="rs-step-num">1</span><p>Musa Store creates your reseller account and gives you the lead sections for your work.</p></div>'
    +'<div class="rs-step"><span class="rs-step-num">2</span><p>Login here and open only the sections given to you. Counts always show leads still available.</p></div>'
    +'<div class="rs-step"><span class="rs-step-num">3</span><p>Every lead has a ready message. Tap the message button and WhatsApp or email opens with the message ready.</p></div>'
    +'<div class="rs-step"><span class="rs-step-num">4</span><p>That lead moves to your history and hides from every other reseller, so nobody else messages your customer.</p></div>'
    +'</div></div></div>';
}
function doLogin(){
  var uEl=document.getElementById('rsUser'),pEl=document.getElementById('rsPass');
  var btn=document.getElementById('rsLoginBtn'),err=document.getElementById('rsLoginErr');
  var u=uEl?uEl.value.trim():'',p=pEl?pEl.value:'';
  function fail(t){LOGIN_MSG=t;
    if(err){err.textContent=t;err.classList.add('is-show')}
    if(btn){btn.disabled=false;btn.innerHTML=icon('send')+'Login'}}
  if(!u||!p)return fail('Enter your username and password.');
  if(btn){btn.disabled=true;btn.textContent='Logging in...'}
  ensureFirebase().then(function(){
    return fbAuth.signInWithEmailAndPassword(msrEmail(u),p);
  }).then(function(cred){
    return fbDb.collection('msr_users').doc(cred.user.uid).get().then(function(doc){
      if(!doc.exists||doc.data().active===false){
        return fbAuth.signOut().then(function(){
          fail('This account is not active. Please contact Musa Store.')});
      }
      var d=doc.data();
      claimsReset();stopOverrides();LOGIN_MSG='';
      setSession({role:'user',name:d.username||u,uid:cred.user.uid,sections:d.sections||[]});
      VIEW={name:'home'};
      loadCounts().catch(function(){});
      ensureClaims();prefetchSections();
      toast('Welcome, '+(d.username||u));
      renderApp();
    });
  }).catch(function(e){fail(msrErr(e))});
}
function doLogout(){
  var done=function(){
    setSession(null);claimsReset();stopOverrides();
    VIEW={name:'login'};LOGIN_MSG='';
    renderApp();toast('Logged out. See you soon.')};
  if(fbAuth)fbAuth.signOut().then(done).catch(done);else done();
}

/* ---------- home / dashboard ---------- */
function homeHTML(){
  var secs=mySections();
  var h='<div class="rs-wrap">'+subbarHTML('home')+bannerHTML()
    +'<div class="rs-anim"><h1 class="rs-h1">My <span class="rs-grad">Leads</span></h1>'
    +'<p class="rs-lead">Choose a section to start. Leads already messaged by any reseller are hidden, so every lead you see is still available.</p></div>'
    +'<div class="rs-stats rs-anim">'
    +'<div class="rs-stat"><div class="rs-stat-num" data-totalavail>...</div><div class="rs-stat-label">Available Leads</div></div>'
    +'<div class="rs-stat"><div class="rs-stat-num">'+fmt(secs.length)+'</div><div class="rs-stat-label">Your Sections</div></div>'
    +'<div class="rs-stat"><div class="rs-stat-num" data-histcount>'+fmt(MY_CLAIMS.length)+'</div><div class="rs-stat-label">Messaged By You</div></div>'
    +'</div>';
  if(!secs.length){
    h+='<div class="rs-empty rs-anim">'+icon('layers')
      +'<h3>No sections given yet</h3><p>Your account has no lead sections right now. Please contact Musa Store and your sections will appear here automatically.</p></div>';
  }else{
    h+='<div class="rs-grid rs-stagger">'
      +secs.map(function(k){
        var v=availCount(k);
        return '<button class="rs-tile" type="button" data-rs="open-sec" data-sec="'+k+'">'
          +'<span class="rs-tile-count"><span data-avail="'+k+'">'+(v==null?'...':fmt(v))+'</span><small>available</small></span>'
          +'<span class="rs-tile-ico">'+icon(SECTIONS[k].icon)+'</span>'
          +'<b>'+esc(SECTIONS[k].name)+'</b><p>'+esc(SECTIONS[k].desc)+'</p>'
          +'<span class="rs-tile-cta">Open leads '+icon('arrow')+'</span></button>';
      }).join('')
      +'<button class="rs-tile" type="button" data-rs="nav-history">'
      +'<span class="rs-tile-count"><span data-histcount>'+fmt(MY_CLAIMS.length)+'</span><small>messaged</small></span>'
      +'<span class="rs-tile-ico">'+icon('clock')+'</span>'
      +'<b>My History</b><p>Leads you have messaged. They stay hidden from all other resellers.</p>'
      +'<span class="rs-tile-cta">Open history '+icon('arrow')+'</span></button>'
      +'</div>';
  }
  return h+'</div>';
}

/* ---------- history ---------- */
function historyHTML(){
  var bySec={};MY_CLAIMS.forEach(function(c){bySec[c.section]=(bySec[c.section]||0)+1});
  var h='<div class="rs-wrap">'+subbarHTML('history')+bannerHTML()
    +'<div class="rs-anim"><h1 class="rs-h1">My <span class="rs-grad">History</span></h1>'
    +'<p class="rs-lead">You have messaged <b data-histcount>'+fmt(MY_CLAIMS.length)+'</b> lead'
    +(MY_CLAIMS.length===1?'':'s')+'. These leads are hidden from all other resellers.</p></div>';
  var keys=Object.keys(SECTIONS).filter(function(k){return bySec[k]});
  if(keys.length){
    h+='<div class="rs-chips rs-anim">'+keys.map(function(k){
      return '<span class="rs-chip">'+icon(SECTIONS[k].icon)+esc(SECTIONS[k].name)
        +' · '+fmt(bySec[k])+'</span>'}).join('')+'</div>';
  }
  if(!MY_CLAIMS.length){
    h+='<div class="rs-empty rs-anim">'+icon('clock')
      +'<h3>No leads messaged yet</h3><p>When you message a lead, it will appear here in your history.</p>'
      +'<button class="rs-btn rs-btn--primary" style="margin-top:18px" type="button" data-rs="nav-home">Open My Leads</button></div>';
  }else{
    h+='<div class="rs-searchbar rs-anim">'+icon('search')
      +'<input class="rs-search" id="rsHistSearch" type="search" placeholder="Search your history by name, city or section" value="'+esc(VIEW.histQ||'')+'"></div>'
      +'<div class="rs-cards" id="rsHistCards"></div>';
  }
  return h+'</div>';
}
function paintHistory(){
  var box=document.getElementById('rsHistCards');if(!box)return;
  var q=String(VIEW.histQ||'').toLowerCase().trim();
  var list=q?MY_CLAIMS.filter(function(c){
    return ((c.name||'')+' '+(c.type||'')+' '+(c.city||'')+' '+(c.country||'')+' '
      +(SECTIONS[c.section]?SECTIONS[c.section].name:c.section||''))
      .toLowerCase().indexOf(q)>-1}):MY_CLAIMS;
  box.innerHTML=list.slice(0,HIST_SHOWN).map(historyCardHTML).join('')
    +(list.length>HIST_SHOWN
      ?'<button class="rs-btn rs-btn--primary rs-btn--block rs-showmore" type="button" data-rs="hist-more">Show More ('+fmt(list.length-HIST_SHOWN)+' more)</button><div data-rs-sentinel="history"></div>'
      :'')
    +(!list.length?'<div class="rs-empty">'+icon('search')+'<h3>Nothing found</h3><p>Try another name or city.</p></div>':'');
  observeSentinels();
}

/* ---------- section browsing ---------- */
function groupBy(list,key){
  var m={},order=[];
  list.forEach(function(l){var k=l[key]==null||l[key]===''?'Other':l[key];
    if(!(k in m)){m[k]=0;order.push(k)}m[k]++});
  var chOrd=['whatsapp','email','instagram','facebook','threads','youtube','x','olx','linkedin','airtasker'];
  return order.map(function(k){return[k,m[k]]}).sort(function(a,b){
    return key==='ch'?(chOrd.indexOf(a[0])-chOrd.indexOf(b[0])):(b[1]-a[1])});
}
function rowsHTML(rows,field){
  ROW_ALL=rows;ROW_FIELD=field;ROW_SHOWN=PAGE_ROWS;
  return '<div class="rs-searchbar rs-anim">'+icon('search')
    +'<input class="rs-search" id="rsRowSearch" type="search" placeholder="Search in this list"></div>'
    +'<div class="rs-rows" id="rsRows">'+rows.slice(0,ROW_SHOWN).join('')
    +(rows.length>ROW_SHOWN?moreRowsBtn(rows.length):'')+'</div>';
}
function moreRowsBtn(total){
  return '<button class="rs-btn rs-btn--primary rs-btn--block rs-showmore" type="button" data-rs="rows-more">Show More ('
    +fmt(total-ROW_SHOWN)+' more)</button>';
}
function paintRows(){
  var box=document.getElementById('rsRows');if(!box)return;
  var qEl=document.getElementById('rsRowSearch');
  var q=qEl?qEl.value.toLowerCase().trim():'';
  var rows=q?ROW_ALL.filter(function(r){
    return r.toLowerCase().indexOf(q)>-1}):ROW_ALL;
  box.innerHTML=rows.slice(0,ROW_SHOWN).join('')
    +(rows.length>ROW_SHOWN?moreRowsBtn(rows.length):'')
    +(!rows.length?'<div class="rs-empty">'+icon('search')+'<h3>Nothing found</h3><p>Try another word.</p></div>':'');
}
function rowBtn(field,value,label,count,iconName,flagCountry){
  return '<button class="rs-row" type="button" data-rs="row" data-field="'+esc(field)
    +'" data-value="'+esc(value)+'">'
    +(flagCountry&&FLAGS[flagCountry]
      ?'<img class="rs-flag" src="https://flagcdn.com/w80/'+FLAGS[flagCountry]+'.png" alt="" loading="lazy">'
      :'<span class="rs-row-ico">'+icon(iconName||'pin')+'</span>')
    +'<span class="rs-row-name">'+esc(label)+'</span>'
    +'<span class="rs-row-n">'+fmt(count)+' leads</span>'
    +'<svg class="rs-icon rs-row-chev" viewBox="0 0 24 24">'+ICONS.chev+'</svg></button>';
}
function crumbHTML(parts){
  return '<div class="rs-crumb">'+parts.map(function(p,i){
    return (i?'<span class="rs-sep">›</span>':'')
      +(i===parts.length-1?'<b>'+esc(p)+'</b>':'<span>'+esc(p)+'</span>');
  }).join('')+'</div>';
}
function cardsBlockHTML(title,count,placeholder){
  return '<h2 class="rs-h2 rs-anim">'+title+' <small>('+fmt(count)+' available)</small></h2>'
    +'<div class="rs-searchbar rs-anim">'+icon('search')
    +'<input class="rs-search" id="rsCardSearch" type="search" placeholder="'+esc(placeholder||'Search name, type, area or phone')+'" value="'+esc(VIEW.q||'')+'"></div>'
    +'<p class="rs-resultline" id="rsResultLine"></p>'
    +'<div class="rs-cards" id="rsCards"></div>';
}
function paintCards(){
  var box=document.getElementById('rsCards');if(!box)return;
  var list=CARD_FILTERED.filter(function(l){return !CLAIMED.has(l.id)&&!HIDDEN_IDS.has(l.id)});
  box.innerHTML=list.slice(0,CARD_SHOWN).map(function(l){
    return leadCardHTML(l,CARD_SEC)}).join('')
    +(list.length>CARD_SHOWN
      ?'<button class="rs-btn rs-btn--primary rs-btn--block rs-showmore" type="button" data-rs="cards-more">Show More Leads ('+fmt(list.length-CARD_SHOWN)+' more)</button><div data-rs-sentinel="cards"></div>'
      :'')
    +(!list.length?'<div class="rs-empty">'+icon('check')
      +'<h3>No leads here</h3><p>They may all be taken already, or your search found nothing. Try going back and opening another group.</p></div>':'');
  var line=document.getElementById('rsResultLine');
  if(line)line.textContent=list.length
    ?'Showing '+fmt(Math.min(CARD_SHOWN,list.length))+' of '+fmt(list.length)+' available leads. Tap the message button and the lead is yours.'
    :'';
  observeSentinels();
}
function filterCards(){
  var q=String(VIEW.q||'').toLowerCase().trim();
  CARD_FILTERED=q?CARD_ALL.filter(function(l){
    return ((l.name||'')+' '+(l.type||'')+' '+(l.cat||'')+' '+bizOf(l)+' '
      +(l.area||'')+' '+(l.city||'')+' '+(l.country||'')+' '+(l.phone||'')+' '+emailOf(l))
      .toLowerCase().indexOf(q)>-1}):CARD_ALL;
  CARD_SHOWN=PAGE_CARDS;paintCards();
}
function setCards(list,sec){
  CARD_ALL=list;CARD_SEC=sec;CARD_SHOWN=PAGE_CARDS;
  var q=String(VIEW.q||'').toLowerCase().trim();
  CARD_FILTERED=q?list.filter(function(l){
    return ((l.name||'')+' '+(l.type||'')+' '+(l.cat||'')+' '+bizOf(l)+' '
      +(l.area||'')+' '+(l.city||'')+' '+(l.country||'')+' '+(l.phone||'')+' '+emailOf(l))
      .toLowerCase().indexOf(q)>-1}):list;
}
function loadingHTML(title,count){
  return '<div class="rs-wrap">'+subbarHTML('home')+bannerHTML()
    +'<button class="rs-back" type="button" data-rs="nav-home">'+icon('arrow')+'Back to My Leads</button>'
    +'<div class="rs-loading rs-anim-zoom"><div class="rs-spinner"></div>'
    +'<h2>'+esc(title)+'</h2><p>Loading '+(count==null?'':fmt(count)+' ')+'leads. One moment...</p></div></div>';
}
function sectionHTML(){
  var sec=VIEW.sec;
  if(mySections().indexOf(sec)===-1){
    return '<div class="rs-wrap">'+subbarHTML('home')
      +'<div class="rs-empty rs-anim">'+icon('shield')
      +'<h3>Section not available</h3><p>This section is not given to your account.</p>'
      +'<button class="rs-btn rs-btn--primary" style="margin-top:18px" type="button" data-rs="nav-home">Back to My Leads</button></div></div>';
  }
  if(!LEADS[sec]){
    var wanted=sec;
    loadCounts().catch(function(){}).then(function(){return ensureSection(wanted)})
      .then(function(){if(VIEW.name==='section'&&VIEW.sec===wanted)renderApp(true)})
      .catch(function(){toast('Leads could not load. Check your connection and try again.');
        if(VIEW.name==='section'&&VIEW.sec===wanted){VIEW={name:'home'};renderApp(true)}});
    return loadingHTML(SECTIONS[sec].name,availCount(sec));
  }
  var list=visibleList(sec).filter(function(l){return !CLAIMED.has(l.id)});
  var head='<div class="rs-wrap">'+subbarHTML('home')+bannerHTML()
    +'<button class="rs-back" type="button" data-rs="sec-back">'+icon('arrow')+'Back</button>';
  var crumb=[SECTIONS[sec].name];

  /* ---- target sections: country, then city, then leads ---- */
  if(isTarget(sec)){
    if(VIEW.country)crumb.push(VIEW.country);
    if(VIEW.city)crumb.push(VIEW.city);
    head+=crumbHTML(crumb);
    if(!VIEW.country){
      return head+'<h2 class="rs-h2 rs-anim">Choose Country</h2>'
        +'<p class="rs-lead" style="margin-bottom:4px">'+fmt(list.length)+' leads. Open a country, then a city, then the leads.</p>'
        +rowsHTML(groupBy(list,'country').map(function(g){
          return rowBtn('country',g[0],g[0],g[1],'globe',g[0])}),'country')+'</div>';
    }
    list=list.filter(function(l){return (l.country||'Other')===VIEW.country});
    if(!VIEW.city){
      return head+'<h2 class="rs-h2 rs-anim">'
        +(FLAGS[VIEW.country]?'<img class="rs-flag" src="https://flagcdn.com/w80/'+FLAGS[VIEW.country]+'.png" alt="">':'')
        +esc(VIEW.country)+' — Choose City</h2>'
        +rowsHTML(groupBy(list,'city').map(function(g){
          return rowBtn('city',g[0],g[0],g[1],'pin')}),'city')+'</div>';
    }
    var key=sec+'|'+VIEW.country+'|'+VIEW.city;
    var full=TARGET_FULL[key]||list.some(function(l){return l.pitch});
    if(!full){
      var wsec=sec,wc=VIEW.country,wcity=VIEW.city;
      targetCityFull(sec,VIEW.country,VIEW.city)
        .then(function(){if(VIEW.name==='section'&&VIEW.sec===wsec&&VIEW.country===wc&&VIEW.city===wcity)renderApp(true)})
        .catch(function(){toast('Leads could not load. Check your connection and try again.')});
      return head+'<div class="rs-loading rs-anim-zoom"><div class="rs-spinner"></div>'
        +'<h2>'+esc(VIEW.city)+'</h2><p>Loading leads. One moment...</p></div></div>';
    }
    list=list.filter(function(l){return (l.city||'Other')===VIEW.city&&l.pitch});
    setCards(list,sec);
    return head+cardsBlockHTML(esc(VIEW.city)+', '+esc(VIEW.country),list.length,
      'Search name or type')+'</div>';
  }

  /* ---- normal sections ---- */
  var channels=groupBy(list,'ch');
  if(!VIEW.ch&&channels.length>1){
    head+=crumbHTML(crumb);
    return head+'<h2 class="rs-h2 rs-anim">Choose Channel</h2>'
      +'<p class="rs-lead" style="margin-bottom:4px">'+fmt(list.length)+' leads in '+esc(SECTIONS[sec].name)+'. Pick where you want to message first.</p>'
      +rowsHTML(channels.map(function(g){
        return rowBtn('ch',g[0],chLabel(g[0])+' Leads',g[1],chIcon(g[0]))}),'ch')+'</div>';
  }
  var ch=VIEW.ch||(channels[0]&&channels[0][0]);
  if(ch){list=list.filter(function(l){return l.ch===ch});crumb.push(chLabel(ch))}

  if(HAS_CAT.indexOf(sec)>-1&&!VIEW.cat){
    var cats=groupBy(list,'cat');
    if(cats.length>1){
      head+=crumbHTML(crumb);
      var isFsd=sec==='fsd';
      return head+'<h2 class="rs-h2 rs-anim">'+(isFsd?'Faisalabad — Choose Area':'Choose Category')+'</h2>'
        +(isFsd?'<p class="rs-lead" style="margin-bottom:4px">'+fmt(list.length)+' leads. Area first, then category, then leads.</p>':'')
        +rowsHTML(cats.map(function(g){
          return rowBtn('cat',g[0],g[0],g[1],catIcon(g[0]))}),'cat')+'</div>';
    }
    if(cats.length===1){VIEW.cat=cats[0][0];(VIEW._auto=VIEW._auto||{}).cat=true}
  }
  if(VIEW.cat){list=list.filter(function(l){return (l.cat||'Other')===VIEW.cat});
    crumb.push(VIEW.cat)}

  /* Faisalabad: area, then business category, then leads */
  if(sec==='fsd'&&VIEW.cat&&!VIEW.biz){
    var bc={};list.forEach(function(l){var b=bizOf(l);bc[b]=(bc[b]||0)+1});
    head+=crumbHTML(crumb);
    var rows=[rowBtn('biz','All','All Categories',list.length,'layers')]
      .concat(BIZ_ORDER.filter(function(b){return bc[b]}).map(function(b){
        return rowBtn('biz',b,b,bc[b],bizIcon(b))}));
    return head+'<h2 class="rs-h2 rs-anim">'+esc(VIEW.cat)+', Faisalabad — Choose Category</h2>'
      +'<p class="rs-lead" style="margin-bottom:4px">'+fmt(list.length)+' leads. Pick a category, leads come after that.</p>'
      +rowsHTML(rows,'biz')+'</div>';
  }
  if(sec==='fsd'&&VIEW.biz){
    if(VIEW.biz!=='All')list=list.filter(function(l){return bizOf(l)===VIEW.biz});
    crumb.push(VIEW.biz==='All'?'All Categories':VIEW.biz);
    head+=crumbHTML(crumb);
    setCards(list,sec);
    return head+cardsBlockHTML(
      esc(VIEW.biz==='All'?'All Categories':VIEW.biz)+' — '+esc(VIEW.cat)+', Faisalabad',
      list.length,'Search name, smog hub, pizza, mobile')+'</div>';
  }

  /* country, then city, then area (single-value levels are skipped) */
  var levels=[['country','Choose Country','globe'],['city','Choose City','pin'],['area','Choose Area','pin']];
  for(var i=0;i<levels.length;i++){
    var field=levels[i][0];
    if(VIEW[field]){
      list=list.filter(function(l){return (l[field]||'Other')===VIEW[field]});
      crumb.push(VIEW[field]);continue;
    }
    var groups=groupBy(list,field);
    if(groups.length===1){VIEW[field]=groups[0][0];(VIEW._auto=VIEW._auto||{})[field]=true;
      list=list.filter(function(l){return (l[field]||'Other')===VIEW[field]});
      crumb.push(VIEW[field]);continue}
    head+=crumbHTML(crumb);
    return head+'<h2 class="rs-h2 rs-anim">'+levels[i][1]+'</h2>'
      +rowsHTML(groups.map(function(g){
        return rowBtn(field,g[0],g[0],g[1],levels[i][2],
          field==='country'?g[0]:null)}),field)+'</div>';
  }
  head+=crumbHTML(crumb);
  setCards(list,sec);
  var titleParts=[VIEW.area,VIEW.city].filter(function(x,i,a){
    return x&&x!=='Other'&&a.indexOf(x)===i});
  return head+cardsBlockHTML(esc(titleParts.join(', ')||SECTIONS[sec].name),
    list.length)+'</div>';
}
function sectionBack(){
  var order=isTarget(VIEW.sec)
    ?['city','country']
    :(VIEW.sec==='fsd'?['biz','cat','ch']:['area','city','country','cat','ch']);
  for(var i=0;i<order.length;i++){
    if(VIEW[order[i]]&&!(VIEW._auto&&VIEW._auto[order[i]])){
      /* clear this level and everything below it (auto-skipped
         single-value levels are not a back step of their own) */
      var idx=order.indexOf(order[i]);
      for(var j=0;j<=idx;j++){VIEW[order[j]]=null;
        if(VIEW._auto)delete VIEW._auto[order[j]]}
      VIEW.q='';renderApp();return;
    }
  }
  VIEW={name:'home'};renderApp();
}

/* ---------- render + events ---------- */
function renderApp(keepScroll){
  var app=appEl();if(!app)return;
  var s=session();
  if(!s){app.innerHTML=loginHTML();return}
  if(VIEW.name==='checking'){
    app.innerHTML='<div class="rs-wrap"><div class="rs-loading rs-anim-zoom">'
      +'<div class="rs-spinner"></div><h2>Opening your panel</h2>'
      +'<p>Checking your login. One moment...</p></div></div>';
    return;
  }
  if(VIEW.name==='history'){app.innerHTML=historyHTML();paintHistory()}
  else if(VIEW.name==='section'){app.innerHTML=sectionHTML();paintCards()}
  else{VIEW.name='home';app.innerHTML=homeHTML()}
  updateAvailDOM();
  if(!keepScroll)app.scrollTop=0;
}
var sentinelObserver=null;
function observeSentinels(){
  if(typeof IntersectionObserver==='undefined')return;
  if(sentinelObserver)sentinelObserver.disconnect();
  sentinelObserver=new IntersectionObserver(function(entries){
    entries.forEach(function(en){
      if(!en.isIntersecting)return;
      var kind=en.target.getAttribute('data-rs-sentinel');
      if(kind==='cards'){CARD_SHOWN+=PAGE_CARDS;paintCards()}
      if(kind==='history'){HIST_SHOWN+=PAGE_CARDS;paintHistory()}
    });
  },{root:appEl(),rootMargin:'600px'});
  document.querySelectorAll('#resellerApp [data-rs-sentinel]').forEach(function(el){
    sentinelObserver.observe(el)});
}
function onClick(e){
  var t=e.target.closest('[data-rs]');if(!t)return;
  var act=t.getAttribute('data-rs');
  if(act==='login')doLogin();
  else if(act==='logout')doLogout();
  else if(act==='nav-home'){VIEW={name:'home'};renderApp()}
  else if(act==='nav-history'){VIEW={name:'history',histQ:''};HIST_SHOWN=PAGE_CARDS;renderApp()}
  else if(act==='open-sec'){VIEW={name:'section',sec:t.getAttribute('data-sec'),q:''};renderApp()}
  else if(act==='sec-back')sectionBack();
  else if(act==='row'){VIEW[t.getAttribute('data-field')]=t.getAttribute('data-value');
    if(VIEW._auto)delete VIEW._auto[t.getAttribute('data-field')];
    VIEW.q='';renderApp()}
  else if(act==='rows-more'){ROW_SHOWN+=PAGE_ROWS;paintRows()}
  else if(act==='cards-more'){CARD_SHOWN+=PAGE_CARDS;paintCards()}
  else if(act==='hist-more'){HIST_SHOWN+=PAGE_CARDS;paintHistory()}
  else if(act==='claim')claimLead(t.getAttribute('data-sec'),t.getAttribute('data-id'));
  else if(act==='copy'){
    var l=findEffectiveLead(t.getAttribute('data-sec'),t.getAttribute('data-id'));
    if(l){copyText(l.pitch||'');toast('Message copied')}}
  else if(act==='copy-hist'||act==='reopen'){
    var c=MY_CLAIMS.filter(function(x){return x.id===t.getAttribute('data-id')})[0];
    if(!c)return;
    if(act==='copy-hist'){copyText(c.pitch||'');toast('Message copied')}
    else{var lead={name:c.name,ch:c.channel,channel:c.channel,link:c.link,
      pitch:c.pitch,phone:c.phone,kind:c.kind};
      var tgt=leadTarget(lead);openTarget(tgt,c.pitch);
      if(tgt.copy)toast('Message copied, paste it and send')}}
  else if(act==='pitch-toggle'){
    var card=t.closest('.rs-card');
    var pitch=card?card.querySelector('.rs-pitch'):null;
    if(pitch){var clamped=pitch.classList.toggle('is-clamped');
      t.textContent=clamped?'Show full message':'Hide message'}}
}
function onInput(e){
  if(e.target.id==='rsCardSearch'){
    VIEW.q=e.target.value;
    clearTimeout(SEARCH_TIMER);
    SEARCH_TIMER=setTimeout(filterCards,110);
  }else if(e.target.id==='rsRowSearch'){
    ROW_SHOWN=PAGE_ROWS;
    clearTimeout(SEARCH_TIMER);
    SEARCH_TIMER=setTimeout(paintRows,110);
  }else if(e.target.id==='rsHistSearch'){
    VIEW.histQ=e.target.value;HIST_SHOWN=PAGE_CARDS;
    clearTimeout(SEARCH_TIMER);
    SEARCH_TIMER=setTimeout(paintHistory,110);
  }
}
function onKeydown(e){
  if(e.key==='Enter'&&(e.target.id==='rsUser'||e.target.id==='rsPass')){
    e.preventDefault();doLogin();
  }
}

/* ---------- open / close (dashboard stays underneath) ---------- */
var wired=false;
function wire(){
  if(wired)return;wired=true;
  var app=appEl();if(!app)return;
  app.addEventListener('click',onClick);
  app.addEventListener('input',onInput);
  app.addEventListener('keydown',onKeydown);
  window.addEventListener('online',function(){processQueue()});
}
function open(){
  wire();loadPending();seedPending();
  var view=document.getElementById('resellerView');
  if(view&&view.classList.contains('is-open'))return; /* double handler guard */
  if(view)view.classList.add('is-open');
  document.body.classList.add('ms-lock');
  var s=session();
  loadCounts().then(function(){updateAvailDOM();
    if(VIEW.name==='home')renderApp(true)}).catch(function(){});
  if(!s){VIEW={name:'login'};renderApp();ensureFirebase().catch(function(){});return}
  VIEW={name:'checking'};renderApp();
  ensureFirebase().then(function(){return waitAuthUser()}).then(function(u){
    var cur=session();if(!cur){VIEW={name:'login'};renderApp();return}
    if(!u||u.uid!==cur.uid){
      setSession(null);claimsReset();stopOverrides();
      LOGIN_MSG='Your login has expired. Please login again.';
      VIEW={name:'login'};renderApp();return;
    }
    VIEW={name:'home'};renderApp();
    ensureClaims();prefetchSections();
  }).catch(function(){
    /* Firebase unreachable: keep the saved session visible with the
       honest banner from ensureClaims instead of a dead screen. */
    VIEW={name:'home'};renderApp();ensureClaims();
  });
}
function close(){
  var view=document.getElementById('resellerView');
  if(view)view.classList.remove('is-open');
  document.body.classList.remove('ms-lock');
}

if(typeof window!=='undefined')window.MusaReseller={open:open,close:close};
if(typeof module!=='undefined'&&module.exports){
  module.exports={SECTIONS:SECTIONS,leadTarget:leadTarget,emailOf:emailOf,
    emailParts:emailParts,bizInitials:bizInitials,bizOf:bizOf,leadKind:leadKind,
    buildEffectiveList:buildEffectiveList,decFixPitch:decFixPitch,
    royalFixPitch:royalFixPitch};
}
})();
