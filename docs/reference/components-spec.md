# Component and engine notes (read with the layout files)

These are the pieces that have no source file in reference/effects. Build them to match this description exactly. Pixel values are CSS px in the component's own box; the box comes from the layout node (b) and may be scaled by the node's bt.

## Engine details the layout README does not spell out
- Spring (the `tr` field of reveals): { type: "spring", bounce, duration, delay }. Use the perceptual-duration form: omega = 2*PI/duration, stiffness = omega^2, damping = 4*PI*(1 - bounce)/duration, mass 1. Delay in seconds. Opacity, x, y, rotate and scale all animate with it.
- Extra node fields: pe = 1 means pointer-events none; op = opacity; filter = CSS filter; fx.par.off and fx.par.adj and stage.x can be ignored (treat as 0).
- A reveal (`fx.ap`) can also sit directly on the code-component layers (Event Carousel, Grand Reception, Closing): apply it exactly like any other layer.
- `dy` layers: translateY by the unrolled height of the pull-to-reveal scroll, for every flagged layer whether or not it also has fx (add the shift to its transform).
- PAGE GROWTH: while the scroll is unrolled, the page gets taller by that height. Add the shift to the stage height, to the root, and to EVERY ancestor of the arch that has ov = "clip" or a fixed height (on phones the arch lives inside "Hero Content" and "1 — Hero & Invitation"; on desktop inside the hero section). The simplest way: switch off clipping and fixed height for those ancestors and give the page container height = stage.h + shift.
- Breakpoints: below 768 use the phone layout (zoom W/390); 768 to 833 use the tablet layout with zoom W/834 (so nothing is cut); 834 to 1279 the tablet layout at zoom 1 centred; 1280 to 1440 the desktop layout at zoom 1 centred; 1441 to 1920 the desktop layout with zoom W/1440; above 1920 zoom 1920/1440 centred.
- Lenis: <script src="https://cdn.jsdelivr.net/npm/lenis@1.1.13/dist/lenis.min.js"></script>, new Lenis({ duration }) with requestAnimationFrame(lenis.raf). On touch phones Lenis leaves native scrolling in place, so the duration only matters for mouse and trackpad.
- Text fit rule (customer names and lines are longer or shorter than the sample): single-line text (nw = 1) is centred on the centre line of its box (left = boxCentre - textWidth/2), never wraps, and its font size is reduced (never enlarged) until its measured width is at most the box width for container-wide boxes, or at most 94 percent of the narrowest viewport of that layout. Long parents lines inside the arch must stay inside the arch interior (about 68 percent of the arch width on phones). Paragraphs (nw = 0) wrap inside their box.
- Phone layouts scale a few rows down on purpose: the "Things to know" four-icon row (scale .38) and the countdown (scale .5) are small; keep them exactly as in the layout.

