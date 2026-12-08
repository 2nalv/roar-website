const SVG_NS = "http://www.w3.org/2000/svg";

// ===== Settings: change only these two values to move the road =====
// Negative = the road starts higher, positive = lower (in pixels).
const START_OFFSET = -190;
// Negative = the road ends higher above the footer (in pixels).
const END_OFFSET = -10;

// ===== Look and feel =====
const COLORS = {
  shoulder: "#00331c",
  asphalt: "#2a323d",
  centerLine: "#f5c542",
  paint: "#eef2f6", // crosswalk and stop line
  signRed: "#e07a86",
};
const ROAD_WIDTH = { desktop: 60, mobile: 34 };
const MOBILE_MAX_WIDTH = 640;
const SHOULDER_EXTRA = 8; // total extra width of the dark edge around the asphalt
const PX_PER_SEGMENT = 420; // one bend (and one crosswalk) per this much page height
const CAR_LANE_OFFSET = 0.2; // how far right of the center line the car drives (× road width)
const SIGN_DISTANCE = 28; // gap between the road edge and the signs
const RANDOM_SEED = 42; // same seed = same road shape on every reload

// ===== Graphics =====
const CAR_SVG = `<svg width="44" height="24" viewBox="0 0 44 24">
  <rect x="2" y="4" width="40" height="16" rx="6" fill="#e63946"/>
  <rect x="10" y="7" width="9" height="10" rx="2" fill="#a8dadc"/>
  <rect x="24" y="7" width="10" height="10" rx="2" fill="#a8dadc"/>
  <rect x="38" y="7" width="3" height="4" rx="1" fill="#ffd166"/>
  <circle cx="11" cy="21" r="3" fill="#111"/>
  <circle cx="33" cy="21" r="3" fill="#111"/>
</svg>`;

const sign = (shapes: string) => `<svg viewBox="0 0 100 100">${shapes}</svg>`;

const speedLimit = (kmh: number) =>
  sign(`
  <circle cx="50" cy="50" r="46" fill="#ffffff" stroke="${COLORS.signRed}" stroke-width="9"/>
  <text x="50" y="63" font-family="Arial, sans-serif" font-weight="700" font-size="40" fill="#333" text-anchor="middle">${kmh}</text>`);

const SIGN_PEDESTRIAN = sign(`
  <polygon points="50,6 96,88 4,88" fill="#ffe08a" stroke="${COLORS.signRed}" stroke-width="6" stroke-linejoin="round"/>
  <circle cx="50" cy="40" r="6" fill="#333"/>
  <path d="M50 48 L50 66 M50 54 L41 62 M50 54 L59 60 M50 66 L43 78 M50 66 L57 78" stroke="#333" stroke-width="4" stroke-linecap="round" fill="none"/>`);

const SIGN_STOP = sign(`
  <polygon points="30,3 70,3 97,30 97,70 70,97 30,97 3,70 3,30" fill="${COLORS.signRed}" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"/>
  <text x="50" y="58" font-family="Arial, sans-serif" font-weight="700" font-size="20" fill="#ffffff" text-anchor="middle">STOP</text>`);

const SIGN_YIELD = sign(`
  <polygon points="4,8 96,8 50,93" fill="#ffffff" stroke="${COLORS.signRed}" stroke-width="10" stroke-linejoin="round"/>`);

const SIGN_PARKING = sign(`
  <rect x="3" y="3" width="94" height="94" rx="6" fill="#7fa6d9"/>
  <text x="50" y="72" font-family="Arial, sans-serif" font-weight="700" font-size="60" fill="#ffffff" text-anchor="middle">P</text>`);

// One of these is placed after every bend, in this order.
const SIGN_CYCLE = [SIGN_STOP, SIGN_YIELD, speedLimit(20), SIGN_PARKING, speedLimit(30)];

// ===== Helpers =====
interface Point {
  x: number;
  y: number;
}

interface PathPoint extends Point {
  angle: number; // direction of travel, in radians
}

const toDegrees = (rad: number) => (rad * 180) / Math.PI;

function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number> = {},
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
  return node;
}

// Seeded random numbers, so the road looks the same on every reload.
function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

// Right-hand side of the direction of travel (cars drive on the right).
function rightNormal(angle: number): Point {
  return { x: -Math.sin(angle), y: Math.cos(angle) };
}

