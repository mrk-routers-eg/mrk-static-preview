var BASE="/mrk-static-preview/store-preview/v3/";
/* ================= MRK store v2 — منطق مشترك ================= */
var ORDER_API="";              /* معاينة: مفيش أوردرات حقيقية بتتبعت */
var WA_NUMBER="201141755917";   /* رقم الواتساب */
var CATALOG_URL="https://wa.me/c/201141755917"; /* كاتلوج المنتجات على واتساب */
var EP_TRACK="https://egyptpost.gov.eg/ar-eg/home/eservices/track-and-trace/"; /* تتبع شحنات البريد المصري */
var $=function(id){return document.getElementById(id)};
var qs=function(s,r){return (r||document).querySelector(s)};
var qsa=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
function fmt(n){return String(Math.round(n||0))}
function esc(s){return (s||"").replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;")}
function dig(s){return (s||"").replace(/[٠-٩]/g,function(d){return "٠١٢٣٤٥٦٧٨٩".indexOf(d)}).replace(/[^0-9]/g,"")}
function normPhone(v){
  var d=dig(v);
  if(/^0020[0-9]{10}$/.test(d))d=d.slice(4);
  else if(/^20[0-9]{10}$/.test(d))d=d.slice(2);
  if(/^1[0125][0-9]{8}$/.test(d))d="0"+d;
  return d;
}
var OKPHONE=/^01[0125][0-9]{8}$/;
function prod(id){for(var i=0;i<PRODUCTS.length;i++)if(PRODUCTS[i].id===id)return PRODUCTS[i];return null}
function isSoldOut(p){return !!(p&&(p.soldout||p.stock===0))}
function cartGet(){try{return JSON.parse(localStorage.getItem("mrk_cart_v2")||"{}")}catch(e){return {}}}
function cartSet(c){try{localStorage.setItem("mrk_cart_v2",JSON.stringify(c))}catch(e){}}
var cart=cartGet();
(function(){for(var k in cart){if(!prod(k)||isSoldOut(prod(k)))delete cart[k]}cartSet(cart)})();
function count(){var n=0;for(var k in cart)n+=cart[k];return n}
function subtotal(){var s=0;for(var k in cart){var p=prod(k);if(p&&!p.soon&&!p.noprice&&!isSoldOut(p))s+=p.price*cart[k]}return s}
function addTo(id){var p=prod(id);if(!p||isSoldOut(p))return;cart[id]=(cart[id]||0)+1;cartSet(cart);syncCount();toast("اتضاف للسلة ✓")}
function setQty(id,q){if(q<=0)delete cart[id];else cart[id]=q;cartSet(cart);syncCount()}
function syncCount(){
  var n=count();qsa("[data-count]").forEach(function(e){e.textContent=n>0?n:"";e.setAttribute("data-n",n)});
  qsa("[data-bartotal]").forEach(function(e){e.textContent=fmt(subtotal())+" جنيه"});
  var b=qs("#bar2");if(b)b.classList.toggle("show",n>0);
}
function fillStrip(){
  var m=SHIP_PRICES.metro,o=SHIP_PRICES.other,el=$("shipStripLine");
  if(el)el.textContent="الشحن حسب المحافظة: القاهرة والجيزة مكتب البريد "+fmt(m.office)+" جنيه ولحد الباب "+fmt(m.door)+" جنيه، وباقي المحافظات مكتب البريد "+fmt(o.office)+" جنيه ولحد الباب "+fmt(o.door)+" جنيه — وبيتدفع مقدم";
  var w=$("warShort");if(w)w.textContent=WARRANTY_TEXT;
}
function toast(t){var el=qs("#toast");if(!el){el=document.createElement("div");el.id="toast";el.className="toast";document.body.appendChild(el)}
  el.textContent=t;el.classList.add("show");clearTimeout(el._h);el._h=setTimeout(function(){el.classList.remove("show")},1500)}

/* ---------- الثيم ---------- */
var THEMES=["dark","black","light"];
var THEME_BG={dark:"#04141f",black:"#000000",light:"#f2f6f9"};
var ICONS={dark:'<svg viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
black:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="currentColor" stroke="none"/></svg>',
light:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8"/></svg>'};
function applyTheme(t){
  document.documentElement.setAttribute("data-theme",t);
  var m=document.getElementById("metaTheme");if(m)m.setAttribute("content",THEME_BG[t]);
  qsa("[data-theme-btn]").forEach(function(b){b.innerHTML=ICONS[t]});
  try{localStorage.setItem("mrk_theme",t)}catch(e){}
}
function initTheme(){
  var t="dark";try{t=localStorage.getItem("mrk_theme")||"dark"}catch(e){}
  if(THEMES.indexOf(t)<0)t="dark";
  applyTheme(t);
  qsa("[data-theme-btn]").forEach(function(b){b.addEventListener("click",function(){applyTheme(THEMES[(THEMES.indexOf(t)+1)%THEMES.length]);t=THEMES[(THEMES.indexOf(t)+1)%THEMES.length]})});
}

/* ---------- شحن ---------- */
function shipGov(){if(typeof CK!=="undefined"&&CK&&CK.gov)return CK.gov;return (window.MRK_GOV||"")}
function govPrice(id){var r=govRates(shipGov());if(!r)return 0;return (typeof r[id]==="number")?r[id]:0}
function freeShip(){return subtotal()>=FREE_SHIP_MIN}
function shipFee(id){return freeShip()?0:govPrice(id||"office")}
function walletText(){var a=[];for(var i=0;i<WALLETS.length;i++)a.push(WALLETS[i].name+" "+WALLETS[i].num);return a.join(" أو ")}
function walletRowsHTML(){
  var h="";
  for(var i=0;i<WALLETS.length;i++)h+='<div class="wal"><span class="wn">'+WALLETS[i].name+'</span><b>'+WALLETS[i].num+'</b><button type="button" class="cpwal" data-wal="'+WALLETS[i].num+'">نسخ</button></div>';
  return h;
}
function copyText(txt,btn){
  var lbl=btn.getAttribute("data-lbl")||btn.textContent;btn.setAttribute("data-lbl",lbl);
  function ok(){btn.textContent="اتنسخ ✓";setTimeout(function(){btn.textContent=lbl},1500)}
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(ok,function(){})}
  else{var t=document.createElement("input");t.value=txt;document.body.appendChild(t);t.select();try{document.execCommand("copy");ok()}catch(e){}document.body.removeChild(t)}
}
document.addEventListener("click",function(e){
  var b=e.target.closest?e.target.closest(".cpwal"):null;
  if(b)copyText(b.getAttribute("data-wal"),b);
  var a=e.target.closest?e.target.closest("[data-add]"):null;
  if(a){e.preventDefault();addTo(a.getAttribute("data-add"))}
});

/* ---------- هيدر/فوتر ---------- */

/* ---------- مقارنة الموديلات ---------- */
function cmpGet(){try{var v=JSON.parse(localStorage.getItem("mrk_cmp_v1")||"[]");return Array.isArray(v)?v.filter(function(id){return !!prod(id)}):[]}catch(e){return []}}
function cmpSet(v){try{localStorage.setItem("mrk_cmp_v1",JSON.stringify(v))}catch(e){}}
function cmpToggle(id){
  var v=cmpGet(),i=v.indexOf(id);
  if(i>-1)v.splice(i,1);
  else{if(v.length>=3)v.shift();v.push(id)}
  cmpSet(v);renderCmpBar();syncCmpBtns();
  return v;
}
function syncCmpBtns(){
  var v=cmpGet();
  qsa("[data-cmp]").forEach(function(b){
    var on=v.indexOf(b.getAttribute("data-cmp"))>-1;
    b.textContent=on?"في المقارنة ✓":"أضف للمقارنة";
    b.classList.toggle("on",on);
  });
}
function renderCmpBar(){
  var v=cmpGet(),bar=$("cmpBar");
  if(!bar){bar=document.createElement("div");bar.id="cmpBar";bar.style.display="none";document.body.appendChild(bar)}
  var cb=document.querySelector(".bar");
  var off=(cb&&cb.offsetHeight)?cb.offsetHeight:0;
  bar.style.bottom=off+"px";
  document.body.style.paddingBottom=(80+off)+"px";
  if(!v.length){bar.style.display="none";bar.innerHTML="";return}
  bar.style.display="";
  bar.innerHTML='<div class="cmpIn"><b>المقارنة ('+v.length+')</b>'
   +v.map(function(id){var p=prod(id);return '<span class="chip">'+esc(p.name)+' <button type="button" data-cmp-rm="'+id+'" aria-label="شيل من المقارنة">×</button></span>'}).join("")
   +(document.body.getAttribute("data-page")==="compare"?"":'<a class="go2" style="width:auto;flex:0 0 auto;background:var(--cyan);color:var(--cyan-ink);border-radius:10px;font-weight:900;text-decoration:none;padding:8px 16px;margin-inline-start:auto" href="'+BASE+'compare.html">قارن دلوقتي</a>')
   +'<button type="button" class="lnk" data-cmp-clear>مسح</button></div>';
}
function initCompare(){
  var box=$("cmpWrap");if(!box)return;
  var v=cmpGet();
  if(!v.length){box.innerHTML='<p class="empty2">لسه مفيش موديلات في المقارنة. افتح أي موديل واضغط «أضف للمقارنة»، وتقدر تقارن لحد ٣ موديلات.</p>';return}
  var ps=v.map(prod).filter(Boolean);
  var keys=[];
  ps.forEach(function(p){(p.specs||[]).forEach(function(f){var i=f.indexOf(":");if(i>0){var k=f.slice(0,i).trim();if(keys.indexOf(k)<0)keys.push(k)}})});
  function val(p,k){var out="—";(p.specs||[]).forEach(function(f){var i=f.indexOf(":");if(i>0&&f.slice(0,i).trim()===k)out=f.slice(i+1).trim()});return out}
  var h='<div class="cmpScroll"><table class="cmpTable"><thead><tr><th></th>'
   +ps.map(function(p){return '<th><img src="'+p.img+'" alt="'+esc(p.name)+'"><div class="cn"><a href="'+BASE+'product.html?id='+encodeURIComponent(p.id)+'">'+esc(p.name)+'</a></div><button type="button" class="rm" data-cmp-rm="'+p.id+'">شيل</button></th>'}).join("")
   +'</tr></thead><tbody>'
   +'<tr><th>السعر</th>'+ps.map(function(p){return '<td class="price">'+fmt(p.price)+' جنيه</td>'}).join("")+'</tr>'
   +'<tr><th>المخزون</th>'+ps.map(function(p){return '<td>'+stockLine(p)+'</td>'}).join("")+'</tr>'
   +'<tr><th>النوع</th>'+ps.map(function(p){return '<td>'+esc(p.cat||"—")+'</td>'}).join("")+'</tr>'
   +keys.map(function(k){return '<tr><th>'+esc(k)+'</th>'+ps.map(function(p){return '<td>'+esc(val(p,k))+'</td>'}).join("")+'</tr>'}).join("")
   +'<tr><th>الشراء</th>'+ps.map(function(p){return '<td>'+(isSoldOut(p)?'<a class="btn line" href="'+interestLink(p)+'" target="_blank" rel="noopener">سجّل اهتمامك</a>':'<button class="btn add" type="button" data-add="'+p.id+'">أضف للسلة</button>')+'</td>'}).join("")+'</tr>'
   +'</tbody></table></div>';
  box.innerHTML=h;
}

function initChrome(active){
  initTheme();
  document.addEventListener("click",function(e){
    var cb=e.target.closest?e.target.closest("[data-cmp]"):null;
    if(cb){e.preventDefault();cmpToggle(cb.getAttribute("data-cmp"));return}
    var rm=e.target.closest?e.target.closest("[data-cmp-rm]"):null;
    if(rm){e.preventDefault();var v=cmpGet(),i=v.indexOf(rm.getAttribute("data-cmp-rm"));if(i>-1){v.splice(i,1);cmpSet(v)}renderCmpBar();syncCmpBtns();if(document.body.getAttribute("data-page")==="compare")initCompare();return}
    if(e.target.closest&&e.target.closest("[data-cmp-clear]")){cmpSet([]);renderCmpBar();syncCmpBtns();if(document.body.getAttribute("data-page")==="compare")initCompare();return}
    var b=e.target.closest?e.target.closest("[data-buy]"):null;if(!b)return;
    e.preventDefault();var id=b.getAttribute("data-buy"),p=prod(id);if(!p)return;
    cart[id]=(cart[id]||0)+1;cartSet(cart);syncCount();
    location.href=BASE+"checkout.html";
  });
  qsa("[data-nav]").forEach(function(a){if(a.getAttribute("data-nav")===active)a.classList.add("on")});
  syncCount();fillStrip();renderCmpBar();syncCmpBtns();
  qsa("[data-cart-link]").forEach(function(a){a.setAttribute("href",BASE+"checkout.html")});
  qsa("[data-year]").forEach(function(e){e.textContent=new Date().getFullYear()});
}

/* ================= الصفحة الرئيسية: فلاتر وترتيب وشبكة ================= */
var HOME={cat:"الكل",q:"",price:"",avail:false,sort:"feat"};
function nrm(t){return (t||"").toLowerCase().replace(/[\u0660-\u0669]/g,function(d){return "\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669".indexOf(d)}).replace(/[^a-z0-9\u0621-\u064a]/g,"")}
function pmatch(p,q){if(!q)return true;var a=nrm(p.name),b=nrm(p.title||""),i=nrm(p.id);return a.indexOf(q)>-1||b.indexOf(q)>-1||i.indexOf(q)>-1||(a.length>5&&q.indexOf(a)>-1)||(b.length>5&&q.indexOf(b)>-1)}
function inPrice(p){
  if(!HOME.price)return true;
  var v=p.price||0;
  if(HOME.price==="p1")return v<500;
  if(HOME.price==="p2")return v>=500&&v<900;
  if(HOME.price==="p3")return v>=900&&v<1300;
  if(HOME.price==="p4")return v>=1300;
  return true;
}
function visibleProducts(){
  var q=nrm(HOME.q),out=[];
  PRODUCTS.forEach(function(p){
    if(p.hide||p.soon||p.noprice)return;
    if(HOME.cat!=="الكل"&&p.cat!==HOME.cat)return;
    if(!inPrice(p))return;
    if(HOME.avail&&isSoldOut(p))return;
    if(q&&!pmatch(p,q))return;
    out.push(p);
  });
  if(HOME.sort==="asc")out.sort(function(a,b){return (a.price||0)-(b.price||0)});
  else if(HOME.sort==="desc")out.sort(function(a,b){return (b.price||0)-(a.price||0)});
  else if(HOME.sort==="name")out.sort(function(a,b){return (a.name||"").localeCompare(b.name||"","ar")});
  else out.sort(function(a,b){return (isSoldOut(a)?1:0)-(isSoldOut(b)?1:0)});
  return out;
}
function stockLine(p){
  if(isSoldOut(p))return '<span style="color:#ff7b7b">نفذت</span>';
  if(typeof p.stock==="number")return 'المتاح: '+p.stock+' قطعة';
  return 'متاح';
}
function cardHTML(p){
  var out=isSoldOut(p);
  var img=p.img?'<img src="'+p.img+'" alt="'+esc(p.name)+'" loading="lazy">':'<div class="soonph"><span class="lbl">الصورة قريبا</span></div>';
  return '<article class="pcard">'
  +'<a class="ph" href="'+BASE+'product.html?id='+encodeURIComponent(p.id)+'" style="display:block;text-decoration:none">'+img+(p.stock===1&&!out?'<span class="sbadge last">آخر قطعة</span>':'')+(p.stock===2&&!out?'<span class="sbadge few">آخر قطعتين</span>':'')+'</a>'
  +'<div class="bd"><h3><a href="'+BASE+'product.html?id='+encodeURIComponent(p.id)+'" style="color:inherit;text-decoration:none">'+esc(p.title||p.name)+'</a></h3>'
  +'<p class="pr">'+(p.alt?'<small>من </small>':'')+fmt(p.price)+' <small>جنيه</small></p>'
  +'<span class="st">'+stockLine(p)+'</span>'
  +'<div class="go"><a class="v" href="'+BASE+'product.html?id='+encodeURIComponent(p.id)+'">التفاصيل</a>'
  +(out?'<a class="b" href="'+interestLink(p)+'" target="_blank" rel="noopener" style="background:var(--field);border:1px solid var(--line);color:var(--txt)">سجّل اهتمامك</a>':'<button class="b" type="button" data-add="'+p.id+'">أضف</button>')
  +'</div></div></article>';
}
function interestLink(p){return "https://wa.me/"+WA_NUMBER+"?text="+encodeURIComponent("أهلاً MRK، عايز أسجّل اهتمامي بموديل "+p.name+" لما يتوفر. ممكن تبعتولي أول ما يجي؟")}
function renderFeatured(){
  var box=$("featured");if(!box)return;
  var ids=(typeof FEATURED!=="undefined"&&FEATURED)?FEATURED:[];
  var items=ids.map(prod).filter(function(p){return p&&!p.hide&&!p.soon});
  if(!items.length){box.innerHTML="";box.style.display="none";return}
  box.style.display="";
  box.innerHTML='<h2 class="fTitle">'+esc(typeof FEATURED_TITLE!=="undefined"?FEATURED_TITLE:"مختار من MRK")+'</h2>'
   +'<div class="fStrip">'+items.map(cardHTML).join("")+'</div>';
}
function renderHome(){
  renderFeatured();
  var list=visibleProducts(),g=$("grid");
  if(!g)return;
  g.innerHTML=list.length?list.map(cardHTML).join(""):'<p class="empty2" style="grid-column:1/-1">مفيش موديل بالفلتر ده. جرّب تشيل الفلتر أو كلمنا على واتساب.</p>';
  var c=$("resCount");if(c)c.textContent=list.length+" موديل";
  qsa("[data-cat]").forEach(function(b){b.classList.toggle("on",b.getAttribute("data-cat")===HOME.cat)});
  var s=$("sortSel");if(s)s.value=HOME.sort;
  var a=$("availSw");if(a){a.checked=HOME.avail;a.classList.toggle("on",HOME.avail)}
  var p=$("priceSel");if(p)p.value=HOME.price;
}
/* ---------- خانة «معاينة المنتج»: كاتلوج الواتساب ---------- */
function renderCatalogBox(){
  var box=$("cbPreview");if(!box)return;
  var list=PRODUCTS.filter(function(p){return !p.hide&&!p.soon&&!isSoldOut(p)&&p.img});
  if(list.length<4)list=list.concat(PRODUCTS.filter(function(p){return !p.hide&&!p.soon&&p.img&&list.indexOf(p)<0}));
  box.innerHTML=list.slice(0,4).map(function(p){
    return '<a class="cpitem" href="'+CATALOG_URL+'" target="_blank" rel="noopener"><img src="'+p.img+'" alt="'+esc(p.name)+'" loading="lazy"><b>'+esc(p.title||p.name)+'</b><span>'+fmt(p.price)+' جنيه</span></a>';
  }).join("");
}
function initHome(){
  renderCatalogBox();
  var cats=$("cats");
  if(cats){
    cats.innerHTML=["الكل"].concat(CATS.filter(function(c){return c!=="الكل"})).map(function(c){
      var n=PRODUCTS.filter(function(p){return !p.hide&&!p.soon&&(c==="الكل"||p.cat===c)}).length;
      if(!n&&c!==HOME.cat)return "";
      return '<button class="tab'+(c===HOME.cat?" on":"")+'" type="button" data-cat="'+c+'">'+c+' ('+n+')</button>';
    }).join("");
    cats.addEventListener("click",function(e){var b=e.target.closest("[data-cat]");if(!b)return;HOME.cat=b.getAttribute("data-cat");renderHome()});
  }
  var q=$("q");
  if(q){q.addEventListener("input",function(){HOME.q=q.value;renderHome()});
    var qx=$("qx");if(qx)qx.addEventListener("click",function(){q.value="";HOME.q="";renderHome();q.focus()})}
  var ss=$("sortSel");if(ss)ss.addEventListener("change",function(){HOME.sort=ss.value;renderHome()});
  var ps=$("priceSel");if(ps)ps.addEventListener("change",function(){HOME.price=ps.value;renderHome()});
  var av=$("availSw");if(av)av.addEventListener("change",function(){HOME.avail=av.checked;renderHome()});
  renderHome();
}

/* ================= صفحة المنتج ================= */
/* ---------- تقييمات العملاء (بتظهر بس لما يكون فيه محتوى حقيقي) ---------- */
function reviewsHTML(pid){
  var rv=(typeof REVIEWS!=="undefined"&&REVIEWS&&REVIEWS[pid])||[];
  if(!rv.length)return "";
  var rows=rv.map(function(r){
    var st=parseInt(r.stars,10);if(!(st>=0&&st<=5))st=0;
    var s="";for(var i=0;i<5;i++)s+=(i<st?"\u2605":"\u2606");
    return '<div class="rev"><div class="revh"><b>'+esc(r.name||"\u0639\u0645\u064a\u0644")+'</b><span class="stars" aria-label="'+st+' \u0645\u0646 5">'+s+'</span></div>'
      +(r.text?'<p>'+esc(r.text)+'</p>':'')+'</div>';
  }).join("");
  return '<h2 style="font-size:17px;margin:18px 0 6px">\u062a\u0642\u064a\u064a\u0645\u0627\u062a \u0627\u0644\u0639\u0645\u0644\u0627\u0621</h2><div class="revs">'+rows+'</div>';
}

function initProduct(){
  var id=(location.search.match(/[?&]id=([^&]+)/)||[])[1];
  id=id?decodeURIComponent(id):"";
  var p=prod(id),box=$("pdp");
  if(!box)return;
  if(!p){box.innerHTML='<p class="empty2">المنتج مش موجود. <a href="'+BASE+'index.html" style="color:var(--cyan)">ارجع للمنتجات</a></p>';return}
  var imgs=(p.imgs&&p.imgs.length?p.imgs:[p.img]).filter(Boolean);
  var out=isSoldOut(p);
  document.title=(p.title||p.name)+" — MRK";
  box.innerHTML='<div class="gal"><div class="main"><img id="galMain" src="'+(imgs[0]||"")+'" alt="'+esc(p.name)+'"></div>'
   +(imgs.length>1?'<div class="ths">'+imgs.map(function(u,i){return '<button type="button" data-src="'+u+'" class="'+(i?"":"on")+'"><img src="'+u+'" alt="صورة إضافية لـ '+esc(p.name)+'"></button>'}).join("")+'</div>':'')
   +'</div>'
   +'<div class="pinfo"><h1>'+esc(p.title||p.name)+'</h1>'
   +'<div class="badges">'+(p.badges||["Wi-Fi","SIM"]).map(function(b){return '<span class="badge">'+b+'</span>'}).join("")+'</div>'
   +'<div class="pp">'+(p.alt?'<small>من </small>':'')+fmt(p.price)+' <small>جنيه</small></div>'
   +'<p class="stock">'+stockLine(p)+' — استيراد بحالة ممتازة</p>'
   +(out?'<div class="buyrow"><a class="btn interest" href="'+interestLink(p)+'" target="_blank" rel="noopener">سجّل اهتمامك</a></div>'
      :'<div class="buyrow"><button class="btn add" type="button" data-add="'+p.id+'">أضف للسلة</button><button class="btn buynow" type="button" data-buy="'+p.id+'">اشتري دلوقتي</button><button class="btn ghost cmpbtn" type="button" data-cmp="'+p.id+'">'+'أضف للمقارنة'+'</button>'+(p.alt?'<button class="btn add alt" type="button" data-add="'+p.alt.id+'">أضف '+p.alt.label+' ('+fmt(p.alt.price)+')</button>':'')+'</div>')
   +'<div class="notice">الشحن بيتحسب حسب محافظتك في الدفع، والضمان: '+WARRANTY_TEXT+'.</div>'
   +'<h2 style="font-size:17px;margin:18px 0 6px">المواصفات</h2>'
   +(p.specs?'<table class="spectable"><tbody>'+p.specs.map(function(f){
       var i=f.indexOf(":");var k=i>0?f.slice(0,i):"",v=i>0?f.slice(i+1).trim():f;
       return k?'<tr><th>'+esc(k)+'</th><td>'+esc(v)+'</td></tr>':'<tr><td colspan="2">'+esc(v)+'</td></tr>';
     }).join("")+'</tbody></table>':'<p style="color:var(--dim)">المواصفات التفصيلية قريبا.</p>')
   +(p.fit?'<h2 style="font-size:17px;margin:18px 0 6px">مناسب لمين؟</h2><p style="font-size:14.5px;line-height:1.8;color:var(--feat)">'+esc(p.fit)+'</p>':'')
   +(p.feats&&p.feats.length?'<h2 style="font-size:17px;margin:18px 0 6px">مميزات</h2><ul class="feats">'+p.feats.map(function(f){return "<li>"+esc(f)+"</li>"}).join("")+'</ul>':'')
   +reviewsHTML(p.id)
   +'<p style="margin:16px 0 0"><a href="'+BASE+'index.html" style="color:var(--cyan);font-weight:800;text-decoration:none">← رجوع لكل المنتجات</a></p>'
   +'</div>';
  var ths=qsa("#pdp .ths button");
  ths.forEach(function(b){b.addEventListener("click",function(){
    $("galMain").src=b.getAttribute("data-src");
    ths.forEach(function(x){x.classList.remove("on")});b.classList.add("on");
  })});
  var cr=$("crumbName");if(cr)cr.textContent=p.title||p.name;
}

/* ================= الدفع على ٤ خطوات ================= */
var CK={step:1,name:"",phone:"",gov:"",addr:"",shipId:"office",sender:"",paid:false,shot:null};
(function(){try{var s=JSON.parse(localStorage.getItem("mrk_ck")||"{}");for(var k in s){if(k!=="shot")CK[k]=s[k]}}catch(e){}})();
function ckSave(){var o={};for(var k in CK){if(k!=="shot")o[k]=CK[k]}try{localStorage.setItem("mrk_ck",JSON.stringify(o))}catch(e){}}
function addrFull(){var a=(CK.addr||"").trim();return CK.gov?(CK.gov+"، "+a):a}
function shipLabel(id){for(var i=0;i<SHIPPING.length;i++)if(SHIPPING[i].id===id)return SHIPPING[i].label;return ""}
function ckTotal(){return subtotal()+shipFee(CK.shipId)}
function stepBarHTML(){
  var names=["السلة","بياناتك","الشحن والدفع","المراجعة"];
  var h='<div class="stepbar">';
  for(var i=1;i<=4;i++)h+='<div class="stp2 '+(i<CK.step?"done":(i===CK.step?"cur":""))+'"><i>'+(i<CK.step?"✓":i)+'</i><span>'+names[i-1]+'</span></div>';
  return h+'</div>';
}
function summaryHTML(){
  var st=subtotal(),fee=shipFee(CK.shipId),h='<div class="summary"><h3>ملخص الطلب</h3>';
  var any=false;
  for(var k in cart){var p=prod(k);if(!p||isSoldOut(p))continue;any=true;
    h+='<div class="it"><span>'+esc(p.name)+' ×'+cart[k]+'</span><span>'+fmt(p.price*cart[k])+' جنيه</span></div>';}
  if(!any)h+='<div class="it"><span>السلة فاضية</span><span>0 جنيه</span></div>';
  h+='<div class="it"><span>الشحن'+(CK.gov?' ('+esc(CK.gov)+')':'')+'</span><span>'+(freeShip()?'مجاني':(CK.gov?fmt(fee)+' جنيه':'—'))+'</span></div>';
  if(freeShip())h+='<div class="it"><span>جدية استلام (غير مستردة)</span><span>'+fmt(DEPOSIT)+' جنيه</span></div>'
    +'<div class="it"><span>المتبقي عند الاستلام</span><span>'+fmt(Math.max(0,st-DEPOSIT))+' جنيه</span></div>';
  h+='<div class="tot2"><span>الإجمالي</span><b>'+fmt(ckTotal())+' جنيه</b></div>';
  h+='<p style="font-size:11.5px;color:var(--dim);margin:10px 0 0;line-height:1.7">'+WARRANTY_TEXT+'، '+WARRANTY_NOTE+'.</p></div>';
  return h;
}
function step1HTML(){
  var h='<div class="panel"><h2>١. راجع سلتك</h2>';
  var any=false;
  for(var k in cart){var p=prod(k);if(!p||isSoldOut(p))continue;any=true;
    h+='<div class="ci"><img src="'+p.img+'" alt="'+esc(p.name)+'"><div class="nm"><b>'+esc(p.name)+'</b><span>'+fmt(p.price*cart[k])+' جنيه</span><br><button class="rm" type="button" data-rm="'+k+'">حذف</button></div>'
      +'<div class="qty"><button type="button" data-dec="'+k+'">−</button><b>'+cart[k]+'</b><button type="button" data-inc="'+k+'">+</button></div></div>';}
  if(!any)h+='<p class="empty2">السلة فاضية — <a href="'+BASE+'index.html" style="color:var(--cyan)">اختار جهاز من المنتجات</a></p>';
  h+='</div>';
  h+='<div class="cknav"><a class="btn line" href="'+BASE+'index.html">أضف أجهزة تانية</a>'+(any?'<button class="btn add" type="button" data-next="2">التالي: بياناتك</button>':'')+'</div>';
  return h;
}
function govOptionsHTML(){
  var h='<option value="">اختار محافظتك</option>';
  for(var i=0;i<GOVS.length;i++)h+='<option value="'+GOVS[i]+'"'+(GOVS[i]===CK.gov?" selected":"")+'>'+GOVS[i]+'</option>';
  return h;
}
function step2HTML(){
  var h='<div class="panel"><h2>٢. بيانات التوصيل</h2>';
  h+='<div class="field2"><label for="fName">الاسم</label><input id="fName" type="text" autocomplete="name" placeholder="الاسم بالكامل" value="'+esc(CK.name)+'"></div>';
  h+='<div class="field2"><label for="fPhone">رقم الموبايل</label><input id="fPhone" type="tel" inputmode="numeric" autocomplete="tel" maxlength="16" dir="ltr" style="text-align:right" placeholder="01xxxxxxxxx" value="'+esc(CK.phone)+'"><div class="hint">١١ رقم يبدأ ب 010 أو 011 أو 012 أو 015</div></div>';
  h+='<div class="field2"><label for="fGov">المحافظة</label><select id="fGov">'+govOptionsHTML()+'</select><div class="hint">'+(CK.gov?('مصاريف الشحن لمحافظة '+esc(CK.gov)+': مكتب البريد '+fmt(govPrice("office"))+' جنيه — لحد الباب '+fmt(govPrice("door"))+' جنيه'):'على أساسها بنحدد مصاريف الشحن')+'</div></div>';
  h+='<div class="field2"><label for="fAddr">العنوان بالتفصيل</label><input id="fAddr" type="text" autocomplete="street-address" placeholder="الشارع، رقم العمارة، علامة مميزة" value="'+esc(CK.addr)+'"></div>';
  h+='</div><div class="cknav"><button class="btn line" type="button" data-prev="1">رجوع</button><button class="btn add" type="button" data-next="3">التالي: الشحن والدفع</button></div>';
  return h;
}
function step3HTML(){
  var h='<div class="panel"><h2>٣. الشحن والدفع</h2>';
  if(!CK.gov){h+='<p class="notice">اختار محافظتك في الخطوة اللي فاتت عشان نحدد مصاريف الشحن.</p></div>'
    +'<div class="cknav"><button class="btn line" type="button" data-prev="2">رجوع</button></div>';return h}
  h+=freeShip()
    ?'<div class="fship win">الشحن <b>مجاني</b> لأن إجمالي منتجاتك '+fmt(subtotal())+' جنيه، وجدية استلام <b>'+fmt(DEPOSIT)+' جنيه غير مستردة</b> بتتخصم من الإجمالي.</div>'
    :'<div class="fship">فاضل <b>'+fmt(Math.max(0,FREE_SHIP_MIN-subtotal()))+' جنيه</b> وتاخد شحن مجاني (لما الإجمالي يوصل '+fmt(FREE_SHIP_MIN)+' جنيه).</div>';
  SHIPPING.forEach(function(s){
    h+='<label class="radio2 '+(s.id===CK.shipId?"sel":"")+'"><span class="r"><input type="radio" name="ship" value="'+s.id+'"'+(s.id===CK.shipId?" checked":"")+'> '+s.label+'</span><b>'+(freeShip()?'مجاني':fmt(govPrice(s.id))+' جنيه')+'</b></label>';
  });
  var amount=freeShip()?DEPOSIT:shipFee(CK.shipId);
  h+='<div class="pay" style="margin-top:12px"><h4>'+(freeShip()?'جدية استلام '+fmt(DEPOSIT)+' جنيه — غير مستردة':'مصاريف الشحن '+fmt(amount)+' جنيه — مقدم')+'</h4>'
    +'<p>حوّل <b>'+fmt(amount)+' جنيه</b> على محفظة فودافون كاش، وبعدها ارفع سكرين التحويل هنا واكتب الرقم اللي حوّلت منه:</p>'
    +'<div class="wals">'+walletRowsHTML()+'</div>'
    +'<div class="field2" style="margin:10px 0 0"><label for="fSender">الرقم اللي حوّلت منه</label><input id="fSender" type="tel" inputmode="numeric" maxlength="16" dir="ltr" style="text-align:right" placeholder="01xxxxxxxxx" value="'+esc(CK.sender)+'"></div>'
    +(ORDER_API?'<label class="shot">ارفع سكرين التحويل<input id="fShot" type="file" accept="image/*"></label><div id="shotName" class="shotname">'+(CK.shot?"✓ سكرين مرفوع":"")+'</div>':'<div class="hint" style="font-size:12px;color:var(--dim);margin:8px 0">في المعاينة مفيش رفع سكرين — هيتبعت على واتساب.</div>')
    +'<label class="chk" style="margin-top:10px"><input type="checkbox" id="fPaid"'+(CK.paid?" checked":"")+'> '+(freeShip()?'حوّلت جدية الاستلام':'حوّلت مصاريف الشحن')+'</label></div>';
  h+='</div><div class="cknav"><button class="btn line" type="button" data-prev="2">رجوع</button><button class="btn add" type="button" data-next="4">التالي: مراجعة الطلب</button></div>';
  return h;
}
function step4HTML(){
  var h='<div class="panel"><h2>٤. راجع وأكّد</h2>';
  h+='<table class="spectable"><tbody>'
   +'<tr><th>الاسم</th><td>'+esc(CK.name)+'</td></tr>'
   +'<tr><th>الموبايل</th><td dir="ltr" style="text-align:right">'+esc(CK.phone)+'</td></tr>'
   +'<tr><th>المحافظة</th><td>'+esc(CK.gov)+'</td></tr>'
   +'<tr><th>العنوان</th><td>'+esc(CK.addr)+'</td></tr>'
   +'<tr><th>الشحن</th><td>'+esc(shipLabel(CK.shipId))+' — '+(freeShip()?'مجاني':fmt(shipFee(CK.shipId))+' جنيه')+'</td></tr>'
   +'<tr><th>المدفوع مقدم</th><td>'+fmt(freeShip()?DEPOSIT:shipFee(CK.shipId))+' جنيه على فودافون كاش</td></tr>'
   +'<tr><th>الإجمالي</th><td><b style="color:var(--cyan)">'+fmt(ckTotal())+' جنيه</b></td></tr>'
   +'</tbody></table>';
  h+='<p style="font-size:12.5px;color:var(--dim)">'+WARRANTY_TEXT+'، '+WARRANTY_NOTE+'.</p>';
  h+='</div><div class="cknav"><button class="btn line" type="button" data-prev="3">رجوع</button><button class="btn add" type="button" id="doConfirm">تأكيد الطلب</button></div>';
  return h;
}
function renderCK(){
  var box=$("ck");if(!box)return;
  var h=stepBarHTML()+'<div class="ckgrid"><div>'+[step1HTML,step2HTML,step3HTML,step4HTML][CK.step-1]()+'<p class="err" id="err"></p></div><aside class="ckside">'+summaryHTML()+'</aside></div>';
  box.innerHTML=h;
  qsa("[data-inc]").forEach(function(b){b.addEventListener("click",function(){var id=b.getAttribute("data-inc");setQty(id,cart[id]+1);renderCK()})});
  qsa("[data-dec]").forEach(function(b){b.addEventListener("click",function(){var id=b.getAttribute("data-dec");setQty(id,cart[id]-1);renderCK()})});
  qsa("[data-rm]").forEach(function(b){b.addEventListener("click",function(){setQty(b.getAttribute("data-rm"),0);renderCK()})});
  qsa("[data-next]").forEach(function(b){b.addEventListener("click",function(){goStep(+b.getAttribute("data-next"))})});
  qsa("[data-prev]").forEach(function(b){b.addEventListener("click",function(){CK.step=+b.getAttribute("data-prev");ckSave();renderCK();scrollTop()})});
  var g=$("fGov");if(g)g.addEventListener("change",function(){CK.gov=g.value;ckSave();renderCK()});
  var n=$("fName");if(n)n.addEventListener("input",function(){CK.name=n.value;ckSave();updateSum()});
  var ph=$("fPhone");if(ph)ph.addEventListener("input",function(){CK.phone=ph.value;ckSave()});
  var ad=$("fAddr");if(ad)ad.addEventListener("input",function(){CK.addr=ad.value;ckSave()});
  var sn=$("fSender");if(sn)sn.addEventListener("input",function(){CK.sender=sn.value;ckSave()});
  var pd=$("fPaid");if(pd)pd.addEventListener("change",function(){CK.paid=pd.checked;ckSave()});
  qsa('input[name="ship"]').forEach(function(r){r.addEventListener("change",function(){CK.shipId=r.value;ckSave();renderCK()})});
  var fs=$("fShot");if(fs)fs.addEventListener("change",function(){var f=fs.files&&fs.files[0];if(f){CK.shot=f;$("shotName").textContent="✓ "+f.name}});
  var dc=$("doConfirm");if(dc)dc.addEventListener("click",confirmOrder);
}
function updateSum(){var a=qs(".ckside");if(a)a.innerHTML=summaryHTML()}
function scrollTop(){try{window.scrollTo({top:0,behavior:"smooth"})}catch(e){window.scrollTo(0,0)}}
function showErr(t){var e=$("err");if(e){e.textContent=t;e.classList.add("show")}}
function clearBad(){qsa(".bad").forEach(function(e){e.classList.remove("bad")})}
function markBad(el){if(!el)return;el.classList.add("bad");try{el.focus()}catch(e){}}
function goStep(n){
  clearBad();
  if(n>1&&!count()){showErr("السلة فاضية");return}
  if(n>2){
    CK.name=($("fName")||{}).value!==undefined?$("fName").value:CK.name;
    CK.phone=($("fPhone")||{}).value!==undefined?$("fPhone").value:CK.phone;
    CK.gov=($("fGov")||{}).value!==undefined?$("fGov").value:CK.gov;
    CK.addr=($("fAddr")||{}).value!==undefined?$("fAddr").value:CK.addr;
    if(!CK.name.trim()){showErr("اكتب اسمك");markBad($("fName"));return}
    if(!OKPHONE.test(normPhone(CK.phone))){showErr("رقم موبايلك مش صح — ١١ رقم يبدأ ب 010 أو 011 أو 012 أو 015");markBad($("fPhone"));return}
    if(!CK.gov){showErr("اختار محافظتك عشان نحسب الشحن");markBad($("fGov"));return}
    if(!CK.addr.trim()){showErr("اكتب عنوانك بالتفصيل");markBad($("fAddr"));return}
  }
  if(n>3){
    CK.sender=($("fSender")||{}).value!==undefined?$("fSender").value:CK.sender;
    if(!OKPHONE.test(normPhone(CK.sender))){showErr("اكتب الرقم اللي حوّلت منه (١١ رقم)");markBad($("fSender"));return}
    if(ORDER_API&&!CK.shot){showErr("ارفع سكرين التحويل الأول");return}
    if(!CK.paid){showErr("أكد إنك حوّلت المصاريف الأول");return}
  }
  CK.step=n;ckSave();renderCK();scrollTop();
}

/* ---------- تنفيذ الطلب ---------- */
function waLink(lines){return "https://wa.me/"+WA_NUMBER+"?text="+encodeURIComponent(lines.join("\n"))}
function shotCompress(file,cb){
  if(!file){cb(null);return}
  var fr=new FileReader();
  fr.onerror=function(){cb(null)};
  fr.onload=function(){var im=new Image();im.onerror=function(){cb(null)};
    im.onload=function(){var w=im.width,hh=im.height,m=1280,r=Math.min(1,m/Math.max(w,hh));
      var c=document.createElement("canvas");c.width=Math.round(w*r);c.height=Math.round(hh*r);
      c.getContext("2d").drawImage(im,0,0,c.width,c.height);cb(c.toDataURL("image/jpeg",0.7))};
    im.src=fr.result};
  fr.readAsDataURL(file);
}
function orderLines(){
  var lines=["أهلاً، عايز أطلب من MRK:"],items=[];
  for(var k in cart){var p=prod(k);if(p&&!isSoldOut(p)){lines.push("• "+p.name+" ×"+cart[k]+" = "+fmt(p.price*cart[k])+" جنيه");items.push(p.name+" ×"+cart[k]+" = "+p.price*cart[k])}}
  if(freeShip()){
    lines.push("الشحن: "+shipLabel(CK.shipId)+" ("+CK.gov+") = مجاني");
    lines.push("جدية استلام: "+fmt(DEPOSIT)+" جنيه (مدفوعة مقدماً على محفظة "+walletText()+"، غير مستردة)");
    lines.push("المتبقي عند الاستلام: "+fmt(Math.max(0,subtotal()-DEPOSIT))+" جنيه");
  }else{
    lines.push("الشحن: "+shipLabel(CK.shipId)+" ("+CK.gov+") = "+fmt(shipFee(CK.shipId))+" جنيه (مدفوع مقدم على محفظة "+walletText()+")");
  }
  lines.push("الرقم اللي حولت منه: "+normPhone(CK.sender));
  lines.push("الإجمالي: "+fmt(ckTotal())+" جنيه");
  lines.push("الاسم: "+CK.name.trim());
  lines.push("الموبايل: "+normPhone(CK.phone));
  lines.push("العنوان: "+addrFull());
  return {lines:lines,items:items};
}
function confirmOrder(){
  clearBad();
  var o=orderLines(),btn=$("doConfirm");
  if(!ORDER_API){
    o.lines.push("هبعت سكرين التحويل هنا في الشات.");
    window.location.href=waLink(o.lines);
    return;
  }
  if(btn.disabled)return;
  btn.disabled=true;var old=btn.textContent;btn.textContent="جاري إرسال الطلب...";
  function fallback(){btn.disabled=false;btn.textContent=old;o.lines.push("هبعت سكرين التحويل هنا في الشات.");window.location.href=waLink(o.lines)}
  shotCompress(CK.shot,function(data){
    if(!data){fallback();return}
    var payload={name:CK.name.trim(),phone:normPhone(CK.phone),addr:addrFull(),sender:normPhone(CK.sender),items:o.items.join(" | "),
      subtotal:subtotal(),fee:shipFee(CK.shipId),deposit:freeShip()?DEPOSIT:0,
      depositNote:freeShip()?"غير مستردة (بتغطي مصاريف الشحن)":"",dueOnDelivery:freeShip()?Math.max(0,subtotal()-DEPOSIT):subtotal(),
      ship:shipLabel(CK.shipId)+(freeShip()?" (شحن مجاني + جدية استلام "+fmt(DEPOSIT)+" جنيه)":""),shot:data};
    var done=false,tm=setTimeout(function(){if(!done){done=true;fallback()}},40000);
    fetch(ORDER_API,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(payload)})
    .then(function(r){return r.json()})
    .then(function(j){if(done)return;done=true;clearTimeout(tm);
      if(j&&j.ok){cart={};cartSet(cart);syncCount();CK={step:1,name:"",phone:"",gov:"",addr:"",shipId:"office",sender:"",paid:false,shot:null};ckSave();showDone(j.id)}
      else fallback()})
    .catch(function(){if(done)return;done=true;clearTimeout(tm);fallback()});
  });
}
function showDone(id){
  var box=$("ck");if(!box)return;
  box.innerHTML='<div class="panel"><div class="okbox"><div class="okic">✓</div><h3>طلبك اتسجل</h3><p>رقم طلبك:</p>'
   +'<div class="ordno" id="ordNo">'+esc(id)+'</div><button type="button" class="btn ghost" id="ordCopy">نسخ رقم الطلب</button>'
   +'<p style="font-size:13px">تابع حالة طلبك من صفحة «تتبع طلبك».</p>'
   +'<p>هنتواصل معاك على واتساب بعد ما نتأكد من التحويل، ونبلغك أول ما الطلب يتشحن.</p>'
   +'<p>الشحن في خلال يومين لأربع أيام عمل، ماعدا الجمعة والسبت إجازة.</p><p>'+WARRANTY_TEXT+'، '+WARRANTY_NOTE+'.</p>'
   +'<a class="btn" href="'+BASE+'index.html" style="margin-top:16px">تمام، رجوع للمنتجات</a></div></div>';
  var oc=$("ordCopy");if(oc)oc.addEventListener("click",function(){copyText($("ordNo").textContent,oc)});
}

