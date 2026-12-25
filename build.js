const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, 'Kedarnath wedding card');
const out = path.join(__dirname, 'site');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const wedding = JSON.parse(fs.readFileSync(path.join(root, 'reference/wedding.example.json'), 'utf8'));
wedding.couple.groom.name = 'Bhawani';
wedding.couple.bride.name = 'Urvashi';
wedding.pageTitle = 'Bhawani weds Urvashi | A Himalayan Winter Wedding';
wedding.hashtag = '#BhawaniWedsUrvashi';
wedding.music.src = 'audio/music-placeholder.mp3';

const layouts = {};
for (const [key, file] of Object.entries({ phone: 'layout-phone-390.json', tablet: 'layout-tablet-834.json', desktop: 'layout-desktop-1440.json' })) {
  layouts[key] = JSON.parse(fs.readFileSync(path.join(root, 'reference/layout', file), 'utf8'));
}

function positionScroll(layout, targetY) {
  function visit(node, parentY = 0) {
    const box = node.b || [0, 0, 0, 0];
    const y = parentY + box[1];
    if (node.n === 'Save the Date Scroll') {
      node.b[1] += targetY - y;
      return true;
    }
    return (node.k || []).some(child => visit(child, y));
  }
  visit(layout.root);
}

function shiftCompactSections(layout, delta) {
  const laterSections = new Set(['2 — Wedding Timeline', '3 — Meet the Couple', '4 — Location & Countdown', 'Grand Reception', 'Closing']);
  function visit(node) {
    if (node.n === '393') {
      for (const child of node.k || []) if (laterSections.has(child.n)) child.b[1] += delta;
      node.b[3] += delta;
      return true;
    }
    const containsTarget = (node.k || []).some(visit);
    if (containsTarget && node.b && node.b[3] > 0) node.b[3] += delta;
    return containsTarget;
  }
  visit(layout.root);
  layout.stage.h += delta;
}

function shiftDesktopSections(layout, delta) {
  const laterSections = new Set(['2 — Wedding Timeline', '3 — Meet the Couple', '4 — Location & Countdown', 'Grand Reception', 'Closing']);
  function visit(node) {
    if (node.n === 'Main') {
      for (const child of node.k || []) if (laterSections.has(child.n)) child.b[1] += delta;
      node.b[3] += delta;
      return true;
    }
    return (node.k || []).some(visit);
  }
  visit(layout.root);
  layout.stage.h += delta;
}

function hideDuplicateNames(layout) {
  function visit(node) {
    if (['Groom Name', 'Bride Name'].includes(node.n)) node.op = 0;
    for (const child of node.k || []) visit(child);
  }
  visit(layout.root);
}

for (const layout of Object.values(layouts)) hideDuplicateNames(layout);
positionScroll(layouts.phone, 900);
positionScroll(layouts.tablet, 900);
positionScroll(layouts.desktop, 900);

