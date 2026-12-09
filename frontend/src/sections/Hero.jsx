import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "../styles/Home.css";

gsap.registerPlugin(ScrollTrigger);

const technologies = [
  "React",
  "JavaScript",
  "HTML5",
  "CSS3",
  "Node.js",
  "MongoDB",
  "Express.js",
  "PHP",
  "Python",
  "GSAP",
  "Three.js",
  "Next.js",
  "Tailwind CSS",
  "TypeScript",
  "Git",
  "GitHub",
  "Vite",
  "Framer Motion",
  "MySQL",
  "Firebase",
  "Bootstrap",
  "REST API",
  "React.js",
  "NPM",
  "Redux",
  "Postman",
];

function createSites(columns = 8, rows = 5) {
  const sites = [];

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const index = row * columns + col;

      const randomX = Math.abs(
        (Math.sin(index * 127.1 + 12.4) * 43758.5453) % 1,
      );

      const randomY = Math.abs(
        (Math.sin(index * 269.5 + 78.2) * 23421.631) % 1,
      );

      sites.push({
        x: (col + 0.2 + randomX * 0.6) / columns,
        y: (row + 0.2 + randomY * 0.6) / rows,
      });
    }
  }

  return sites;
}

function clipPolygon(polygon, a, b, c) {
  const result = [];

  for (let i = 0; i < polygon.length; i++) {
    const current = polygon[i];
    const next = polygon[(i + 1) % polygon.length];

    const cv = a * current.x + b * current.y - c;
    const nv = a * next.x + b * next.y - c;

    const ci = cv <= 0.00001;
    const ni = nv <= 0.00001;

    if (ci && ni) {
      result.push(next);
    } else if (ci && !ni) {
      const t = cv / (cv - nv);

      result.push({
        x: current.x + t * (next.x - current.x),
        y: current.y + t * (next.y - current.y),
      });
    } else if (!ci && ni) {
      const t = cv / (cv - nv);

      result.push({
        x: current.x + t * (next.x - current.x),
        y: current.y + t * (next.y - current.y),
      });

      result.push(next);
    }
  }

  return result;
}

function createCells(sites) {
  return sites.map((site, index) => {
    let polygon = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ];

    sites.forEach((other, otherIndex) => {
      if (index === otherIndex || polygon.length === 0) return;

      const a = 2 * (other.x - site.x);
      const b = 2 * (other.y - site.y);

      const c = other.x ** 2 + other.y ** 2 - site.x ** 2 - site.y ** 2;

      polygon = clipPolygon(polygon, a, b, c);
    });

    return polygon;
  });
}