/* ---------- تتبع الطلب ---------- */
var STAGES=["اتسجل","اتحول","اتأكد الدفع","اتشحن","اتسلم"];
function stageOf(s){
  s=(s||"").trim();
  if(/مرتجع/.test(s))return -1;
  if(/تم الاستلام|تم التسليم|اتسلم/.test(s))return 5;
  if(/تم الشحن|جاري الشحن|تحت النقل|اتشحن/.test(s))return 4;
  if(/التغليف|التجهيز/.test(s))return 3;
  if(/تحت المراجعة|مراجعة/.test(s))return 2;
  return 0;
}
function stepperHTML(status){
  var n=stageOf(status);
  if(n===0)return "";
  if(n<0)return '<div class="stage-note bad">الطلب مرتجع — كلمنا على واتساب لو محتاج تفاصيل</div>';
  var h='<div class="stepper">';
  for(var i=0;i<STAGES.length;i++){var k=i+1,cls=k<n?"done":(k===n?"cur":"");h+='<div class="stp '+cls+'"><span class="dot">'+(k<n?"✓":k)+'</span><span class="lbl">'+STAGES[i]+'</span></div>'}
  return h+'</div>';
}
function initTrack(){
  var go=$("trGo");if(!go)return;
  function showEpStatic(v){var e=$("epStatic");if(e)e.style.display=v?"":"none"}
  go.addEventListener("click",function(){
    var idd=dig(($("trId")||{}).value||""),id=idd?"MRK-"+idd:"";
    var ph=normPhone(($("trPhone")||{}).value||"");
    var res=$("trRes");
    if(!/^MRK-[0-9]{1,6}$/.test(id)){res.innerHTML='<span class="err2">اكتب رقم الطلب صح (مثال: MRK-1001)</span>';return}
    if(!OKPHONE.test(ph)){res.innerHTML='<span class="err2">اكتب رقم الموبايل صح (١١ رقم)</span>';return}
    var TRACK_API=(typeof ORDER_API!=="undefined"&&ORDER_API)?ORDER_API:(typeof ORDER_STATUS_API!=="undefined"?ORDER_STATUS_API:"");
    res.innerHTML="بنبحث...";showEpStatic(false);
    fetch(TRACK_API+"?action=status&id="+encodeURIComponent(id)+"&phone="+encodeURIComponent(ph))
    .then(function(r){return r.json()})
    .then(function(j){
      if(j&&j.ok&&j.found){
        var h='رقم الطلب: <b style="direction:ltr;unicode-bidi:embed">'+esc(id)+'</b>'+stepperHTML(j.status)+'<br>حالة طلبك:<br><span class="st">'+esc(j.status)+'</span>';
        var bc=(typeof j.post==="string")?j.post.trim():"";
        if(j.post||stageOf(j.status)>=4)h+='<div class="epbox"><div class="ephead">شحنتك مع البريد المصري</div>'
          +(bc?'<p>كود التتبع: <b dir="ltr" style="unicode-bidi:embed">'+esc(bc)+'</b></p>':'<p>استخدم كود التتبع اللي وصلك مننا على موقع البريد.</p>')
          +'<a class="btn wa epbtn" href="'+EP_TRACK+'" target="_blank" rel="noopener">تتبع شحنتك على موقع البريد</a></div>';
        res.innerHTML=h;showEpStatic(h.indexOf('class="epbox"')<0);
      }else if(j&&j.error==="rate"){res.innerHTML='<span class="err2">محاولات كتير، جرب تاني بعد شوية.</span>';showEpStatic(true)}
      else{res.innerHTML='<span class="err2">مش لاقين طلب بالبيانات دي.<br>اتأكد من رقم الطلب ورقم الموبايل، أو كلمنا على واتساب.</span>';showEpStatic(true)}
    })
    .catch(function(){res.innerHTML='<span class="err2">حصلت مشكلة في الاتصال، جرب تاني.</span>';showEpStatic(true)});
  });
}