function esc(s) { return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function cssB(b) { return `left:${b[0]}px;top:${b[1]}px;width:${b[2]}px;height:${b[3]}px;`; }
function textStyle(ty) { return `font-family:${ty.ff},serif;font-size:${ty.fs}px;font-weight:${ty.fw};line-height:${ty.lh === 'normal' ? 'normal' : ty.lh + 'px'};letter-spacing:${ty.ls || 0}px;color:${ty.c};text-align:${ty.ta === 'start' ? 'left' : ty.ta};`; }

function replaceText(txt) {
  if (!txt) return txt;
  const replacements = {
    Aarav: wedding.couple.groom.name,
    Kavya: wedding.couple.bride.name,
    '#AaravWedsKavya': wedding.hashtag,
    'Aarav weds Kavya': wedding.pageTitle.replace(' | A Himalayan Winter Wedding', ''),
    'With the blessings': wedding.invitationLine,
  };
  let result = txt;
  for (const [from, to] of Object.entries(replacements)) result = result.split(from).join(to);
  return result;
}

function renderNode(n, compact) {
  if (!n) return '';
  const cls = ['layer'];
  const style = [cssB(n.b || [0,0,0,0])];
  if (n.z != null) style.push(`z-index:${n.z}`);
  if (n.ov) style.push(`overflow:${n.ov === 'clip' ? 'hidden' : n.ov}`);
  if (n.bg) style.push(`background:${n.bg}`);
  if (n.bs) style.push(`box-shadow:${n.bs}`);
  if (n.br) style.push(`border-radius:${n.br}px`);
  if (n.bd) style.push(`border:${n.bd}`);
  if (n.bt) { const [x,y,s,r] = n.bt; style.push(`transform-origin:center;transform:translate(${x}px,${y}px) rotate(${r||0}deg) scale(${s||1})`); }
  if (n.op != null) style.push(`opacity:${n.op}`);
  if (n.filter) style.push(`filter:${n.filter}`);
  if (n.lz) cls.push('lazy');
  if (n.pe) style.push('pointer-events:none');
  if (n.dy) cls.push('dy-layer');
  if (n.fx && n.fx.ap) cls.push('reveal');
  if (n.fx && n.fx.par) cls.push('parallax');

  const data = `data-layer="${esc(n.n || '')}"`;
  const attrs = n.n ? data : '';
  let inner = '';

  if (n.t === 'img' || (n.t === 'div' && n.src)) {
    if (String(n.src || '').includes('{{COUPLE_PHOTO}}')) {
      inner = '<div class="couple-placeholder"><span>Your photo here</span></div>';
    } else {
    let src = n.src || '';
    if (!src.startsWith('images/') && !src.startsWith('svg/')) {
      src = src.endsWith('.svg') ? `svg/${src}` : `images/${src}`;
    }
    if (n.n === 'Section Background') {
      inner = '<div class="couple-placeholder"><span>Your photo here</span></div>';
    } else {
      inner = `<img src="assets/${esc(src)}" alt="" ${n.of ? `style="object-fit:${n.of}"` : ''}>`;
    }
    }
  } else if (n.t === 'img') {
    let src = n.src || '';
    if (!src.startsWith('images/') && !src.startsWith('svg/')) src = src.endsWith('.svg') ? `svg/${src}` : `images/${src}`;
    inner = `<img src="assets/${esc(src)}" alt="" ${n.of ? `style="object-fit:${n.of}"` : ''}>`;
  } else if (n.t === 'text') {
    let tx = replaceText(n.tx || '');
    const ty = n.ty || {};
    style.push(textStyle(ty));
    if (n.nw) style.push('white-space:nowrap');
    inner = `<div>${esc(tx)}</div>`;
  } else if (n.comp) {
    inner = renderComponent(n.comp, n, compact);
  }

  if (n.k && n.k.length) inner += n.k.map(ch => renderNode(ch, compact)).join('');
  return `<div class="${cls.join(' ')}" ${attrs} style="${style.join(';')}" ${n.comp ? `data-comp="${n.comp}"` : ''}>${inner}</div>`;
}

function renderComponent(comp, n, compact) {
  if (comp === 'pullScroll') return '<div class="pull-scroll"></div>';
  if (comp === 'eventCarousel') return '<div class="event-carousel"></div>';
  if (comp === 'storyCarousel') return '<div class="story-carousel"></div>';
  if (comp === 'reception') return '<div class="reception-card"></div>';
  if (comp === 'closing') return '<div class="closing-card"></div>';
  if (comp === 'countdown') return '<div class="countdown-widget"></div>';
  if (comp === 'rsvp') return '<div class="rsvp-widget"></div>';
  if (comp === 'map') return '<div class="map-widget"></div>';
  if (comp === 'scrollFill') return '<div class="message-fill"></div>';
  if (comp === 'flag') return '<canvas class="flag-canvas"></canvas>';
  if (comp === 'bell') return '<img class="bell-img" src="assets/' + (n.cp && n.cp.fam === 'd' ? 'bell-1.webp' : 'bell-1.webp') + '" alt="">';
  return '';
}

const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
function copyPack() {
  for (const group of ['images','svg','audio','reference']) {
    for (const entry of manifest[group] || []) {
      const source = path.join(root, entry.file);
      if (!fs.existsSync(source)) continue;
      let target;
      if (group === 'images') target = path.join(out, 'assets', 'images', path.basename(entry.file));
      else if (group === 'svg') target = path.join(out, 'assets', 'svg', path.basename(entry.file));
      else if (group === 'audio') target = path.join(out, 'audio', path.basename(entry.file));
      else target = path.join(out, entry.file);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(source, target);
    }
  }
}
copyPack();

function calendarIcs(title, startISO, endISO, location, description) {
  const pad=n=>String(n).padStart(2,'0');
  const utc=iso=>{const d=new Date(iso);return d.getUTCFullYear()+pad(d.getUTCMonth()+1)+pad(d.getUTCDate())+'T'+pad(d.getUTCHours())+pad(d.getUTCMinutes())+'00Z'};
  const esc=s=>String(s).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\n/g,'\\n');
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Wedding Invitation//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT',`UID:${title.replace(/[^a-z0-9]/gi,'-').toLowerCase()}@wedding-invitation`,`DTSTAMP:${utc(new Date().toISOString())}`,`DTSTART:${utc(startISO)}`,`DTEND:${utc(endISO)}`,`SUMMARY:${esc(title)}`,`LOCATION:${esc(location)}`,`DESCRIPTION:${esc(description)}`,'BEGIN:VALARM','TRIGGER:-P1D','ACTION:DISPLAY',`DESCRIPTION:${esc(title)}`,'END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
}
fs.mkdirSync(path.join(out,'calendar'), { recursive: true });
fs.writeFileSync(path.join(out,'calendar','wedding.ics'), calendarIcs(`Wedding of ${wedding.couple.groom.name} and ${wedding.couple.bride.name}`, wedding.wedding.startISO, wedding.wedding.endISO, `${wedding.wedding.venueName}, ${wedding.wedding.address}`, wedding.invitationLine));
for (const fn of wedding.functions) fs.writeFileSync(path.join(out,'calendar',`${fn.id}.ics`), calendarIcs(fn.title, fn.startISO, fn.endISO, fn.place, `${fn.title} - ${fn.dress}`));