## Hanging bells (comp "bell")
Box = the bell layer (for example 200x350 on desktop). Inside: the bell image (images/bell-1.webp for bell 1 and 2, bell-2.webp for the others), object-fit contain, filling the box, hung from its top edge; rotate it about its top centre (transform-origin 50% 0).
Angle = a spring that chases target = idle + push, spring stiffness 40, damping 6, mass 1.5 (use the same spring formula as reveals but with these stiffness/damping values directly). idle = sin(2*PI*(t mod 5 s)/5 s) * 2.5 degrees. push: on a mouse (not touch), when the pointer is within radius R of the bell centre (centre x, 55 percent of the bell's height), push = direction * (1 - distance/R) * 18 degrees, direction = sign of (pointer x - centre x), R = layer cp.proximityRadius (220 on desktop, 57 on compact); outside the radius push = 0. A tap or click on the bell: push = +-18 degrees by the side tapped, back to 0 after 180 ms. Chime: every time the pointer ENTERS the radius (outside to inside) play audio/bell-chime.mp3 (a cloned Audio, volume .6), at most once per 500 ms; also on tap. Only animate while the bell is on screen. Unlock audio on the first pointerdown or keydown (play and pause once, muted).

## Waving flag (comp "flag")
Box = the flag layer (121x81 desktop, 47x48 phone, then scaled by bt). Texture images/flag-blank.png (700x413, saffron cloth with gold borders and a gold trishul, NO text). Draw the customer's flag text onto a copy of the texture first with a canvas: font "600 74px Noto Serif Devanagari", fillStyle #FFF4D6, textAlign center, textBaseline middle, shadow rgba(120,40,0,.35) blur 6 offsetY 3, at (350, 300). Then render the cloth on a canvas filling the box: the left edge is the pole (fixed). Split the texture into about 48 vertical strips; for strip i (x from 0 to 1) displace its top and bottom edges vertically by sin(x*7 - t*3) * 0.045*h*x * windStrength(2)/2 plus a smaller sin(x*13 - t*4.1) * 0.018*h*x, and shorten the strip height slightly where the cloth folds; shade each strip by the slope of the wave: brightness 1.21 overall, darker toward troughs by shading 0.51, a soft white sheen highlight (sheen 1) travelling along the crest; speed 3 (t in seconds * 3 / 3). A faint random gust every few seconds adds a larger bump. Keep it at 60 fps; pause off screen. WebGL with a subdivided plane is welcome but a 2D canvas strip warp is fine.

## Message fill (comp "scrollFill")
Text = the MESSAGE. Typography from the layer's cty { ff, fs, lh (px), fw, ta }. Split into words; render each word as an inline-block span with margin-right .25em and color transition .3s linear. Colours: unfilled rgba(27,36,64,.24), filled #1B2440. Every animation frame: r = element rect, vh = window height, startPx = r.top + triggerOffset - vh*0.85, endPx = r.bottom + triggerOffset - vh*0.30, raw = startPx >= 0 ? 0 : endPx <= 0 ? 1 : -startPx/(endPx - startPx); smooth toward raw with shown += (raw - shown) * min(1, dt/0.3); filledIndex = floor(shown * wordCount); words 0..filledIndex are filled. triggerOffset is the layer's reveal offset (fx.ap.en.y, about 24 px).

## Countdown (comp "countdown")
Target = the wedding start time. A flex row, justify center, align flex-start, gap 39px, font Jost 700, digit colour #8F5B0F. Three units in order DAYS, HOURS, MINUTES (no SECONDS: the fast-changing seconds digits overlap on iPhones). A unit = two digit boxes side by side (zero-padded; each box width 0.65*41px, height 1.1*41px, overflow hidden, content centred; font-size 41px, line-height 1) and under them a label: 10px, weight 600, letter-spacing 1px, uppercase, margin-top 6px, centred, colour #3A4763. When a digit changes the old digit exits (translateY +60 percent, opacity 0, blur 6px) while the new digit enters (from translateY -60 percent, opacity 0, blur 6px to 0) with a spring (stiffness 450, damping 35); do not animate on first paint. Remove the old digit when its exit ends and in any case 450 ms later (iPhones sometimes skip the animation's finish event, leaving two digits on top of each other). Show zeros until the first tick, tick every second, stop at zero. The layer box (333x63) is scaled by its bt (2.1 desktop, about .5 phone), centred on the layer.

## RSVP form (comp "rsvp")
Card: width 100% of the layer, padding 20px, border-radius 20px, background #F4F8FC, column, gap 12px, font Jost. Title: 17px, weight 700, left aligned, one line, colour #1B2440 ("Please confirm your presence" on desktop, "RSVP via WhatsApp" on compact; the layer says which via cp.fam).
Fields (all: width 100%, padding 12px 14px, border-radius 12px, border 1px solid #E0E0E0, background #fff, font-size 14px, colour #1B2440, placeholder colour rgba(0,0,0,.4), no outline): 1) text input "Full Name". 2) a row with gap 10: left a custom dropdown button "Select Event" (shows "N Selected" once something is ticked; chevron 12px that rotates 180 degrees when open); its menu opens 6px below with a white panel, border 1px #E0E0E0, radius 12px, shadow 0 8px 24px rgba(0,0,0,.12), max-height 220px, rows with padding 10px 12px, 14px text, and a 16px checkbox (radius 4, border 1.5px; ticked = filled #1D2740 with a white tick); several events can be ticked; clicking outside closes it. Right: a native select "No. of People" with options 1 to 50.
Button: a link, full width, padding 14px 16px, border-radius 14px, background #1D2740, white text 15px weight 700, a white WhatsApp icon 18px and the label "Send via WhatsApp" centred with gap 8; opacity .5 and cursor not-allowed until name, at least one event and people are filled and a WhatsApp number is set. It opens https://wa.me/[digits]?text=[URL-encoded: "Hi! I'd like to RSVP.\nName: {name}\nEvent(s): {events joined by ', '}\nNumber of People: {people}"] in a new tab.

## Map block (comp "map")
Library: Leaflet 1.9.4 (cdnjs), OpenStreetMap tiles, attribution control off (put the credit in the page footer), zoom control top-left, zoom 14. The tile pane has the cool tint filter. Dragging, wheel zoom, touch zoom and double-click zoom are OFF until the visitor taps the map once; then switch them on. Pin: a 30x40 divIcon (anchor 15,40) with the SVG path "M15 0C6.716 0 0 6.716 0 15c0 10.5 15 25 15 25s15-14.5 15-25C30 6.716 23.284 0 15 0z" filled #B8692E and a white circle r 5.5 at (15,15).
Layout: when the layer is 768px wide or more (desktop): two columns with gap 24px: the map on the left (flex 1 1 50%, min-height 320px, border-radius 16px, overflow hidden) and on the right a column (gap 16px): the address panel (flex 1) and under it the venue buttons stacked full width with gap 12px. Narrower (phone, tablet): the map on top (height 320px, radius 16px), the panel under it, then the venue buttons in a 2-column grid with gap 12px (an odd last button spans both columns); gap between blocks 16px.
Overlays on the map: all share background rgba(0,0,0,.55), colour white, radius 8px, 13px weight 600. "Tap to interact with map": a centred pill, rgba(0,0,0,.6), 12px 600, radius 20px, padding 8px 14px, hidden after the first tap. Top-right: the landmark label (max-width 45 percent, padding 8px 14px, centred, line-height 1.3; text from the venue entry, for example "Nearby Landmark"). Top-left at left 54px (beside the zoom control): "Get directions" with a small arrow icon, padding 8px 12px, link to https://www.google.com/maps/dir/?api=1&destination=lat,lng. Bottom-right: "Open in Google Maps" with an arrow icon (the customer's Google Maps link if given, else https://www.google.com/maps/search/?api=1&query=lat,lng). Bottom-left: a 34x34 recentre button (radius 8px) that resets the view to the pin. Overlays have z-index 500.
Panel: background #C9DAEA, colour #1B2440, radius 16px, padding 20px 20px 20px 24px, a flex row (space between, items at the bottom, gap 12): left the venue name (18px 700, margin-bottom 6px) over the address (14px, opacity .8); right a pill button "Copy address" (flex none, height 32px, padding 0 12px, radius 16px, border 1px solid rgba(27,36,64,.35), background rgba(255,255,255,.45), 12.5px 600, a copy icon; shows "Copied" with a tick for 1.5 s).
Venue buttons: padding 14px 16px, radius 16px, 14px weight 600, border 1px solid; inactive: background #fff, colour #111, border rgb(208,208,208); active: background #1D2740, colour #fff, border #1D2740. Choosing one moves the pin and the panel text. Font Jost throughout.

## Hero polish routines (required)
Both routines run after the page and fonts are ready (document.fonts.ready, and once more about 8 s after load when the hero fly-in has settled) and again on every resize or layout switch. They use the CSS `translate` property on the layer's own element, never `transform` (the reveal, the scroll-linked rotation and the parallax own transform).

### 1. Equal spacing of the three hero name lines
The layer names are "Hero Title — Groom", "Hero Title — weds" and "Hero Title — Bride" (data-layer). Target gap T = 0.17 x the groom line's font size. Positions come from offsetTop sums (layout), not from getBoundingClientRect, so a running animation cannot disturb the measurement.
```js
function equalizeHeroNames() {
  const leaf = (n) => document.querySelector('[data-layer="Hero Title — ' + n + '"]').querySelector('div,span');
  const top = (el) => { let y = 0; for (let e = el; e && e !== document.body; e = e.offsetParent) y += e.offsetTop; return y; };
  const c2d = document.createElement('canvas').getContext('2d');
  const ink = (el) => {
    const cs = getComputedStyle(el);
    c2d.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const m = c2d.measureText(el.textContent.trim());
    const lh = parseFloat(cs.lineHeight) || el.offsetHeight;
    const base = top(el) + (lh - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
    return { top: base - m.actualBoundingBoxAscent, bottom: base + m.actualBoundingBoxDescent, fs: parseFloat(cs.fontSize) };
  };
  ['Groom', 'weds', 'Bride'].forEach((n) => (leaf(n).style.translate = ''));
  const a = ink(leaf('Groom')), b = ink(leaf('weds')), c = ink(leaf('Bride'));
  const T = 0.17 * a.fs;
  const dB = a.bottom + T - b.top;           // move "weds" so its gap to the groom line is T
  const dC = b.bottom + dB + T - c.top;      // then the bride line so its gap to "weds" is T
  leaf('weds').style.translate = `0 ${dB}px`;
  leaf('Bride').style.translate = `0 ${dC}px`;
}
```
Verify: hide everything except the three title layers, screenshot at 390, 834 and 1440 px wide, find the three ink bands by scanning pixel rows: the two gaps between them are equal within 2 px.

### 2. Flag attached to the pole's shaft
The pole is the layer "Corner Decoration" (an img), the flag the layer "Waving Flag" (a canvas). The shaft is the narrow part of the pole artwork; its centre is found from the image's alpha channel, then the flag is moved (iteratively, because the layer may be scaled) until the cloth's left edge is 2 px left of the shaft centre.
```js
async function attachFlag() {
  const pole = document.querySelector('[data-layer="Corner Decoration"]'), flag = document.querySelector('[data-layer="Waving Flag"]');
  const img = pole.querySelector('img'); await img.decode();
  const nw = img.naturalWidth, nh = img.naturalHeight, cv = Object.assign(document.createElement('canvas'), { width: nw, height: nh });
  const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, nw, nh).data, rows = [];
  for (let y = 0; y < nh; y++) {
    let a = -1, b = -1;
    for (let x = 0; x < nw; x++) if (d[(y * nw + x) * 4 + 3] > 128) { if (a < 0) a = x; b = x; }
    if (a >= 0) rows.push({ a, b, w: b - a + 1 });
  }
  const ws = rows.map((r) => r.w).sort((p, q) => p - q), narrow = ws[Math.floor(ws.length * 0.3)];
  const mids = rows.filter((r) => r.w <= narrow * 1.6).map((r) => (r.a + r.b) / 2).sort((p, q) => p - q);
  const sx = mids[Math.floor(mids.length / 2)];                        // shaft centre in image pixels
  const br = img.getBoundingClientRect(), fit = getComputedStyle(img).objectFit;
  const sc = fit === 'fill' ? br.width / nw : fit === 'cover' ? Math.max(br.width / nw, br.height / nh) : Math.min(br.width / nw, br.height / nh);
  const shaftX = br.left + (br.width - nw * sc) / 2 + sx * sc;         // screen x of the shaft
  const cloth = flag.querySelector('canvas') || flag;
  flag.style.translate = '';
  let t = 0;
  for (let i = 0; i < 6; i++) {
    flag.style.translate = `${t}px 0`;
    const err = shaftX - 2 - cloth.getBoundingClientRect().left;
    if (Math.abs(err) < 0.3) break;
    t += err;
  }
}
```
Verify at 390, 834 and 1440 px wide: the flag's left edge is within 1 px of 2 px left of the shaft; crop a screenshot around the flag and look at it.

## Phone notes (iPhone and Android)
- Sound: audio/wind.mp3 is already mixed 20 dB down. iPhones ignore an audio element's volume and play the file as it is, so never boost, normalise or replace it; play it at volume 0.07 (computers apply that setting, iPhones do not).
- Carousels: iPhone browsers ignore touch-action: pan-y and cancel a sideways drag as a page scroll. Add a non-passive touchmove listener on the carousel that calls preventDefault once a swipe is clearly sideways (more than 4 px and more sideways than vertical), exactly as in reference/effects/Carousel3D.tsx. Test both carousels with real touch input.
- Add to calendar (every calendar button on the page): never download a file. Publish calendar/<function id>.ics for every function and calendar/wedding.ics for the main ceremony (buildIcs, one event each, with the 1-day reminder). iPhone Safari opens the file (it shows "Add to Calendar"); every other iPhone browser (Chrome, Firefox, Edge, the Google app, Instagram, Facebook) gets the same address as webcal://; Android and computers open Google Calendar's add-event page. See downloadIcs in reference/effects/calendar.ts.
- Countdowns: days, hours and minutes only, both the big countdown and the one-line count on the scroll paper ("58 days . 14 hrs . 40 min").
