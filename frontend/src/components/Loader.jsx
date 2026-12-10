import { useEffect, useRef } from "react";
import gsap from "gsap";
import "../styles/Loader.css";

/*
  Counter + sparkle loader.
  1. Black screen, a huge counter rolls 00 -> 99 in jumps and travels left -> right.
  2. At 99 the digits roll out, a white sparkle star pops in and grows to fill the screen,
     then a lime star does the same.
  3. A final star-shaped hole opens in the lime and reveals the site underneath.
*/

// 4-point sparkle: a square with a circle cut from each corner (unit size, centered on 0,0)
const STAR =
  "M0 -1 A1 1 0 0 0 1 0 A1 1 0 0 0 0 1 A1 1 0 0 0 -1 0 A1 1 0 0 0 0 -1 Z";
// how far the "fat" middle of the star reaches along a diagonal (sqrt(2) - 1)
const STAR_CORE = Math.SQRT2 - 1;
const CELL = 100 / 21; // one digit = this many % of the strip height

const MIN_DURATION = 3600; // ms: the counter never finishes faster than this

const PRELOAD = [
  "/Hero/portrait-sketch.png",
  "/Hero/portrait-body.png",
  "/Hero/annotations.png",
  ...Array.from(
    { length: 10 },
    (_, i) => `/Hero/${String(i + 1).padStart(2, "0")}_portrait_piece.png`,
  ),
];

const rand = (min, max) => Math.round(min + Math.random() * (max - min));

function preload(list) {
  return Promise.all(
    list.map(
      (src) =>
        new Promise((resolve) => {
          const img = new Image();
          img.onload = img.onerror = resolve;
          img.src = src;
        }),
    ),
  );
}

function Digit({ stripRef }) {
  return (
    <span className="ld-digit">
      <span className="ld-strip" ref={stripRef}>
        {/* 0-9 twice so the digit can always roll upwards, then one blank cell for the exit */}
        {Array.from({ length: 21 }, (_, i) => (
          <span key={i}>{i < 20 ? i % 10 : "\u00a0"}</span>
        ))}
      </span>
    </span>
  );
}