/* ---------- صفحات السياسات ---------- */
function fillPolicy(){
  var tb=$("shipTbl");
  if(tb){var m=SHIP_PRICES.metro,o=SHIP_PRICES.other;
    tb.innerHTML='<tr><td>القاهرة والجيزة</td><td><b>'+fmt(m.office)+'</b> جنيه</td><td><b>'+fmt(m.door)+'</b> جنيه</td></tr>'
      +'<tr><td>باقي المحافظات</td><td><b>'+fmt(o.office)+'</b> جنيه</td><td><b>'+fmt(o.door)+'</b> جنيه</td></tr>';}
  var d=$("depAmt");if(d)d.textContent=fmt(DEPOSIT);
  var w=$("warTxt");if(w)w.textContent=WARRANTY_TEXT;
  var wn=$("warNote");if(wn)wn.textContent=WARRANTY_NOTE;
}
function initPolicy(){
  fillPolicy();
  function show(sec){
    qsa("[data-sec]").forEach(function(d){d.classList.toggle("hide",d.getAttribute("data-sec")!==sec)});
    qsa("[data-tab]").forEach(function(a){a.classList.toggle("on",a.getAttribute("data-tab")===sec)});
    try{history.replaceState(null,"","#"+sec)}catch(e){}
    scrollTop();
  }
  var sec=(location.hash||"#shipping").slice(1);
  if(["shipping","warranty","faq"].indexOf(sec)<0)sec="shipping";
  show(sec);
  qsa("[data-nav]").forEach(function(a){a.classList.toggle("on",a.getAttribute("data-nav")==="policy-"+sec)});
  qsa("[data-tab]").forEach(function(a){a.addEventListener("click",function(e){e.preventDefault();show(a.getAttribute("data-tab"))})});
}

/* ---------- تشغيل ---------- */
function asset(u){return u}
document.addEventListener("DOMContentLoaded",function(){
  var page=document.body.getAttribute("data-page")||"";
  if(typeof PRODUCTS!=="undefined"&&PRODUCTS.forEach)PRODUCTS.forEach(function(p){p.img=asset(p.img);if(p.imgs&&p.imgs.length)p.imgs=p.imgs.map(asset)});
  initChrome(page);
  if(page==="home")initHome();
  if(page==="product")initProduct();
  if(page==="checkout"){
    var dm=location.search.match(/[?&]demo=([0-9])/);
    if(dm){
      if(!count()){cart={"netgear-810s":1};cartSet(cart);syncCount()}
      CK.name="أحمد محمد علي";CK.phone="01012345678";CK.gov="الفيوم";CK.addr="شارع الجمهورية، عمارة 12، الدور التاني";CK.sender="01098765432";CK.paid=true;
      CK.step=+dm[1]||1;ckSave();
    }
    if(CK.step>1&&!count())CK.step=1;renderCK();
  }
  if(page==="track")initTrack();
  if(page==="compare")initCompare();
  if(page==="policy")initPolicy();
});