const css = `
*{box-sizing:border-box}html,body{margin:0;min-height:100%;overflow-x:hidden}body{background:#E9F1F8;color:#1B2440;font-family:Jost,Arial,sans-serif}.stage-shell{position:relative;width:390px;height:6378px;margin:0 auto}.stage{position:absolute;left:0;top:0;transform-origin:top left}.layer{position:absolute}.layer>img,.layer>canvas{width:100%;height:100%;display:block}.couple-placeholder{width:100%;height:100%;display:grid;place-items:center;border-radius:24px;background:linear-gradient(135deg,#D6E6F2,#A9C7DE 55%,#F4F8FC);color:#3A4763;font-family:Cormorant Garamond,serif;font-size:20px}.snow-canvas,.flurry-canvas,.sparkle-canvas{position:fixed!important;left:0!important;top:0!important;width:100vw!important;height:100vh!important;pointer-events:none!important}.snow-canvas{z-index:9998}.flurry-canvas{z-index:900}.sparkle-canvas{z-index:9999}.music-capsule{position:fixed;z-index:10000;right:18px;bottom:max(18px,env(safe-area-inset-bottom));width:52px;height:52px;border:0;border-radius:50%;background:#1D2740;color:#fff;box-shadow:0 8px 24px rgba(29,39,64,.25);cursor:pointer;font-size:20px}.focusable:focus,.layer button:focus,.layer a:focus,button:focus,input:focus,select:focus,[tabindex]:focus{outline:3px solid #E09A3E!important;outline-offset:2px}.footer{position:relative;text-align:center;padding:24px 16px calc(96px + env(safe-area-inset-bottom));font-size:11px;color:#5B6B7F}.footer a{display:inline-flex;align-items:center;min-height:44px;color:#B8692E;font-weight:600;text-decoration:none}.footer a:hover,.footer a:focus{text-decoration:underline}.kd-scroll{position:absolute;inset:0}.kd-rod{position:absolute;top:0;left:8%;right:8%;background:linear-gradient(90deg,#5D371F,#A1733C,#5D371F);border-radius:16px}.kd-sheet{position:absolute;top:24px;left:4%;width:92%;overflow:hidden;transition:height .85s cubic-bezier(.2,.8,.2,1)}.kd-paper{min-height:360px;padding:18px 12px 34px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;background:#FFF3C4;border:2px solid #C98A2B;border-radius:8px;box-shadow:inset 0 0 0 5px rgba(201,138,43,.12),inset 0 0 0 7px rgba(255,253,247,.95),0 10px 26px rgba(29,39,64,.22);text-align:center;font-family:Cormorant Garamond,serif}.kd-s-kicker{margin:4px 0 10px;text-transform:uppercase;letter-spacing:2.4px;font-family:Jost;font-size:10px;font-weight:700;color:#9C531F}.kd-s-invite{font-style:italic;font-weight:600;font-size:15px;line-height:1.38;letter-spacing:.1px;color:#1B2440;margin:0 0 8px}.kd-s-parents{font-size:13px;font-weight:500;line-height:1.55;margin:8px 0 0;letter-spacing:.05px;color:#1B2440;text-align:center}.kd-s-parents b{font-weight:700;font-size:13.5px}.kd-s-rule{display:block;width:calc(100% - 24px);height:1px;background:linear-gradient(90deg,transparent,#C98A2B 18%,#C98A2B 82%,transparent);margin:8px 12px 8px}.kd-s-date{font-family:Cormorant Garamond,serif;font-size:21px;font-weight:700;line-height:1.15;color:#1D2740;margin:8px 0 4px}.kd-s-sub{font-family:Jost;font-size:12px;font-weight:700;line-height:1.2;color:#9C531F;letter-spacing:.25px;margin:4px 0 6px}.kd-s-venue{font-family:Jost;font-size:12px;line-height:1.4;color:#3A4763;margin:6px 0}.kd-s-count{font-family:Jost;font-size:12px;font-weight:600;color:#1B2440;margin:10px 0}.kd-pill.kd-pill{border:0;border-radius:999px;padding:10px 14px;cursor:pointer}.kd-pill-solid{background:#1D2740;color:#C98A2B;font-weight:700}.kd-roller{position:absolute;top:8px;left:5%;right:5%;height:40px;border-radius:20px;background:linear-gradient(#D7A95A,#7A4A20,#D0A45A);cursor:pointer;touch-action:none}.kd-tassel{position:absolute;top:42px;left:calc(50% - 27px);width:54px;height:70px;border:0;background:none;cursor:pointer;padding:0}.kd-visible-date{position:absolute;top:58px;left:7%;right:7%;z-index:5;text-align:center;color:#9C531F;font-family:Cormorant Garamond,serif;font-size:12px;font-weight:600;line-height:1.15}.kd-next{position:absolute;top:112px;width:100%;text-align:center;font-size:12px}.pull-scroll-ready,[data-comp="pullScroll"]{z-index:30}[data-layer="2 — Wedding Timeline"]{pointer-events:none}[data-layer="2 — Wedding Timeline"] [data-comp="eventCarousel"]{pointer-events:auto}.event-carousel,.story-carousel{position:absolute;inset:0}.kd-card{position:absolute;background:#F4F8FC;border:1px solid #D6E6F2;border-radius:8px;overflow:hidden;box-shadow:0 10px 30px rgba(29,39,64,.12)}.kd-card-img{height:44%;width:100%;object-fit:cover}.kd-card-body{padding:10px;text-align:center}.kd-card-body h3{font-family:Cormorant Garamond,serif;color:#9C531F;margin:4px}.carousel-track{position:absolute;inset:0;perspective:900px}.carousel-card{position:absolute;left:50%;top:0;transition:transform .55s,opacity .4s}.carousel-arrow{position:absolute;top:30%;width:32px;height:32px;border:0;border-radius:50%;background:rgba(244,248,252,.9);color:#1D2740}.carousel-dots{position:absolute;left:0;right:0;bottom:4px;display:flex;justify-content:center;gap:8px}.carousel-dot{width:8px;height:32px;border:0;background:transparent;position:relative}.carousel-dot:before{content:"";position:absolute;left:0;top:12px;width:8px;height:8px;border-radius:50%;background:rgba(27,36,64,.25)}.carousel-dot[aria-current=true]:before{width:22px;background:#C98A2B}.reception-card{position:absolute;inset:8%;border:2px solid #C98A2B;border-radius:8px;background:radial-gradient(circle at top,#2F3F70,#1D2740 55%,#121A30);color:#F4F8FC;text-align:center;padding:20px}.reception-card h2{font-family:Cormorant Garamond,serif;color:#C98A2B;margin:8px}.closing-card{position:absolute;inset:12%;border-radius:8px;background:rgba(244,248,252,.92);border:1px solid #A9C7DE;text-align:center;display:flex;flex-direction:column;justify-content:center;font-family:Cormorant Garamond,serif}.countdown-widget{display:flex;justify-content:center;gap:20px}.count-unit{text-align:center}.count-digits{display:flex;justify-content:center}.count-digit{width:27px;height:45px;font-size:41px;line-height:45px}.count-label{font-size:10px;color:#3A4763}.rsvp-widget{height:100%;padding:20px;border-radius:20px;background:#F4F8FC}.rsvp-widget input,.rsvp-widget select{width:100%;height:44px;margin:6px 0;padding:10px;border:1px solid #E0E0E0;border-radius:12px}.rsvp-widget button{width:100%;height:44px;border:0;border-radius:14px;background:#1D2740;color:#fff}.map-widget{height:100%;display:grid;grid-template-columns:1fr 280px;gap:16px}.map-canvas{border-radius:16px;background:linear-gradient(135deg,#D6E6F2,#A9C7DE);position:relative}.map-canvas:after{content:'Tap to interact with map';position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);padding:8px 14px;border-radius:20px;background:rgba(29,39,64,.65);color:#fff;font-size:12px}.map-panel{display:flex;flex-direction:column;gap:12px}.map-address{background:#C9DAEA;border-radius:16px;padding:20px}.venue-buttons{display:grid;gap:12px}.venue-buttons button{min-height:44px;border-radius:16px;border:1px solid #D0D0D0;background:#fff;color:#111}.venue-buttons button.active{background:#1D2740;color:#fff}.message-fill{line-height:inherit}.message-fill span{transition:color .3s}.story-slide img{width:100%;height:82%;object-fit:cover;border:8px solid #fff;border-radius:18px}.story-caption{text-align:center;font-family:Cormorant Garamond,serif;font-style:italic;margin-top:8px}@media(max-width:767px){.map-widget{grid-template-columns:1fr}.map-canvas{min-height:320px}.venue-buttons{grid-template-columns:1fr 1fr}.venue-buttons button:last-child:nth-child(odd){grid-column:1/-1}}`;

