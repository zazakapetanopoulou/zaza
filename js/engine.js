/*
  ─────────────────────────────────────────────────────────────
  Interaction engine — shared by every theme.

  Landing → About → Gallery sit as three real, native scroll-snap
  panels inside #stage (overflow-x: auto; scroll-snap-type: x
  mandatory). This is deliberate: an earlier version faked the
  "scroll" with a fixed div + JS reading wheel-event deltas and
  calling preventDefault(). That fights the browser's own gesture
  recognizer — on Windows, a horizontal two-finger swipe over an
  element with nothing genuinely scrollable is liable to be
  interpreted as a back/forward-navigation gesture, which no
  amount of preventDefault() reliably stops, since some drivers
  recognize the gesture before a `wheel` event is even dispatched.

  With real scrollable content, that problem doesn't exist —
  trackpad/touch/mouse-wheel input is handled natively by the
  browser, with correct momentum, for free. `scroll-snap-stop:
  always` gives the "must fully commit, can't be skipped past"
  feel; snapping back to the nearest point if you let go without
  scrolling far enough gives the "hesitant" feel. No custom
  gesture code, nothing to fight.

  Once Gallery is reached, control effectively hands off to its
  own nested, freely scrollable horizontal filmstrip (native
  scrolling too, just `proximity` snap instead of `mandatory`)
  that ends on the Contact slide.
  ─────────────────────────────────────────────────────────────
*/
(function () {
  "use strict";

  const ZONE_COUNT = 3; // landing, about, gallery
  const stage = document.getElementById("stage");
  const progressFill = document.querySelector(".progress-fill");
  const filmstrip = document.getElementById("filmstrip");

  let zone = 0;

  function vw() {
    return window.innerWidth;
  }

  function currentZone() {
    return Math.max(0, Math.min(ZONE_COUNT - 1, Math.round(stage.scrollLeft / vw())));
  }

  function goToZone(z) {
    stage.scrollTo({ left: Math.max(0, Math.min(ZONE_COUNT - 1, z)) * vw(), behavior: "smooth" });
  }

  // On mobile there are no discrete zones to snap between any more — the
  // whole page is one continuous vertical scroll (landing, about, then
  // every gallery image stacked, then contact). "Forward"/"back" just
  // page down/up by roughly a screen height instead of computing a
  // precise zone position.
  function goBack() {
    if (isMobileLayout()) stage.scrollBy({ top: -window.innerHeight * 0.9, behavior: "smooth" });
    else goToZone(zone - 1);
  }

  function goForward() {
    if (isMobileLayout()) stage.scrollBy({ top: window.innerHeight * 0.9, behavior: "smooth" });
    else goToZone(zone + 1);
  }

  function enableGallery() {
    if (filmstrip) filmstrip.classList.add("is-active");
  }

  function updateProgress() {
    if (!progressFill) return;
    let pct;
    if (isMobileLayout()) {
      // One continuous scroll — progress is just how far down the whole
      // page you are, not a per-zone calculation.
      const max = stage.scrollHeight - stage.clientHeight;
      pct = max > 0 ? (stage.scrollTop / max) * 100 : 0;
    } else if (zone === ZONE_COUNT - 1 && filmstrip) {
      const max = filmstrip.scrollWidth - filmstrip.clientWidth;
      const local = max > 0 ? filmstrip.scrollLeft / max : 0;
      pct = (((ZONE_COUNT - 1) + local) / (ZONE_COUNT - 1)) * 100;
    } else {
      pct = (stage.scrollLeft / vw() / (ZONE_COUNT - 1)) * 100;
    }
    progressFill.style.width = Math.max(0, Math.min(100, pct)) + "%";
  }

  function attachStageScroll() {
    stage.addEventListener(
      "scroll",
      () => {
        if (!isMobileLayout()) {
          const z = currentZone();
          if (z !== zone) {
            zone = z;
            if (zone === ZONE_COUNT - 1) enableGallery();
            else if (filmstrip) filmstrip.classList.remove("is-active");
          }
        }
        updateProgress();
      },
      { passive: true }
    );
  }

  function attachHintClick() {
    document.querySelectorAll("[data-advance]").forEach((btn) => {
      btn.addEventListener("click", goForward);
    });
    document.querySelectorAll("[data-back]").forEach((btn) => {
      btn.addEventListener("click", goBack);
    });
    document.querySelectorAll("[data-scroll-start]").forEach((btn) => {
      btn.addEventListener("click", () => {
        // scrollIntoView works for both the horizontal desktop filmstrip
        // and the vertical mobile stack — whichever ancestor actually
        // scrolls handles it, no axis-specific math needed here.
        if (filmstrip) filmstrip.scrollIntoView({ behavior: "smooth", block: "start", inline: "start" });
      });
    });
  }

  function attachKeyboard() {
    window.addEventListener("keydown", (e) => {
      if (isMobileLayout()) {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") goForward();
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") goBack();
        return;
      }
      if (e.key === "ArrowRight") {
        if (zone < ZONE_COUNT - 1) goForward();
        else if (filmstrip) filmstrip.scrollBy({ left: filmstrip.clientWidth * 0.8, behavior: "smooth" });
      } else if (e.key === "ArrowLeft") {
        if (zone === ZONE_COUNT - 1 && filmstrip && filmstrip.scrollLeft > 2) {
          filmstrip.scrollBy({ left: -filmstrip.clientWidth * 0.8, behavior: "smooth" });
        } else {
          goBack();
        }
      }
    });
  }

  function attachGalleryScroll() {
    if (!filmstrip) return;
    filmstrip.addEventListener("scroll", updateProgress, { passive: true });
    // Convenience for plain (non-trackpad) mouse wheels, which only report
    // deltaY: map vertical wheel input to horizontal scroll. Only intercepts
    // when deltaY dominates, so genuine horizontal trackpad/touch gestures
    // are left to the browser's native handling untouched. Desktop only —
    // on mobile the filmstrip is a normal part of the vertical page, so
    // deltaY should just scroll the page like anything else.
    filmstrip.addEventListener(
      "wheel",
      (e) => {
        if (isMobileLayout()) return;
        if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
        e.preventDefault();
        filmstrip.scrollLeft += e.deltaY;
      },
      { passive: false }
    );
  }

  // No captions anywhere in the gallery — just images, at their natural
  // aspect ratio (never force-cropped into a box). A project's hero image
  // renders a little taller than the rest for a light sense of hierarchy.

  // These images are sized by one dimension with the other on `auto`
  // (height:100%/width:auto, or the reverse in the collage) so they never
  // get cropped — but that means the browser needs to know the aspect
  // ratio BEFORE the file loads, or the auto side computes to 0 and the
  // image pops/reflows in once it finally loads. Emitting width/height
  // attributes (from content.js) fixes that: modern browsers use them to
  // set a default aspect-ratio immediately, no layout shift.
  function imgTag(s) {
    const dims = s.w && s.h ? ` width="${s.w}" height="${s.h}"` : "";
    return `<img src="${s.src}" alt="${s.alt}"${dims} loading="lazy" draggable="false">`;
  }

  function buildDrawingSlide(drawing) {
    const el = document.createElement("figure");
    el.className = "slide slide-drawing";
    el.innerHTML = imgTag(drawing);
    return el;
  }

  function buildRowSlide(images) {
    const el = document.createElement("div");
    el.className = "slide slide-row";
    images.forEach((s) => {
      const fig = document.createElement("figure");
      fig.className = "proj-img";
      fig.innerHTML = imgTag(s);
      el.appendChild(fig);
    });
    return el;
  }

  // A loose, overlapping "pinboard" of concept sketches/process shots —
  // scattered placement with a slight rotation per item, inspired by a
  // physical corkboard of prints. Placement is hand-tuned percentages
  // rather than a grid, on purpose — it's meant to feel informal. A
  // dedicated layout for a 4-image set keeps it balanced rather than
  // falling back to a subset of the 7-image one (which leaves a big gap).
  const COLLAGE_LAYOUTS = {
    3: [
      { left: 2, top: 28, width: 34, rotate: -4 },
      { left: 32, top: 20, width: 34, rotate: 3 },
      { left: 63, top: 29, width: 34, rotate: -3 }
    ],
    4: [
      { left: 1, top: 30, width: 26, rotate: -4 },
      { left: 26, top: 24, width: 26, rotate: 3 },
      { left: 53, top: 32, width: 25, rotate: -3 },
      { left: 74, top: 26, width: 22, rotate: 5 }
    ],
    7: [
      { left: 1, top: 10, width: 27, rotate: -4 },
      { left: 27, top: 7, width: 27, rotate: 3 },
      { left: 63, top: 9, width: 24, rotate: 5 },
      { left: 0, top: 57, width: 12, rotate: -6 },
      { left: 13, top: 54, width: 25, rotate: 4 },
      { left: 40, top: 56, width: 25, rotate: -4 },
      { left: 67, top: 52, width: 23, rotate: -3 }
    ]
  };

  function buildCollageSlide(images) {
    const el = document.createElement("div");
    el.className = "slide slide-collage";
    const layout = COLLAGE_LAYOUTS[images.length] || COLLAGE_LAYOUTS[7];
    images.forEach((s, i) => {
      const spot = layout[i % layout.length];
      const fig = document.createElement("figure");
      fig.className = "collage-item";
      fig.style.left = spot.left + "%";
      fig.style.top = spot.top + "%";
      fig.style.width = spot.width + "%";
      fig.style.transform = `rotate(${spot.rotate}deg)`;
      fig.style.zIndex = String(i + 1);
      fig.innerHTML = imgTag(s);
      el.appendChild(fig);
    });
    return el;
  }

  // A specific, hand-built composition (not a generic row): a portrait shot
  // and a stacked pair of landscape shots as one group, then a full square,
  // then a final wide shot. The stacked pair is deliberately cropped
  // (object-fit: cover) so both share the same width and read as one clean
  // column — everything else keeps its natural aspect ratio, uncropped.
  function buildBandSlide(band) {
    const el = document.createElement("div");
    el.className = "slide slide-band";

    const group = document.createElement("div");
    group.className = "band-group";

    const portrait = document.createElement("figure");
    portrait.className = "band-portrait";
    portrait.innerHTML = imgTag(band.portrait);
    group.appendChild(portrait);

    const stack = document.createElement("div");
    stack.className = "band-stack";
    // CSS can't reliably size this column to fit its children here: each
    // child's width depends on a percentage height that itself depends on
    // the stack's own (yet-unresolved) height — a circular case some
    // browsers get wrong, sizing the container to 0 while children still
    // render at full width, centered around that point. Store the aspect
    // ratio and fix the width in JS after layout instead (see fixBandStackWidths).
    stack.dataset.aspect = band.stack[0].w / band.stack[0].h;
    band.stack.forEach((s) => {
      const fig = document.createElement("figure");
      fig.className = "band-landscape";
      fig.innerHTML = imgTag(s);
      stack.appendChild(fig);
    });
    group.appendChild(stack);
    el.appendChild(group);

    const wide = document.createElement("figure");
    wide.className = "band-wide";
    wide.innerHTML = imgTag(band.wide);
    el.appendChild(wide);

    const square = document.createElement("figure");
    square.className = "band-square";
    square.innerHTML = imgTag(band.square);
    el.appendChild(square);

    return el;
  }

  // On a narrow phone screen, the hand-built desktop compositions
  // (row/band/collage — several images sharing one slide) get cramped:
  // images shrink to fit, gaps look busy, nothing reads clearly. Below
  // the breakpoint, flatten every project into one image per slide
  // instead — a plain, easy, one-at-a-time scroll where every photo
  // gets the full screen. Desktop compositions are untouched.
  const MOBILE_BREAKPOINT = 760;
  function isMobileLayout() {
    return window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT}px)`).matches;
  }

  function buildSimpleSlide(s) {
    const fig = document.createElement("figure");
    fig.className = "slide slide-simple";
    fig.innerHTML = imgTag(s);
    return fig;
  }

  // The portrait + stacked pair read as one on-set "moment" in the
  // desktop composition — flattening all three into separate full-screen
  // mobile slides lost that (each felt like an unrelated single photo).
  // Keep them stacked together, one slide; the wide shot and the Netflix
  // square still get their own slides after.
  function buildMobileBandGroupSlide(band) {
    const fig = document.createElement("figure");
    fig.className = "slide slide-simple slide-simple-stack";
    fig.innerHTML = imgTag(band.portrait) + imgTag(band.stack[0]) + imgTag(band.stack[1]);
    return fig;
  }

  function renderSlides() {
    if (!filmstrip || !window.CONTENT) return;
    filmstrip.innerHTML = "";
    const frag = document.createDocumentFragment();
    const mobile = isMobileLayout();

    CONTENT.projects.forEach((project, i) => {
      if (mobile) {
        const introImages = project.collage || (project.drawing ? [project.drawing] : []);
        const mainImages = project.band ? [null, project.band.wide, project.band.square] : project.images;
        introImages.forEach((img, idx) => {
          const slide = buildSimpleSlide(img);
          if (i > 0 && idx === 0) slide.classList.add("project-start");
          frag.appendChild(slide);
        });
        mainImages.forEach((img, idx) => {
          // idx 0 stands in for the band's portrait+stack group, built specially
          const slide = idx === 0 && project.band ? buildMobileBandGroupSlide(project.band) : buildSimpleSlide(img);
          if (idx === 0) {
            if (introImages.length) slide.classList.add("after-intro");
            else if (i > 0) slide.classList.add("project-start");
          }
          frag.appendChild(slide);
        });
        return;
      }

      const first = project.collage
        ? buildCollageSlide(project.collage)
        : project.drawing
        ? buildDrawingSlide(project.drawing)
        : project.band
        ? buildBandSlide(project.band)
        : buildRowSlide(project.images);
      if (i > 0) first.classList.add("project-start"); // extra gap before each new project, not before the very first
      frag.appendChild(first);

      if (project.collage || project.drawing) {
        const main = project.band ? buildBandSlide(project.band) : buildRowSlide(project.images);
        main.classList.add("after-intro"); // extra gap between the concept art and the finished photos
        frag.appendChild(main);
      }
    });

    const contact = document.createElement("div");
    contact.className = "slide slide-contact";
    const c = CONTENT.contact;
    contact.innerHTML = `
      <p class="kicker">${c.kicker}</p>
      <h2 class="contact-name">${CONTENT.name}</h2>
      <ul class="contact-list">
        ${c.lines
          .map((l) => `<li><a href="${l.href}">${l.label ? `<span class="contact-label">${l.label}</span>` : ""}${l.value}</a></li>`)
          .join("")}
      </ul>
      <button class="back-btn" data-scroll-start type="button">Back to gallery start</button>
    `;
    frag.appendChild(contact);

    filmstrip.appendChild(frag);
  }

  // The display name is sized with vw-based clamp()s tuned for a
  // reasonably short name — a long surname (or a much narrower phone
  // than expected) can still overflow the screen, since CSS clamp()
  // doesn't know actual text/font metrics. Measure the rendered width
  // and shrink to fit, guaranteeing no overflow regardless of name
  // length or device.
  function fitNameToWidth() {
    document.querySelectorAll(".display-name").forEach((h1) => {
      h1.style.fontSize = "";
      // h1's own clientWidth (not the parent's) — as a stretched flex
      // child of .landing-content, it already excludes the parent's
      // padding, so this is the real available width, not an overestimate.
      const maxWidth = h1.clientWidth;
      let widest = 0;
      h1.querySelectorAll(".name-line").forEach((l) => {
        widest = Math.max(widest, l.scrollWidth);
      });
      if (widest > maxWidth && widest > 0) {
        const currentSize = parseFloat(getComputedStyle(h1).fontSize);
        h1.style.fontSize = currentSize * (maxWidth / widest) * 0.96 + "px";
      }
    });
  }

  function applyContent() {
    if (!window.CONTENT) return;
    // First name / surname on their own lines on the landing screen.
    document.querySelectorAll("[data-bind='name-display']").forEach((n) => {
      const parts = CONTENT.name.split(" ");
      const first = parts.shift();
      n.innerHTML = `<span class="name-line">${first}</span><span class="name-line">${parts.join(" ")}</span>`;
    });
    document.querySelectorAll("[data-bind='name-greek']").forEach((n) => (n.textContent = CONTENT.nameGreek));
    document.querySelectorAll("[data-bind='tagline']").forEach((n) => (n.textContent = CONTENT.tagline));
    document.querySelectorAll("[data-bind='about-kicker']").forEach((n) => (n.textContent = CONTENT.about.kicker));
    document.querySelectorAll("[data-bind='about-body']").forEach((n) => {
      n.innerHTML = CONTENT.about.body.map((p) => `<p>${p}</p>`).join("");
    });
  }

  // Set each .band-stack's width from its measured height × known aspect
  // ratio, since CSS can't reliably fit-content it here (see the comment
  // in buildBandSlide). .band-portrait is the reliable measurement to key
  // off of — its height:100% resolves normally, no circular dependency.
  function fixBandStackWidths() {
    document.querySelectorAll(".slide-band").forEach((slide) => {
      const stack = slide.querySelector(".band-stack");
      const portrait = slide.querySelector(".band-portrait");
      if (!stack || !portrait) return;
      const stackHeight = portrait.getBoundingClientRect().height;
      const landscapeHeight = (stackHeight - 15) / 2; // one 15px gap between the two
      const width = landscapeHeight * parseFloat(stack.dataset.aspect);
      if (width > 0) stack.style.width = width + "px";
    });
  }

  function init() {
    applyContent();
    renderSlides();
    attachStageScroll();
    attachHintClick();
    attachKeyboard();
    attachGalleryScroll();

    let lastMobile = isMobileLayout();
    window.addEventListener("resize", () => {
      if (!isMobileLayout()) stage.scrollTo({ left: zone * vw() });
      const nowMobile = isMobileLayout();
      if (nowMobile !== lastMobile) {
        // Crossing the mobile breakpoint changes the DOM structure itself
        // (flattened single-image slides vs. the desktop compositions),
        // not just CSS — rebuild it, and rebind the listeners that were
        // pointing at the old (now-removed) elements, like the contact
        // slide's "back to start" button.
        lastMobile = nowMobile;
        renderSlides();
        attachHintClick();
      }
      fixBandStackWidths();
      fitNameToWidth();
    });

    updateProgress();
    requestAnimationFrame(() => {
      fixBandStackWidths();
      fitNameToWidth();
    });
    // The rAF check above can run before the web font (Bodoni Moda)
    // finishes loading — it'd measure the fallback font's metrics, which
    // are narrower, and miss the overflow that shows up once the real
    // (wider) font swaps in. Re-check once fonts are actually ready.
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(fitNameToWidth);
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