function createFragments(image, container) {
  container.innerHTML = "";

  const width = container.clientWidth;
  const height = container.clientHeight;

  if (!width || !height || !image.naturalWidth) return [];

  const ratio = Math.min(
    width / image.naturalWidth,
    height / image.naturalHeight,
  );

  const drawWidth = image.naturalWidth * ratio;
  const drawHeight = image.naturalHeight * ratio;

  const offsetX = (width - drawWidth) / 2;
  const offsetY = (height - drawHeight) / 2;

  const cells = createCells(createSites());
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

  return cells
    .map((polygon, index) => {
      if (polygon.length < 3) return null;

      const points = polygon.map((point) => ({
        x: point.x * width,
        y: point.y * height,
      }));

      const padding = 2;

      const minX = Math.min(...points.map((p) => p.x)) - padding;
      const maxX = Math.max(...points.map((p) => p.x)) + padding;
      const minY = Math.min(...points.map((p) => p.y)) - padding;
      const maxY = Math.max(...points.map((p) => p.y)) + padding;

      const pieceWidth = maxX - minX;
      const pieceHeight = maxY - minY;

      const canvas = document.createElement("canvas");

      canvas.className = "portrait-shard";
      canvas.width = Math.ceil(pieceWidth * dpr);
      canvas.height = Math.ceil(pieceHeight * dpr);

      canvas.style.left = `${minX}px`;
      canvas.style.top = `${minY}px`;
      canvas.style.width = `${pieceWidth}px`;
      canvas.style.height = `${pieceHeight}px`;

      const ctx = canvas.getContext("2d");

      ctx.scale(dpr, dpr);
      ctx.beginPath();

      points.forEach((point, pointIndex) => {
        const x = point.x - minX;
        const y = point.y - minY;

        if (pointIndex === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      });

      ctx.closePath();
      ctx.clip();

      ctx.drawImage(
        image,
        offsetX - minX,
        offsetY - minY,
        drawWidth,
        drawHeight,
      );

      container.appendChild(canvas);

      return canvas;
    })
    .filter(Boolean);
}

function AnimatedName() {
  return (
    <h1 className="hero-name">
      <span className="name-line">
        {"Ahmed".split("").map((letter, index) => (
          <span className="name-letter" key={`a-${index}`}>
            {letter}
          </span>
        ))}
      </span>

      <span className="name-line">
        {"Khan".split("").map((letter, index) => (
          <span className="name-letter" key={`k-${index}`}>
            {letter}
          </span>
        ))}
        <span className="name-dot">.</span>
      </span>
    </h1>
  );
}

export default function Hero() {
  const heroRef = useRef(null);
  const imageRef = useRef(null);
  const fragmentsRef = useRef(null);

  useLayoutEffect(() => {
    let cancelled = false;
    let context;
    let resizeObserver;

    const lenis = new Lenis({
      lerp: 0.075,
      smoothWheel: true,
      wheelMultiplier: 0.8,
    });

    const raf = (time) => lenis.raf(time * 1000);

    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    async function initialize() {
      const image = imageRef.current;
      const container = fragmentsRef.current;

      if (!image || !container) return;

      try {
        await image.decode();
      } catch (error) {
        console.error("Portrait image could not be loaded:", error);
        return;
      }

      if (cancelled) return;

      const pieces = createFragments(image, container);

      if (pieces.length !== 40) {
        console.error(
          "Could not create all portrait fragments:",
          pieces.length,
        );
        return;
      }

      gsap.set(pieces, {
        x: 0,
        y: 0,
        z: 0,
        rotation: 0,
        scale: 1,
        opacity: 1,
      });

      context = gsap.context(() => {
        // TECHNOLOGY RAIN

        gsap.utils.toArray(".tech-rain-item").forEach((item, index) => {
          const animateRain = () => {
            gsap.fromTo(
              item,
              {
                y: -150,
                x: gsap.utils.random(-35, 35),
                rotation: gsap.utils.random(-15, 15),
                opacity: 0,
              },
              {
                y: window.innerHeight + 150,
                x: gsap.utils.random(-80, 80),
                rotation: gsap.utils.random(-35, 35),
                opacity: 0.25,
                duration: gsap.utils.random(14, 24),
                delay: index * 0.3,
                ease: "none",
                onComplete: animateRain,
              },
            );
          };

          animateRain();
        });

        // HERO ENTRANCE

        const entrance = gsap.timeline();

        entrance
          .from(".hero-role", {
            y: 20,
            opacity: 0,
            duration: 0.7,
          })
          .from(
            ".name-letter",
            {
              yPercent: 110,
              opacity: 0,
              rotation: 8,
              stagger: 0.055,
              duration: 0.85,
              ease: "back.out(1.5)",
            },
            "-=0.3",
          )
          .from(
            ".hero-heading p, .hero-tech",
            {
              y: 25,
              opacity: 0,
              stagger: 0.15,
              duration: 0.7,
            },
            "-=0.45",
          )
          .from(
            ".hero-portrait",
            {
              y: 50,
              opacity: 0,
              duration: 1.2,
              ease: "power3.out",
            },
            "-=0.7",
          )
          .from(
            ".hero-note",
            {
              y: 25,
              opacity: 0,
              stagger: 0.1,
              duration: 0.6,
            },
            "-=0.6",
          );

        // SCROLL TIMELINE

        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: ".hero-stage",
            start: "top top",
            end: "+=2400",
            scrub: 1,
            pin: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });

        timeline.to(
          ".hero-heading",
          {
            x: -180,
            y: -35,
            opacity: 0,
            filter: "blur(8px)",
            duration: 0.85,
            ease: "power2.in",
          },
          1,
        );

        timeline.to(
          ".hero-note",
          {
            y: -80,
            opacity: 0,
            stagger: 0.025,
            duration: 0.5,
          },
          0.8,
        );

        timeline.to(
          ".tech-rain",
          {
            opacity: 0,
            duration: 0.5,
          },
          0.7,
        );

        timeline.to(
          ".hero-scroll",
          {
            opacity: 0,
            y: 30,
          },
          0.8,
        );

        timeline.to(
          ".hero-portrait",
          {
            opacity: 0,
            scale: 0.95,
            duration: 0.45,
          },
          0.85,
        );

        pieces.forEach((piece, index) => {
          const angle = (index / pieces.length) * Math.PI * 2;
          const distance = gsap.utils.random(250, 650);

          timeline.to(
            piece,
            {
              x: Math.cos(angle) * distance,
              y: Math.sin(angle) * distance,
              z: gsap.utils.random(100, 450),
              rotation: gsap.utils.random(-100, 100),
              scale: gsap.utils.random(0.65, 0.9),
              opacity: 0,
              filter: "blur(3px)",
              duration: gsap.utils.random(0.9, 1.3),
              ease: "power2.in",
            },
            0.85 + (index % 8) * 0.055,
          );
        });

        timeline.fromTo(
          ".hero-next-copy",
          {
            opacity: 0,
            scale: 0.9,
            y: 60,
          },
          {
            opacity: 1,
            scale: 1,
            y: 0,
            duration: 0.9,
            ease: "power2.out",
          },
          1.9,
        );

        timeline.fromTo(
          ".hero-next-description",
          {
            opacity: 0,
            y: 25,
          },
          {
            opacity: 1,
            y: 0,
            duration: 0.6,
          },
          2.2,
        );
      }, heroRef);

      ScrollTrigger.refresh();

      resizeObserver = new ResizeObserver(() => {
        if (!cancelled) {
          ScrollTrigger.refresh();
        }
      });

      resizeObserver.observe(container);
    }

    initialize();

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      context?.revert();
      gsap.ticker.remove(raf);
      lenis.destroy();
    };
  }, []);

  return (
    <main ref={heroRef}>
      <section className="hero-stage" id="home">
        <div className="tech-rain">
          {technologies.map((tech, index) => (
            <span
              className="tech-rain-item"
              key={`${tech}-${index}`}
              style={{
                left: `${(index * 37 + 5) % 96}%`,
                fontSize: `${14 + (index % 4) * 3}px`,
              }}
            >
              {tech}
            </span>
          ))}
        </div>

        <div className="hero-heading">
          <span className="hero-role">FULL STACK DEVELOPER</span>

          <AnimatedName />

          <p>
            I build modern, high-performance web applications that look great,
            work smoothly and solve real problems.
          </p>

          <span className="hero-tech">MERN · NEXT.JS · AI · THREE.JS</span>
        </div>

        <div className="hero-portrait">
          <img
            ref={imageRef}
            src="/Hero/portrait-sketch.png"
            className="hero-body"
            alt="Ahmed Khan portrait"
          />
        </div>

        <div className="portrait-shards" ref={fragmentsRef} />

        <div className="hero-annotations">
          <span className="hero-note note-one">Developer ↘</span>
          <span className="hero-note note-two">AI Explorer ↙</span>
          <span className="hero-note note-three">Problem Solver ↗</span>
          <span className="hero-note note-four">Product Builder ↖</span>

          <span className="hero-note note-five">
            MERN
            <br />
            Next.js
            <br />
            AI
          </span>

          <span className="hero-note note-six">Based in Mumbai, IN</span>
        </div>

        <div className="hero-scroll">
          <span>↓</span>
          <small>SCROLL TO EXPLORE</small>
        </div>

        <div className="hero-next-copy" id="introduction">
          <span className="next-label">A LITTLE INTRODUCTION</span>

          <h2>
            That's me.
            <br />
            <span>Here's how I work.</span>
          </h2>

          <p className="hero-next-description">
            I turn creative ideas into powerful digital experiences. Combining
            development, design and technology to build products that make a
            difference.
          </p>
        </div>
      </section>
    </main>
  );
}