const phone = renderNode(layouts.phone.root, true);

const js = String.raw`
const wedding=${JSON.stringify(wedding)};
const layouts=${JSON.stringify(layouts)};
function selectLayout(){const w=innerWidth;if(w<768)return {key:'phone',stage:390,zoom:w/390};if(w<834)return {key:'tablet',stage:834,zoom:w/834};if(w<1280)return {key:'tablet',stage:834,zoom:1};if(w<=1440)return {key:'desktop',stage:1440,zoom:1};if(w<=1920)return {key:'desktop',stage:1440,zoom:w/1440};return {key:'desktop',stage:1440,zoom:1920/1440}}
function esc(s){return String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function cssB(b){return 'left:'+b[0]+'px;top:'+b[1]+'px;width:'+b[2]+'px;height:'+b[3]+'px'}
function textStyle(ty){return 'font-family:'+ty.ff+',serif;font-size:'+ty.fs+'px;font-weight:'+ty.fw+';line-height:'+((ty.lh==='normal')?'normal':ty.lh+'px')+';letter-spacing:'+(ty.ls||0)+'px;color:'+ty.c+';text-align:'+(ty.ta==='start'?'left':ty.ta)}
function replaceText(tx){if(!tx)return tx;let s=tx;s=s.split('Aarav').join(wedding.couple.groom.name);s=s.split('Kavya').join(wedding.couple.bride.name);s=s.split('#AaravWedsKavya').join(wedding.hashtag);return s}
function component(comp,n){if(comp==='pullScroll')return '<div class="pull-scroll"></div>';if(comp==='eventCarousel')return '<div class="event-carousel"></div>';if(comp==='storyCarousel')return '<div class="story-carousel"></div>';if(comp==='reception')return '<div class="reception-card"></div>';if(comp==='closing')return '<div class="closing-card"></div>';if(comp==='countdown')return '<div class="countdown-widget"></div>';if(comp==='rsvp')return '<div class="rsvp-widget"></div>';if(comp==='map')return '<div class="map-widget"></div>';if(comp==='scrollFill')return '<div class="message-fill"></div>';if(comp==='flag')return '<canvas class="flag-canvas"></canvas>';if(comp==='bell')return '<img class="bell-img" src="assets/images/bell-1.webp" alt="">';return ''}
function render(n,phoneMode){const style=[cssB(n.b||[0,0,0,0])];if(n.z!=null)style.push('z-index:'+n.z);if(n.ov)style.push('overflow:'+(n.ov==='clip'?'hidden':n.ov));if(n.bg)style.push('background:'+n.bg);if(n.bt){const[x,y,s,r]=n.bt;style.push('transform-origin:center;transform:translate('+x+'px,'+y+'px) rotate('+ (r||0)+'deg) scale('+ (s||1)+')')}if(n.op!=null)style.push('opacity:'+n.op);if(n.pe)style.push('pointer-events:none');let inner='';if(n.t==='img'||(n.t==='div'&&n.src)){let src=n.src||'';if(src.includes('{{COUPLE_PHOTO}}'))inner='<div class="couple-placeholder"><span>Your photo here</span></div>';else{if(!src.startsWith('images/')&&!src.startsWith('svg/'))src=src.endsWith('.svg')?'svg/'+src:'images/'+src;if(n.n==='Section Background')inner='<div class="couple-placeholder"><span>Your photo here</span></div>';else inner='<img src="assets/'+esc(src)+'" alt=""'+(n.of?' style="object-fit:'+n.of+'"':'')+'>'}}else if(n.t==='text'){let tx=replaceText(n.tx||'');const ty=n.ty||{};style.push(textStyle(ty));if(n.nw)style.push('white-space:nowrap');inner='<div>'+esc(tx)+'</div>'}else if(n.comp){inner=component(n.comp,n)}if(n.k&&n.k.length)inner+=n.k.map(c=>render(c,phoneMode)).join('');return '<div class="layer'+(n.dy?' dy-layer':'')+'" '+(n.n?'data-layer="'+esc(n.n)+'"':'')+' style="'+style.join(';')+'" '+(n.comp?'data-comp="'+n.comp+'"':'')+'>'+inner+'</div>'}
let current='';let scrollShift=0;
function mount(){const cfg=selectLayout();const data=layouts[cfg.key];const shell=document.querySelector('.stage-shell');shell.style.width=(data.stage.w*cfg.zoom)+'px';shell.style.height=((data.stage.h+scrollShift)*cfg.zoom)+'px';const stage=document.querySelector('.stage');stage.style.width=data.stage.w+'px';stage.style.height=(data.stage.h+scrollShift)+'px';stage.style.zoom=cfg.zoom;stage.innerHTML=render(data.root,false);requestAnimationFrame(centerHeroNames)}
function centerHeroNames(){const stage=document.querySelector('.stage');if(!stage)return;const sr=stage.getBoundingClientRect();const names=['Groom','weds','Bride'];const zoom=cfgZoom();for(const name of names){const layer=document.querySelector('[data-layer="Hero Title — '+name+'"]');if(!layer)continue;const leaf=layer.querySelector('div,span')||layer;leaf.style.translate='0 0'}const leaves={};for(const name of names){const layer=document.querySelector('[data-layer="Hero Title — '+name+'"]');if(layer)leaves[name]=layer.querySelector('div,span')||layer}const rect={};for(const name of names)if(leaves[name])rect[name]=leaves[name].getBoundingClientRect();if(rect.Groom&&rect.weds&&rect.Bride){const groomFS=parseFloat(getComputedStyle(leaves.Groom).fontSize)||77;const targetGap=0.17*groomFS*zoom;const dW=rect.Groom.bottom+targetGap-rect.weds.top;const dB=rect.weds.bottom+dW+targetGap-rect.Bride.top;leaves.weds.style.translate='0 '+(dW/zoom)+'px';leaves.Bride.style.translate='0 '+(dB/zoom)+'px'}for(const name of names){const leaf=leaves[name];if(!leaf)continue;const lr=leaf.getBoundingClientRect();const delta=(sr.left+sr.width/2)-(lr.left+lr.width/2);const y=parseFloat(leaf.style.translate.split(' ')[1])||0;leaf.style.translate=((delta/zoom)+'px '+(y)+'px')}}
function cfgZoom(){return selectLayout().zoom}
function initComponents(){document.querySelectorAll('[data-comp="pullScroll"]').forEach(el=>{el.className+=' pullscroll-ready';initPull(el);positionScrollPrompt(el)});document.querySelectorAll('[data-comp="eventCarousel"]').forEach(el=>initCarousel(el,wedding.functions,false));document.querySelectorAll('[data-comp="storyCarousel"]').forEach(el=>initStory(el));initReception();initCountdown();initRSVP();initMap();initMessage();initSnow();initBells();initAmbience();initScrollStage()}
function positionScrollPrompt(root){const sheet=root.querySelector('.kd-sheet'),next=root.querySelector('.kd-next');if(!sheet||!next)return;const place=()=>{next.style.top=(sheet.offsetTop+sheet.offsetHeight+12)+'px'};place();const observer=new ResizeObserver(place);observer.observe(sheet);const mutation=new MutationObserver(place);mutation.observe(sheet,{attributes:true,attributeFilter:['style']})}
function initPull(el){el.innerHTML='<div class="kd-scroll"><div class="kd-rod"></div><div class="kd-roller"></div><div class="kd-tassel" role="button" tabindex="0" aria-label="Pull the invitation scroll"><svg viewBox="0 0 54 70" width="54" height="70" aria-hidden><line x1="27" y1="0" x2="27" y2="35" stroke="#C98A2B" stroke-width="3"/><circle cx="27" cy="38" r="8" fill="#F2B544"/><path d="M18 46h18l-4 20h-10z" fill="#E09A3E"/></svg></div><div class="kd-sheet"><div class="kd-paper"><p class="kd-s-kicker">SAVE THE DATE</p><p class="kd-s-invite">'+esc(wedding.invitationLine)+'</p><p class="kd-s-parents">Son of '+esc(wedding.couple.groom.parents)+'<br>Daughter of '+esc(wedding.couple.bride.parents)+'</p><span class="kd-s-rule"></span><p class="kd-s-date">'+esc(wedding.wedding.dateLabel)+'</p><p class="kd-s-sub">Pheras at '+esc(wedding.wedding.pheraTime)+'</p><p class="kd-s-venue"><b>'+esc(wedding.wedding.venueName)+'</b><br>'+esc(wedding.wedding.address)+'</p><p class="kd-s-count">'+countText()+'</p><button class="kd-pill kd-pill-solid calendar-open">Add to calendar</button></div></div><div class="kd-visible-date">'+esc(wedding.wedding.dateLabel)+' · '+esc(wedding.wedding.pheraTime)+'</div><div class="kd-next">On the following events</div></div>';let open=false,drag=false,start=0,h0=0,startTime=0;const sheet=el.querySelector('.kd-sheet'),tassel=el.querySelector('.kd-tassel'),roller=el.querySelector('.kd-roller'),paper=el.querySelector('.kd-paper');const max=paper.offsetHeight+48;function setH(h){sheet.style.height=Math.max(0,Math.min(max,h))+'px';const next=el.querySelector('.kd-next');if(next)next.style.top=(112+Math.max(0,parseFloat(sheet.style.height||0)))+'px'};function down(e){drag=true;start=e.clientY||e.touches?.[0]?.clientY||0;h0=parseFloat(sheet.style.height||0);startTime=performance.now();e.preventTarget?.setPointerCapture?.(e.pointerId)};function move(e){if(!drag)return;const y=e.clientY||e.touches?.[0]?.clientY||0;const dy=y-start;setH(h0+dy*1.6)};function up(e){if(!drag)return;drag=false;const y=e.clientY||e.changedTouches?.[0]?.clientY||start;const dy=y-start,v=dy/Math.max(1,performance.now()-startTime);if(open){open=dy>=-24&&v>=-0.35}else{open=dy>24||v>0.35};if(!open){open=false;setH(0)}else{open=true;setH(max)};scrollShift=open?max:0;mount()};[tassel,roller].forEach(b=>{b.addEventListener('pointerdown',down,{passive:true});b.addEventListener('pointermove',move,{passive:true});b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open=!open;scrollShift=open?max:0;setH(open?max:0);mount()}})});el.querySelector('.calendar-open').addEventListener('click',()=>openGoogle(wedding.wedding))}
function countText(){const ms=Math.max(0,new Date(wedding.wedding.startISO)-new Date()),d=Math.floor(ms/86400000),h=Math.floor(ms%86400000/3600000),m=Math.floor(ms%3600000/60000);return d+' days · '+h+' hrs · '+m+' min'}
function openGoogle(e){const dates=s=>new Date(s).toISOString().replace(/[-:]|\.\d{3}/g,'').replace('000Z','Z');const u=new URL('https://calendar.google.com/calendar/render');u.search=new URLSearchParams({action:'TEMPLATE',text:e.title||('Wedding of '+wedding.couple.groom.name+' and '+wedding.couple.bride.name),dates:dates(e.startISO||wedding.wedding.startISO)+'/'+dates(e.endISO||wedding.wedding.endISO),location:e.place||wedding.wedding.address,details:e.dress||wedding.invitationLine}).toString();window.open(u,'_blank','noopener')}
function initCarousel(el,items,story){let index=0;const track=document.createElement('div');track.className='carousel-track';el.appendChild(track);function renderCards(drag=0){track.innerHTML='';items.forEach((it,i)=>{const d=i-index+(drag);const cw=Math.min(330,el.offsetWidth*(story?0.64:0.64));const ch=cw*(story?1.24:1.18);const card=document.createElement('div');card.className='carousel-card'+(story?' story-slide':'');const abs=Math.abs(d);card.style.width=cw+'px';card.style.height=ch+'px';card.style.marginLeft=(-cw/2)+'px';card.style.transform='translate3d('+d*cw*.66+'px,0,'+(-Math.min(abs,2)*120)+'px) rotateY('+(-d*26)+'deg) scale('+ (1-Math.min(abs,2)*.12)+')';card.style.opacity=abs>2.45?0:Math.max(.35,1-abs*.3);card.style.zIndex=10-Math.round(abs*2);if(story){card.innerHTML='<img src="assets/images/'+(i===0?'event-reception.webp':i===1?'event-mehendi.webp':i===2?'event-haldi.webp':i===3?'event-sangeet.webp':'event-vivah.webp')+'" alt=""><div class="story-caption">'+esc(wedding.story.photos[i]?.caption||'')+'</div>'}else{card.innerHTML='<article class="kd-card"><img class="kd-card-img" src="assets/images/event-'+it.id+'.webp" alt=""><div class="kd-card-body"><h3>'+esc(it.title)+'</h3><div>'+esc(it.day)+' · '+esc(it.dateLabel)+'</div><div>'+esc(it.time)+'</div><div>'+esc(it.place)+'</div><div><span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:'+it.color+'"></span> '+esc(it.dress)+'<br>'+esc(it.colorName)+'</div><button class="kd-pill calendar-open">Add to calendar</button></div></article>';card.querySelector('.calendar-open').onclick=()=>openGoogle(it)}track.appendChild(card)});let dots=document.createElement('div');dots.className='carousel-dots';items.forEach((it,i)=>{const b=document.createElement('button');b.className='carousel-dot';b.type='button';b.setAttribute('aria-label',story?'Story photo '+(i+1):it.title);b.setAttribute('aria-current',i===index?'true':'false');b.onclick=()=>{index=i;renderCards()};dots.appendChild(b)});track.appendChild(dots);const prev=document.createElement('button');prev.className='carousel-arrow';prev.style.left='4px';prev.setAttribute('aria-label','Previous');prev.textContent='‹';prev.onclick=()=>{index=(index-1+items.length)%items.length;renderCards()};const next=document.createElement('button');next.className='carousel-arrow';next.style.right='4px';next.setAttribute('aria-label','Next');next.textContent='›';next.onclick=()=>{index=(index+1)%items.length;renderCards()};track.appendChild(prev);track.appendChild(next)}renderCards();let x0=0,y0=0;el.addEventListener('touchstart',e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY},{passive:true});el.addEventListener('touchmove',e=>{const dx=e.touches[0].clientX-x0,dy=e.touches[0].clientY-y0;if(Math.abs(dx)>4&&Math.abs(dx)>Math.abs(dy))e.preventDefault()},{passive:false});el.addEventListener('keydown',e=>{if(e.key==='ArrowRight')index=(index+1)%items.length;if(e.key==='ArrowLeft')index=(index-1+items.length)%items.length;if(e.key==='ArrowRight'||e.key==='ArrowLeft')renderCards()})}
function initStory(el){initCarousel(el,wedding.story.photos,true)}
function initReception(){document.querySelectorAll('.reception-card').forEach(el=>{el.innerHTML='<div class="kicker">'+esc(wedding.reception.kicker)+'</div><h2>'+esc(wedding.reception.title)+'</h2><hr><p>'+esc(wedding.reception.dateLabel)+'</p><p>'+esc(wedding.reception.time)+'</p><p>'+esc(wedding.reception.place)+'</p><p>'+esc(wedding.reception.dress)+'</p>'})}
function initCountdown(){document.querySelectorAll('.countdown-widget').forEach(el=>{el.innerHTML='<div class="count-unit"><div class="count-digits"><span class="count-digit">0</span><span class="count-digit">0</span></div><div class="count-label">DAYS</div></div><div class="count-unit"><div class="count-digits"><span class="count-digit">0</span><span class="count-digit">0</span></div><div class="count-label">HOURS</div></div><div class="count-unit"><div class="count-digits"><span class="count-digit">0</span><span class="count-digit">0</span></div><div class="count-label">MINUTES</div></div>';function tick(){const ms=Math.max(0,new Date(wedding.wedding.startISO)-new Date()),d=Math.floor(ms/86400000),h=Math.floor(ms%86400000/3600000),m=Math.floor(ms%3600000/60000);const vals=[d,h,m];el.querySelectorAll('.count-digits').forEach((q,i)=>{String(vals[i]).padStart(2,'0').split('').forEach((v,j)=>q.children[j].textContent=v)})}tick();setInterval(tick,1000)})}
function initRSVP(){document.querySelectorAll('.rsvp-widget').forEach(el=>{el.innerHTML='<input id="rsvp-name" placeholder="Full Name"><select id="rsvp-events"><option value="">Select Event</option>'+wedding.rsvp.events.map(v=>'<option>'+esc(v)+'</option>').join('')+'</select><select id="rsvp-people"><option value="">No. of People</option>'+Array.from({length:50},(_,i)=>'<option>'+ (i+1)+'</option>').join('')+'</select><button id="rsvp-send" disabled>Send via WhatsApp</button>';const name=el.querySelector('#rsvp-name'),ev=el.querySelector('#rsvp-events'),people=el.querySelector('#rsvp-people'),send=el.querySelector('#rsvp-send');function check(){send.disabled=!(name.value.trim()&&ev.value&&people.value)}[name,ev,people].forEach(x=>x.addEventListener('input',check));send.onclick=()=>{const text='Hi! I\'d like to RSVP.\nName: '+name.value+'\nEvent(s): '+ev.value+'\nNumber of People: '+people.value;window.open('https://wa.me/'+wedding.rsvp.whatsapp+'?text='+encodeURIComponent(text),'_blank','noopener')}})}
function initMap(){document.querySelectorAll('.map-widget').forEach(el=>{el.innerHTML='<div class="map-canvas"></div><div class="map-panel"><div class="map-address"><b>'+esc(wedding.wedding.venueName)+'</b><br>'+esc(wedding.wedding.address)+'<br><button id="copy-address">Copy address</button></div><div class="venue-buttons">'+wedding.venues.map((v,i)=>'<button class="'+(i?'':'active')+'">'+esc(v.label)+'</button>').join('')+'</div></div>';el.querySelector('#copy-address').onclick=async()=>{await navigator.clipboard?.writeText(wedding.wedding.address);el.querySelector('#copy-address').textContent='Copied'}})}
function initMessage(){document.querySelectorAll('.message-fill').forEach(el=>{const words=wedding.message.split(/\s+/);el.innerHTML=words.map(w=>'<span>'+esc(w)+'</span>').join(' ');function tick(){const r=el.getBoundingRect?.();const rect=el.getBoundingClientRect(),raw=Math.max(0,Math.min(1,(innerHeight*.85-rect.top)/(rect.top*-1+rect.bottom-innerHeight*.3)));const n=Math.floor(raw*words.length);el.querySelectorAll('span').forEach((s,i)=>s.style.color=i<=n?'#1B2440':'rgba(27,36,64,.24)')}addEventListener('scroll',tick,{passive:true});tick()})}
function initSnow(){if(document.querySelector('.snow-canvas'))return;const c=document.createElement('canvas');c.className='snow-canvas';document.body.appendChild(c);const ctx=c.getContext('2d');let w,h,flakes=[];function resize(){w=c.width=innerWidth*devicePixelRatio;h=c.height=innerHeight*devicePixelRatio;c.style.width=innerWidth+'px';c.style.height=innerHeight+'px';ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);flakes=Array.from({length:Math.min(260,Math.max(80,innerWidth*innerHeight/950))},()=>({x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:Math.random()*2+1,v:Math.random()*1+0.3}))}resize();addEventListener('resize',resize);function draw(){ctx.clearRect(0,0,innerWidth,innerHeight);for(const f of flakes){f.y+=f.v;if(f.y>innerHeight){f.y=-10;f.x=Math.random()*innerWidth}ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,Math.PI*2);ctx.fillStyle='rgba(244,248,252,.75)';ctx.fill()}requestAnimationFrame(draw)}draw();const m=document.createElement('button');m.className='music-capsule';m.setAttribute('aria-label','Play music');m.textContent='♫';document.body.appendChild(m);const audio=new Audio('audio/music-placeholder.mp3');audio.loop=true;audio.volume=.45;m.onclick=()=>{if(audio.paused){audio.play();m.textContent='Ⅱ'}else{audio.pause();m.textContent='♫'}}}
function initBells(){document.querySelectorAll('[data-comp="bell"]').forEach(el=>{el.style.transformOrigin='50% 0';el.addEventListener('pointermove',()=>{el.style.rotate='2deg'});el.addEventListener('pointerleave',()=>el.style.rotate='0deg');el.addEventListener('click',()=>{el.style.rotate='18deg';setTimeout(()=>el.style.rotate='0deg',180);const c=new Audio('audio/bell-chime.mp3');c.volume=.6;c.play().catch(()=>{})})})}
function initAmbience(){let unlocked=false;const audio=new Audio('audio/wind.mp3');audio.loop=true;audio.volume=.07;const unlock=()=>{if(unlocked)return;unlocked=true;audio.play().then(()=>audio.pause()).then(()=>audio.play().catch(()=>{})).catch(()=>{});removeEventListener('pointerdown',unlock);removeEventListener('keydown',unlock)};addEventListener('pointerdown',unlock,{once:true});addEventListener('keydown',unlock,{once:true})}
function initScrollStage(){const len=document.createElement('script');len.src='https://cdn.jsdelivr.net/npm/lenis@1.1.13/dist/lenis.min.js';len.onload=()=>{if(window.Lenis)new Lenis({duration:innerWidth<768?6:innerWidth<1280?3:1})};document.head.appendChild(len)}
mount();initComponents();addEventListener('resize',()=>{mount();initComponents();requestAnimationFrame(centerHeroNames)});document.fonts?.ready?.then(()=>{mount();initComponents();requestAnimationFrame(centerHeroNames)});setTimeout(centerHeroNames,800);
`;