export default function Loader({ onReveal, onDone }) {
  const rootRef = useRef(null);
  const countRef = useRef(null);
  const stripA = useRef(null);
  const stripB = useRef(null);
  const svgRef = useRef(null);
  const bgRef = useRef(null);
  const whiteRef = useRef(null);
  const limeRef = useRef(null);
  const holeLayerRef = useRef(null);
  const holeRef = useRef(null);

  // lock page scroll while loading
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    let current = 0; // number currently shown
    const idx = [0, 0]; // position of each digit strip (0-19)
    const strips = [stripA.current, stripB.current];
    const root = rootRef.current;
    const q = gsap.utils.selector(root);
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const started = performance.now();
    const assets = preload(PRELOAD);
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));

    /* ---------- sizing: SVG covers the screen, origin in the middle ---------- */
    const size = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      svgRef.current.setAttribute("viewBox", `${-w / 2} ${-h / 2} ${w} ${h}`);
      [bgRef.current, holeRef.current?.previousSibling].forEach((r) => {
        if (!r) return;
        r.setAttribute("x", -w / 2);
        r.setAttribute("y", -h / 2);
        r.setAttribute("width", w);
        r.setAttribute("height", h);
      });
      gsap.set(holeLayerRef.current, {
        attr: { x: -w / 2, y: -h / 2, width: w, height: h },
      });
      gsap.set(countRef.current, { x: travel(current) });
    };

    // scale at which a star fully covers the screen
    const fullScale = () =>
      (Math.hypot(window.innerWidth, window.innerHeight) / 2 / STAR_CORE) *
      1.08;

    // counter travels from the left edge (00) to the right edge (99)
    const travel = (n) => {
      const el = countRef.current;
      if (!el) return 0;
      const pad = parseFloat(getComputedStyle(el).left) || 0;
      const max = window.innerWidth - el.offsetWidth - pad * 2;
      return (n / 99) * Math.max(0, max);
    };

    /* ---------- roll both digits to a new number ---------- */
    const rollTo = (n) => {
      const target = [Math.floor(n / 10), n % 10];
      const tl = gsap.timeline();

      target.forEach((digit, i) => {
        const cur = idx[i];
        const next = cur + ((digit - (cur % 10) + 10) % 10);
        idx[i] = next;
        tl.to(
          strips[i],
          { yPercent: -next * CELL, duration: 0.95, ease: "power4.inOut" },
          i * 0.07,
        );
      });

      tl.to(
        countRef.current,
        { x: travel(n), duration: 1.05, ease: "power4.inOut" },
        0,
      );
      // reset strips into the first 0-9 block without a visible jump
      tl.add(() => {
        idx.forEach((v, i) => {
          if (v >= 10) {
            idx[i] = v - 10;
            gsap.set(strips[i], { yPercent: -idx[i] * CELL });
          }
        });
      });

      current = n;
      return tl;
    };

    /* ---------- star exit ---------- */
    const playExit = () => {
      const S = fullScale();
      const tl = gsap.timeline({ onComplete: () => onDone?.() });

      if (reduce) {
        tl.call(() => onReveal?.()).to(root, { autoAlpha: 0, duration: 0.5 });
        return tl;
      }

      tl
        // digits roll up and out, info row fades
        // digits spin up through the numbers and roll out to the blank cell
        .to(strips, {
          yPercent: -20 * CELL,
          duration: 0.75,
          ease: "power3.in",
          stagger: 0.08,
        })
        .to(
          q(".ld-info > div"),
          { autoAlpha: 0, y: -10, duration: 0.4, stagger: 0.05 },
          "<",
        )

        // white sparkle pops in, spins, then floods the screen
        .fromTo(
          whiteRef.current,
          { scale: 0, rotation: -135, svgOrigin: "0 0" },
          { scale: 70, rotation: 0, duration: 0.7, ease: "back.out(2)" },
          "+=0.05",
        )
        .to(
          whiteRef.current,
          { scale: S, duration: 0.95, ease: "expo.in" },
          "+=0.15",
        )

        // lime sparkle, same move
        .fromTo(
          limeRef.current,
          { scale: 0, rotation: 135, svgOrigin: "0 0" },
          { scale: 55, rotation: 0, duration: 0.6, ease: "back.out(2)" },
          "-=0.05",
        )
        .to(
          limeRef.current,
          { scale: S, duration: 0.9, ease: "expo.in" },
          "+=0.1",
        )

        // swap to the lime layer with a star-shaped hole, mount the site underneath
        .add(() => {
          gsap.set([bgRef.current, whiteRef.current, limeRef.current], {
            autoAlpha: 0,
          });
          gsap.set(holeLayerRef.current, { autoAlpha: 1 });
          onReveal?.();
        })
        .fromTo(
          holeRef.current,
          { scale: 0, rotation: -90, svgOrigin: "0 0" },
          { scale: 48, rotation: 0, duration: 0.6, ease: "back.out(2)" },
          "+=0.25",
        )
        .to(
          holeRef.current,
          { scale: S, duration: 1, ease: "expo.in" },
          "+=0.1",
        );

      return tl;
    };

    /* ---------- run ---------- */
    async function run() {
      size();
      window.addEventListener("resize", size);

      // counter rises in. fromTo (not from) so React StrictMode's double run in dev can't
      // freeze it half-way: the end values are always explicit.
      gsap.fromTo(
        q(".ld-digit"),
        { yPercent: 110 },
        { yPercent: 0, duration: 0.9, ease: "power4.out", stagger: 0.07 },
      );
      gsap.fromTo(
        q(".ld-info > div"),
        { autoAlpha: 0, y: 12 },
        { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.08, delay: 0.2 },
      );

      // jump through a few numbers, like 00 -> 27 -> 59 -> 77 -> 99
      const steps = [rand(18, 34), rand(46, 63), rand(71, 86), 99];
      const gap = MIN_DURATION / (steps.length + 1);

      await wait(gap);
      for (let i = 0; i < steps.length; i++) {
        if (cancelled) return;
        if (i === steps.length - 1) {
          await assets; // only reach 99 once the hero images are in
          const left = MIN_DURATION - (performance.now() - started);
          if (left > 0) await wait(left);
        }
        if (cancelled) return;
        await rollTo(steps[i]);
        if (i < steps.length - 1) await wait(gap * 0.35);
      }

      await wait(350);
      if (!cancelled) playExit();
    }

    run();

    return () => {
      cancelled = true;
      window.removeEventListener("resize", size);
      gsap.killTweensOf([
        ...strips,
        ...q(".ld-digit"),
        ...q(".ld-info > div"),
        countRef.current,
        whiteRef.current,
        limeRef.current,
        holeRef.current,
      ]);
      // reset what the first (dev-only) run touched so the second run starts clean
      gsap.set(strips, { yPercent: 0 });
      gsap.set(countRef.current, { x: 0 });
    };
  }, [onReveal, onDone]);

  return (
    <div ref={rootRef} className="ld-root" role="status" aria-label="Loading">
      <svg ref={svgRef} className="ld-stage" aria-hidden="true">
        <defs>
          <mask
            id="ld-hole-mask"
            maskUnits="userSpaceOnUse"
            x="-5000"
            y="-5000"
            width="10000"
            height="10000"
          >
            <rect fill="#fff" />
            <path ref={holeRef} d={STAR} fill="#000" transform="scale(0)" />
          </mask>
        </defs>

        <rect ref={bgRef} className="ld-bg" />
        <path
          ref={whiteRef}
          d={STAR}
          className="ld-star-white"
          transform="scale(0)"
        />
        <path
          ref={limeRef}
          d={STAR}
          className="ld-star-lime"
          transform="scale(0)"
        />
        <rect
          ref={holeLayerRef}
          className="ld-hole-layer"
          mask="url(#ld-hole-mask)"
        />
      </svg>

      <div className="ld-info">
        <div>
          Knowing by doing
          <br />— Ahmed Khan©
        </div>
        <div>
          Full-Stack Development
          <br />
          Web, AI &amp; Three.js
        </div>
        <div>
          Based in Mumbai
          <br />
          India — Portfolio ’26
        </div>
      </div>

      <div ref={countRef} className="ld-count" aria-hidden="true">
        <Digit stripRef={stripA} />
        <Digit stripRef={stripB} />
      </div>
    </div>
  );
}