export function initRoad(): void {
  const found = document.getElementById("road");
  if (!found) return;
  const layer: HTMLElement = found;

  // ----- Elements (created once, updated on every build) -----
  const shoulder = svgEl("path", { fill: "none", stroke: COLORS.shoulder, "stroke-linecap": "round" });
  const asphalt = svgEl("path", { fill: "none", stroke: COLORS.asphalt, "stroke-linecap": "round" });
  const centerLine = svgEl("path", {
    fill: "none",
    stroke: COLORS.centerLine,
    "stroke-width": 3,
    "stroke-dasharray": "22 18",
  });
  const markings = svgEl("g");
  const svg = svgEl("svg", { class: "road-svg" });
  svg.append(shoulder, asphalt, centerLine, markings);

  const car = document.createElement("div");
  car.className = "car";
  car.innerHTML = CAR_SVG;

  layer.append(svg, car);

  // ----- Layout state (refreshed by build) -----
  let pageWidth = 0;
  let pageHeight = 0;
  let roadWidth: number = ROAD_WIDTH.desktop;
  let roadLength = 1;
  let roadTop = 0;
  let roadBottom = 1;
  let signs: HTMLElement[] = [];

  // ----- Geometry -----
  function pointAt(distance: number): PathPoint {
    const d = Math.min(Math.max(distance, 0), roadLength);
    const p = asphalt.getPointAtLength(d);
    const before = asphalt.getPointAtLength(Math.max(0, d - 2));
    const after = asphalt.getPointAtLength(Math.min(roadLength, d + 2));
    return { x: p.x, y: p.y, angle: Math.atan2(after.y - before.y, after.x - before.x) };
  }

  // The road runs from just under the hero logo to just above the footer (page coordinates).
  function measureRoad(): void {
    const start = document.getElementById("road-start");
    const footer = document.querySelector<HTMLElement>(".footer");
    const scrollY = window.scrollY;

    roadTop = start ? start.getBoundingClientRect().top + scrollY + START_OFFSET : 0;
    roadBottom = footer
      ? footer.getBoundingClientRect().bottom + scrollY + END_OFFSET
      : pageHeight - 20;

    if (roadBottom - roadTop < 200) roadBottom = roadTop + 200;
  }

  // A smooth curve through points that zig-zag down the page.
  function buildPathData(segments: number): string {
    const rand = seededRandom(RANDOM_SEED);
    const segmentHeight = (roadBottom - roadTop) / segments;
    const minX = roadWidth;
    const maxX = pageWidth - roadWidth;
    const centerX = pageWidth * 0.5;

    // Starts with a short straight piece, directly under the logo.
    const lead = Math.min(120, segmentHeight * 0.3);
    const points: Point[] = [
      { x: centerX, y: roadTop },
      { x: centerX, y: roadTop + lead },
    ];

    for (let i = 1; i < segments; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const amplitude = 0.1 + rand() * 0.3;
      points.push({
        x: Math.min(maxX, Math.max(minX, pageWidth * (0.5 + side * amplitude))),
        y: roadTop + segmentHeight * i + (rand() - 0.5) * segmentHeight * 0.3,
      });
    }
    points.push({ x: centerX, y: roadBottom });

    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[Math.max(0, i - 1)];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[Math.min(points.length - 1, i + 2)];
      const tension = 0.3 + rand() * 1.0;
      const c1x = p1.x + ((p2.x - p0.x) / 6) * tension;
      const c1y = p1.y + ((p2.y - p0.y) / 6) * tension;
      const c2x = p2.x - ((p3.x - p1.x) / 6) * tension;
      const c2y = p2.y - ((p3.y - p1.y) / 6) * tension;
      d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
    }
    return d;
  }

  // ----- Road markings -----
  // A group positioned on the road and rotated to follow its direction.
  function markingAt(pt: PathPoint, ...shapes: SVGElement[]): SVGGElement {
    const g = svgEl("g", {
      transform: `translate(${pt.x} ${pt.y}) rotate(${toDegrees(pt.angle)})`,
    });
    g.append(...shapes);
    return g;
  }

  // A rectangle that spans the full width of the road.
  function acrossRoad(x: number, width: number, fill: string, y = -roadWidth / 2, height = roadWidth) {
    return svgEl("rect", { x, y, width, height, fill });
  }

  function stopLine(pt: PathPoint): SVGGElement {
    return markingAt(pt, acrossRoad(-4, 8, COLORS.paint));
  }

  // Asphalt-colored background (hides the dashed line) plus white stripes.
  function crosswalk(pt: PathPoint): SVGGElement {
    const stripes = 6;
    const span = roadWidth * 0.8;
    const stripeHeight = (span / stripes) * 0.6;
    const bars: SVGElement[] = [];
    for (let i = 0; i < stripes; i++) {
      const y = -span / 2 + (i * span) / stripes + (span / stripes) * 0.2;
      bars.push(acrossRoad(-7, 14, COLORS.paint, y, stripeHeight));
    }
    return markingAt(pt, acrossRoad(-16, 32, COLORS.asphalt), ...bars);
  }

  function addSign(pt: PathPoint, svgMarkup: string): void {
    const side = rightNormal(pt.angle);
    const distance = roadWidth / 2 + SIGN_DISTANCE;
    const node = document.createElement("div");
    node.className = "road-sign";
    node.innerHTML = svgMarkup;
    node.style.left = `${pt.x + side.x * distance}px`;
    node.style.top = `${pt.y + side.y * distance}px`;
    layer.append(node);
    signs.push(node);
  }

  function drawMarkingsAndSigns(segments: number): void {
    markings.replaceChildren();
    for (const s of signs) s.remove();
    signs = [];

    for (let k = 0; k < segments; k++) {
      const crossAt = (roadLength * (k + 0.5)) / segments;

      // Crosswalks only where the road is straight.
      const turn = Math.abs(pointAt(crossAt + 25).angle - pointAt(crossAt - 25).angle);
      const isStraight = Math.min(turn, 2 * Math.PI - turn) < 0.12;

      if (isStraight) {
        markings.append(stopLine(pointAt(crossAt - 18)), crosswalk(pointAt(crossAt)));
        addSign(pointAt(crossAt - 50), SIGN_PEDESTRIAN);
      }
      addSign(pointAt((roadLength * (k + 0.8)) / segments), SIGN_CYCLE[k % SIGN_CYCLE.length]);
    }
  }

  // ----- Car -----
  // Scroll progress: the car is at the start when the road begins
  // and reaches the end of the road at the bottom of the page.
  function moveCar(): void {
    const viewHeight = window.innerHeight;
    const viewMiddle = window.scrollY + viewHeight * 0.5;
    const lastMiddle = pageHeight - viewHeight * 0.5;
    const range = lastMiddle - roadTop;
    const progress = range > 0 ? Math.min(Math.max((viewMiddle - roadTop) / range, 0), 1) : 0;

    const p = pointAt(roadLength * progress);
    const side = rightNormal(p.angle);
    const x = p.x + side.x * roadWidth * CAR_LANE_OFFSET;
    const y = p.y + side.y * roadWidth * CAR_LANE_OFFSET;
    car.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${toDegrees(p.angle)}deg)`;
  }

  // ----- Build everything (on load and on resize) -----
  function build(): void {
    pageWidth = document.documentElement.clientWidth;
    pageHeight = document.documentElement.scrollHeight;
    roadWidth = pageWidth < MOBILE_MAX_WIDTH ? ROAD_WIDTH.mobile : ROAD_WIDTH.desktop;

    measureRoad();

    layer.style.height = `${pageHeight}px`;
    svg.setAttribute("width", String(pageWidth));
    svg.setAttribute("height", String(pageHeight));
    svg.setAttribute("viewBox", `0 0 ${pageWidth} ${pageHeight}`);

    const segments = Math.max(4, Math.round((roadBottom - roadTop) / PX_PER_SEGMENT));
    const d = buildPathData(segments);
    for (const path of [shoulder, asphalt, centerLine]) path.setAttribute("d", d);
    shoulder.setAttribute("stroke-width", String(roadWidth + SHOULDER_EXTRA));
    asphalt.setAttribute("stroke-width", String(roadWidth));
    roadLength = asphalt.getTotalLength();

    drawMarkingsAndSigns(segments);
    moveCar();
  }

  // ----- Events -----
  let scrollPending = false;
  window.addEventListener(
    "scroll",
    () => {
      if (scrollPending) return;
      scrollPending = true;
      requestAnimationFrame(() => {
        moveCar();
        scrollPending = false;
      });
    },
    { passive: true },
  );

  let resizeTimer: number | undefined;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(build, 150);
  });

  // Rebuild once everything (logo, photos) has loaded, because that changes the page height.
  window.addEventListener("load", build);

  build();
}