function makeIndex(embedded) {
  let html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${esc(wedding.pageTitle)}</title><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&family=Jost:wght@300;400;500;700&family=Noto+Serif+Devanagari:wght@400;500;600&family=Pinyon+Script&display=swap" rel="stylesheet"><style>${css}</style></head><body><main class="stage-shell"><div class="stage"></div></main><footer class="footer"><div>Map data © OpenStreetMap contributors. Fonts: SIL Open Font License.</div><div><a href="https://www.instagram.com/askaboutai" target="_blank" rel="noopener noreferrer">Ask About AI</a></div></footer><script>${js}</script></body></html>`;
  if (embedded) {
    for (const group of ['images','svg','audio']) {
      for (const entry of manifest[group] || []) {
        const file = path.join(root, entry.file);
        if (!fs.existsSync(file)) continue;
        const mime = entry.file.endsWith('.mp3') ? 'audio/mpeg' : entry.file.endsWith('.svg') ? 'image/svg+xml' : entry.file.endsWith('.png') ? 'image/png' : 'image/webp';
        const uri = `data:${mime};base64,${fs.readFileSync(file).toString('base64')}`;
        html = html.split(`assets/${entry.file}`).join(uri);
        html = html.split(`assets/images/${path.basename(entry.file)}`).join(uri);
        html = html.split(`assets/svg/${path.basename(entry.file)}`).join(uri);
        html = html.split(`audio/${path.basename(entry.file)}`).join(uri);
        html = html.split(entry.file).join(uri);
      }
    }
  }
  return html;
}

fs.writeFileSync(path.join(out, 'index.html'), makeIndex(false));
fs.writeFileSync(path.join(__dirname, 'index.html'), makeIndex(true));
fs.writeFileSync(path.join(out, 'wedding.json'), JSON.stringify(wedding, null, 2));

console.log('Built site/index.html and embedded index.html');
console.log('Venue guesses: Main venue (30.3165,78.0322) from Dehradun city sample; Mehendi (30.3165,78.0322), Sangeet (30.3398,78.0525), Vivah (30.3165,78.0322), Reception (30.3398,78.0525).');
