# Layout files

Three authored layouts: phone (stage 390 wide), tablet (834) and desktop (1440). Every file is { stage: { w, h }, root }. root is a tree of nodes.

Node fields
- b: [x, y, w, h] in stage px, relative to the parent node. Position with position:absolute; left/top/width/height.
- n: layer name (put it in data-layer).  z: z-index.  ov: "clip" means overflow clip.  bg / bs / br / bd: background / box-shadow / border-radius / border.
- bt: base transform [translateX, translateY, scale, rotateDeg] applied about the node's centre: translate(x,y) rotate(r) scale(s).
- t: "div" | "img" | "text".  img: src (file in images/ or svg/) and of (object-fit: cover, contain or fill).  text: tx (string) and ty (style).
- ty: ff font family, fs size px, fw weight, lh line height px (or "normal"), ls letter-spacing px, c colour, ta text-align ("start" means left), tw text-wrap, tt text-transform. nw = 1 means a single line (white-space: pre); otherwise pre-wrap with overflow-wrap: break-word.
- comp: an interactive component the page must implement: smoothScroll (utility, Lenis), countdown, rsvp, map, scrollFill (word-by-word message fill; cty = its typography), birds (hero snow flurries), flag, bell (bell: 1..6 picks the image, cp.proximityRadius), pullScroll, eventCarousel, storyCarousel, reception, closing. cp.fam "d" = desktop variant.
- fx.par: { sp }  parallax: extra translateY = (1 - sp / 100) * scrollY (stage px).
- fx.ap: { en: {o,x,y,r,s}, tr: {type, bounce, duration, delay}, th, once, tg }  reveal: start in en, animate to rest (opacity 1, x 0, y 0, rotate 0, scale 1) with the spring when the layer first becomes visible (threshold th); tg = fire from the layer named "Hero Banner".
- fx.st: { from, to, range }  scroll-linked: interpolate o, r, s, x, y from "from" to "to" while scrollY goes 0 to range[1].
- lz: lazy image.  gl: [[x, y, radius]] lamp glows (layer px).  tw: [[x, y, size]] peak twinkles.  fxm: "drift" (slow sideways mist) or "nandi" (breath puffs).
- ba: { sl: [top,right,bottom,left] slice in image px, bw: [top,right,bottom,left] border widths in stage px }: draw the arch with CSS border-image (border-image-source = the image, border-image-slice = sl + " fill", border-style solid, border-width = bw, repeat stretch) and let its height grow with the unrolled scroll.
- dy: 1 means: translateY by the unrolled height of the pull-to-reveal scroll (see the prompt).

Scaling: phone files are scaled with zoom = viewportWidth / 390; tablet and desktop stages are centred and clipped. Text in these files is the SAMPLE wedding (Aarav and Kavya); replace it with the customer's details from the prompt. The layers named "Names Arch", "Save the Date Scroll", "Event Carousel", "Our Story Carousel", "Grand Reception" and "Closing" are code components; everything else is artwork or text.
The layer "Section Background" is the couple photo window: its src is the token {{COUPLE_PHOTO}} because no customer photo is published; fill it with the customer's couple photo.
