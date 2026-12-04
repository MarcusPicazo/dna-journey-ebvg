const RADIUS = 4.2;
const HEIGHT = 140;
// Proporciones aproximadas del ADN-B: paso de hélice (3.4 nm) ≈ 1.7 × diámetro (2 nm).
// Con RADIUS 4.2 (diámetro 8.4) y HEIGHT 140, 10 vueltas dan un paso de 14 ≈ 1.67 × diámetro.
const TWISTS = 10;
// ~10.5 pares de bases por vuelta en el ADN-B.
const BP_PER_TURN = 10.5;
// Separación angular entre las dos hebras: crea un surco menor (arco corto)
// y un surco mayor (arco largo). Valor ilustrativo.
const OFFSET = Math.PI * 0.75;
const SCROLL_MAX = 1000;

let scene,
  camera,
  renderer,
  dnaGroup,
  currentPoi = null;
let markers = [];
let isInspecting = false;
let isTransitioning = false;
let appStarted = false;
let scrollY = 0;
let targetScrollY = 0;
let autoSpinTime = 0;

// Fuentes: ver docs/FUENTES.md (verificar cada URL).
const pointsData = [
  {
    id: 1,
    ratio: 0.88,
    strand: 3,
    title: "Surco Mayor",
    text: "Es la hendidura más ancha de la doble hélice (ADN-B). Ahí los bordes de las bases quedan más expuestos, por eso muchas proteínas que regulan genes, como los factores de transcripción, reconocen la secuencia desde este surco.",
    fact: "DIM: ~2.2 nm entre fosfatos (ADN-B, valor aproximado)",
    source: { label: "NCBI Bookshelf · Alberts, MBoC", url: "https://www.ncbi.nlm.nih.gov/books/NBK26821/" },
    camOffset: { x: 6, y: 0, z: 8 },
  },
  {
    id: 2,
    ratio: 0.75,
    strand: 0,
    title: "Bases Nitrogenadas",
    text: "El ADN guarda la información en una secuencia de cuatro bases: adenina (A), timina (T), citosina (C) y guanina (G). Entre hebras se emparejan A–T (2 puentes de hidrógeno) y C–G (3). Es un código de 4 letras, no binario: compararlo con el código de las computadoras es solo una analogía.",
    fact: "ADN-B: ~0.34 nm entre pares de bases · ~10.5 pares por vuelta",
    source: { label: "NHGRI · Base Pair", url: "https://www.genome.gov/genetics-glossary/Base-Pair" },
    camOffset: { x: 5, y: 0, z: 7 },
  },
  {
    id: 3,
    ratio: 0.62,
    strand: 2,
    title: "Surco Menor",
    text: "Es la hendidura más estrecha de la hélice. Algunas proteínas y moléculas pequeñas se unen aquí; por ejemplo, los antibióticos netropsina y distamicina se unen al surco menor en regiones ricas en A–T.",
    fact: "DIM: ~1.2 nm entre fosfatos (ADN-B, valor aproximado)",
    source: { label: "NCBI Bookshelf · Berg, Biochemistry", url: "https://www.ncbi.nlm.nih.gov/books/NBK22594/" },
    camOffset: { x: -6, y: 0, z: 8 },
  },
  {
    id: 4,
    ratio: 0.4,
    strand: 1,
    title: "Esqueleto Azúcar-Fosfato",
    text: "Cada hebra alterna un azúcar (desoxirribosa) y un fosfato, unidos por enlaces fosfodiéster, y queda en el exterior de la hélice. Es hidrofílico y tiene carga negativa; los iones positivos del medio (como Na⁺ y Mg²⁺) neutralizan en parte la repulsión entre las dos hebras.",
    fact: "ENLACE: fosfodiéster entre el carbono 3′ y el 5′ de azúcares vecinos",
    source: { label: "NHGRI · Phosphate Backbone", url: "https://www.genome.gov/genetics-glossary/Phosphate-Backbone" },
    camOffset: { x: 7, y: 0, z: 8 },
  },
  {
    id: 5,
    ratio: 0.035,
    strand: 1,
    title: "Extremo 3′ OH",
    text: "El extremo de la hebra donde queda libre el grupo hidroxilo (–OH) del carbono 3′ del azúcar. La ADN polimerasa solo puede añadir nucleótidos a ese 3′-OH, por eso la síntesis avanza de 5′ a 3′. Las dos hebras son antiparalelas: frente a este extremo 3′ está el extremo 5′ de la otra hebra.",
    fact: "DIRECCIÓN: síntesis 5′ → 3′ · hebras antiparalelas",
    source: { label: "NCBI Bookshelf · Lodish, MCB", url: "https://www.ncbi.nlm.nih.gov/books/NBK21514/" },
    camOffset: { x: 5, y: 0, z: 8 },
  },
];

// Hélice DERECHA (como el ADN-B): al subir en +Y el ángulo gira en sentido
// antihorario visto desde arriba, por eso z = -sin(θ).
function helixPoint(angle, y) {
  return new THREE.Vector3(
    Math.cos(angle) * RADIUS,
    y,
    -Math.sin(angle) * RADIUS
  );
}

// Progreso de scroll en el que la cámara mira la altura de un punto de interés.
// La cámara está en y = 55 - p·130 y mira a (su y) - 10, así que p = (45 - y) / 130.
function scrollForPoi(poi) {
  const y = (poi.ratio - 0.5) * HEIGHT;
  const progress = (45 - y) / 130;
  return Math.max(0, Math.min(1, progress)) * SCROLL_MAX;
}

function createGlowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.3, "rgba(255,255,255,0.4)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

function init() {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(
    40,
    window.innerWidth / window.innerHeight,
    0.1,
    2000
  );
  camera.position.set(0, 400, 600);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  document
    .getElementById("canvas-container")
    .appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0xffffff, 0.05));
  const pLight = new THREE.PointLight(0xc27b46, 6, 180);
  pLight.position.set(40, 50, 40);
  scene.add(pLight);

  dnaGroup = new THREE.Group();
  buildDNA();
  scene.add(dnaGroup);

  buildEnvironment();

  window.addEventListener("resize", onResize);
  window.addEventListener("wheel", onWheel, { passive: false });
  setupTouch();
  setupKeyboard();
  setupNavButtons();

  animate();
}

function buildDNA() {
  const atomGeom = new THREE.SphereGeometry(0.22, 10, 10);
  const copperMat = new THREE.MeshPhongMaterial({
    color: 0xc27b46,
    shininess: 80,
  });
  const cianMat = new THREE.MeshPhongMaterial({
    color: 0x2a4e59,
    opacity: 0.6,
    transparent: true,
  });
  const glowTex = createGlowTexture();
  // Todas las barras tienen la misma longitud (cuerda fija entre hebras).
  const rungGeom = new THREE.CylinderGeometry(
    0.045,
    0.045,
    2 * RADIUS * Math.sin(OFFSET / 2)
  );

  const rungs = Math.round(TWISTS * BP_PER_TURN);
  for (let i = 0; i <= rungs; i++) {
    const r = i / rungs;
    const angle = r * Math.PI * 2 * TWISTS;
    const y = (r - 0.5) * HEIGHT;

    const p1 = helixPoint(angle, y);
    const p2 = helixPoint(angle + OFFSET, y);

    const a1 = new THREE.Mesh(atomGeom, copperMat);
    a1.position.copy(p1);
    dnaGroup.add(a1);

    const a2 = new THREE.Mesh(atomGeom, copperMat);
    a2.position.copy(p2);
    dnaGroup.add(a2);

    const cylinder = new THREE.Mesh(rungGeom, cianMat);
    cylinder.position.lerpVectors(p1, p2, 0.5);
    cylinder.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      p2.clone().sub(p1).normalize()
    );
    dnaGroup.add(cylinder);
  }

  pointsData.forEach((poi) => {
    const angle = poi.ratio * Math.PI * 2 * TWISTS;
    const y = (poi.ratio - 0.5) * HEIGHT;
    let pos;
    if (poi.strand === 0)
      // Centro de un par de bases
      pos = new THREE.Vector3().lerpVectors(
        helixPoint(angle, y),
        helixPoint(angle + OFFSET, y),
        0.5
      );
    else if (poi.strand === 1)
      // Sobre el esqueleto de la hebra 1
      pos = helixPoint(angle, y);
    else if (poi.strand === 2)
      // Centro del arco corto: surco menor
      pos = helixPoint(angle + OFFSET * 0.5, y);
    else
      // Centro del arco largo: surco mayor
      pos = helixPoint(angle + Math.PI + OFFSET * 0.5, y);

    poi.worldPos = pos;
    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    marker.position.copy(pos);
    dnaGroup.add(marker);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        transparent: true,
        opacity: 0.4,
        blending: THREE.AdditiveBlending,
      })
    );
    halo.scale.set(4, 4, 1);
    marker.add(halo);
    markers.push({ mesh: marker, halo: halo });
  });

  createInterfaceNodes();
}

function buildEnvironment() {
  const count = 3000;
  const pos = [];
  for (let i = 0; i < count; i++) {
    pos.push(
      (Math.random() - 0.5) * 400,
      (Math.random() - 0.5) * 400,
      (Math.random() - 0.5) * 400
    );
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const p = new THREE.Points(
    geom,
    new THREE.PointsMaterial({
      size: 0.05,
      color: 0xffffff,
      transparent: true,
      opacity: 0.1,
    })
  );
  scene.add(p);
}

function createInterfaceNodes() {
  const container = document.getElementById("nodes-container");
  pointsData.forEach((poi) => {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "dna-node";
    el.setAttribute("aria-label", `Ver: ${poi.title}`);
    el.innerHTML = `<div class="scanner-ring"></div>`;
    el.onclick = (e) => {
      e.stopPropagation();
      inspectPOI(poi);
    };
    container.appendChild(el);
    poi.element = el;
  });
}

function getExpectedRotation() {
  const progress = scrollY / SCROLL_MAX;
  return progress * Math.PI * 10 + autoSpinTime;
}

function inspectPOI(poi) {
  if (isTransitioning) return;
  isTransitioning = true;
  isInspecting = true;
  currentPoi = poi;

  // Calculamos posición exacta del mundo
  const targetWorldPos = poi.worldPos
    .clone()
    .applyMatrix4(dnaGroup.matrixWorld);
  // En pantallas angostas (vertical) la cámara se aleja para dar contexto.
  const k = window.innerWidth < window.innerHeight ? 2 : 1;
  const camPos = new THREE.Vector3(
    targetWorldPos.x + poi.camOffset.x * k,
    targetWorldPos.y + poi.camOffset.y * k,
    targetWorldPos.z + poi.camOffset.z * k
  );

  document.getElementById("info-popup").classList.remove("active");

  const tl = gsap.timeline({
    onComplete: () => {
      isTransitioning = false;
      const pop = document.getElementById("info-popup");
      pop.scrollTop = 0;
      pop.classList.add("active");
      document.getElementById("card-close").focus({ preventScroll: true });
    },
  });

  // Zoom directo y centrado
  tl.to(camera.position, {
    x: camPos.x,
    y: camPos.y,
    z: camPos.z,
    duration: 1.5,
    ease: "power3.inOut",
  });
  tl.to(
    dnaGroup.rotation,
    {
      y: dnaGroup.rotation.y + Math.PI * 1.5,
      duration: 1.5,
      ease: "power3.inOut",
    },
    0
  );

  document.getElementById("card-title").innerText = poi.title;
  document.getElementById("card-text").innerText = poi.text;
  document.getElementById("card-fact").innerText = poi.fact;
  const src = document.getElementById("card-source");
  src.textContent = poi.source.label;
  src.href = poi.source.url;
}

function closeInspector() {
  if (isTransitioning) return;
  isTransitioning = true;
  document.getElementById("info-popup").classList.remove("active");

  const progress = scrollY / SCROLL_MAX;
  const targetY = 55 - progress * 130;
  const targetZ = 80 + Math.sin(progress * 4) * 12;
  const targetRot = getExpectedRotation();

  const tl = gsap.timeline({
    onComplete: () => {
      isInspecting = false;
      isTransitioning = false;
    },
  });

  tl.to(camera.position, {
    x: 0,
    y: targetY,
    z: targetZ,
    duration: 1.4,
    ease: "expo.inOut",
  });

  const currentRot = dnaGroup.rotation.y;
  const diff = targetRot - currentRot;
  const normalizedDiff = Math.atan2(Math.sin(diff), Math.cos(diff));

  tl.to(
    dnaGroup.rotation,
    {
      y: currentRot + normalizedDiff,
      duration: 1.4,
      ease: "expo.inOut",
    },
    0
  );
}

function setScrollTarget(value) {
  targetScrollY = Math.max(0, Math.min(value, SCROLL_MAX));
}

function canNavigate() {
  return appStarted && !isInspecting && !isTransitioning;
}

function isInsidePopup(target) {
  return !!(target && target.closest && target.closest("#info-popup"));
}

function onWheel(e) {
  // Dejar que el popup haga scroll interno
  if (isInsidePopup(e.target)) return;
  if (isInspecting || isTransitioning) return;
  e.preventDefault();
  setScrollTarget(targetScrollY + e.deltaY * 0.2);
}

// --- Navegación táctil (deslizar) ---
function setupTouch() {
  const TOUCH_FACTOR = 0.6;
  let lastX = null;
  let lastY = null;
  let startX = 0;
  let startY = 0;
  let startTime = 0;

  // Deslizar vertical u horizontal: se usa el eje dominante
  const dominant = (dx, dy) => (Math.abs(dy) >= Math.abs(dx) ? dy : dx);

  window.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length !== 1 || isInsidePopup(e.target)) {
        lastY = null;
        return;
      }
      lastX = startX = e.touches[0].clientX;
      lastY = startY = e.touches[0].clientY;
      startTime = performance.now();
    },
    { passive: true }
  );

  window.addEventListener(
    "touchmove",
    (e) => {
      if (lastY === null || isInsidePopup(e.target)) return;
      e.preventDefault(); // evita pull-to-refresh y rebote del navegador
      const x = e.touches[0].clientX;
      const y = e.touches[0].clientY;
      if (canNavigate()) {
        setScrollTarget(targetScrollY + dominant(lastX - x, lastY - y) * TOUCH_FACTOR);
      }
      lastX = x;
      lastY = y;
    },
    { passive: false }
  );

  window.addEventListener(
    "touchend",
    (e) => {
      if (lastY === null) return;
      lastY = null;
      if (!canNavigate()) return;
      // Deslizamiento rápido: pequeño impulso extra
      const t = e.changedTouches[0];
      const d = dominant(startX - t.clientX, startY - t.clientY);
      if (performance.now() - startTime < 250 && Math.abs(d) > 30) {
        setScrollTarget(targetScrollY + d * TOUCH_FACTOR * 0.75);
      }
    },
    { passive: true }
  );
}

// --- Paradas: inicio, cada punto de interés y final, en orden de recorrido ---
function getStops() {
  const stops = [0, ...pointsData.map(scrollForPoi), SCROLL_MAX].map(Math.round);
  return [...new Set(stops)].sort((a, b) => a - b);
}

function goToStop(direction) {
  if (!canNavigate()) return;
  const EPS = 5;
  const stops = getStops();
  const next =
    direction > 0
      ? stops.find((s) => s > targetScrollY + EPS)
      : [...stops].reverse().find((s) => s < targetScrollY - EPS);
  setScrollTarget(next === undefined ? (direction > 0 ? SCROLL_MAX : 0) : next);
}

function updateNavButtons() {
  const prev = document.getElementById("nav-prev");
  const next = document.getElementById("nav-next");
  const off = isInspecting || isTransitioning;
  prev.disabled = off || targetScrollY <= 5;
  next.disabled = off || targetScrollY >= SCROLL_MAX - 5;
}

function setupNavButtons() {
  document.getElementById("nav-prev").addEventListener("click", () => goToStop(-1));
  document.getElementById("nav-next").addEventListener("click", () => goToStop(1));
}

// --- Teclado ---
function setupKeyboard() {
  window.addEventListener("keydown", (e) => {
    if (!appStarted) return;
    if (e.key === "Escape") {
      if (isInspecting) closeInspector();
      return;
    }
    if (isInspecting) return;
    const actions = {
      ArrowDown: () => goToStop(1),
      ArrowRight: () => goToStop(1),
      PageDown: () => goToStop(1),
      ArrowUp: () => goToStop(-1),
      ArrowLeft: () => goToStop(-1),
      PageUp: () => goToStop(-1),
      Home: () => canNavigate() && setScrollTarget(0),
      End: () => canNavigate() && setScrollTarget(SCROLL_MAX),
    };
    if (actions[e.key]) {
      e.preventDefault();
      actions[e.key]();
    }
  });
}

function updateScrollPosition() {
  if (isInspecting || isTransitioning) return;

  const progress = scrollY / SCROLL_MAX;
  const targetY = 55 - progress * 130;
  const targetZ = 80 + Math.sin(progress * 4) * 12;

  camera.position.y += (targetY - camera.position.y) * 0.08;
  camera.position.z += (targetZ - camera.position.z) * 0.08;
  camera.lookAt(0, camera.position.y - 10, 0);

  const expectedRot = getExpectedRotation();
  dnaGroup.rotation.y += (expectedRot - dnaGroup.rotation.y) * 0.08;

  document.getElementById("val-x").innerText =
    (progress * 100).toFixed(0) + "%";
  document.getElementById("val-y").innerText = targetY.toFixed(1);
  document.getElementById("scroll-fill").style.width =
    progress * 100 + "%";
}

function animate() {
  requestAnimationFrame(animate);
  const time = Date.now() * 0.001;

  if (!isInspecting && !isTransitioning) {
    autoSpinTime += 0.003;
    scrollY += (targetScrollY - scrollY) * 0.05;
    dnaGroup.position.y = Math.sin(time * 1.6) * 0.45;
    updateScrollPosition();
  }

  markers.forEach((m, i) => {
    const pulse = Math.sin(time * 3 + i) * 0.5 + 0.5;
    m.halo.scale.setScalar(3.5 + pulse * 2.5);
    m.halo.material.opacity = 0.1 + pulse * 0.25;
  });

  pointsData.forEach((poi) => {
    const v = poi.worldPos.clone().applyMatrix4(dnaGroup.matrixWorld);
    v.project(camera);
    const x = (v.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-(v.y * 0.5) + 0.5) * window.innerHeight;

    if (v.z < 1) {
      poi.element.style.display = "flex";
      poi.element.style.left = `${x}px`;
      poi.element.style.top = `${y}px`;

      if (isInspecting && currentPoi === poi) {
        positionPopup(x, y);

        // Mirada clavada al punto de interés
        const wp = poi.worldPos
          .clone()
          .applyMatrix4(dnaGroup.matrixWorld);
        camera.lookAt(wp);
      }
      const dist = camera.position.distanceTo(v);
      poi.element.style.opacity = isInspecting
        ? currentPoi === poi
          ? 1
          : 0
        : Math.max(0, 1 - dist / 85);
    } else {
      poi.element.style.display = "none";
    }
  });

  updateNavButtons();
  renderer.render(scene, camera);
}

const mobileQuery = window.matchMedia("(max-width: 640px)");

// Coloca el popup junto al punto sin salirse nunca de la pantalla.
// En celular el CSS lo convierte en hoja inferior y aquí no se toca.
function positionPopup(x, y) {
  const pop = document.getElementById("info-popup");
  if (mobileQuery.matches) {
    pop.style.left = "";
    pop.style.top = "";
    return;
  }
  const M = 16;
  const w = pop.offsetWidth;
  const h = pop.offsetHeight;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const isRightSide = x > vw * 0.5;
  // Ajuste lateral para no tapar el ADN centrado
  let left = isRightSide ? x - w - 60 : x + 60;
  let top = y - h / 2;
  left = Math.max(M, Math.min(left, vw - w - M));
  top = Math.max(M, Math.min(top, vh - h - M));
  pop.style.left = `${left}px`;
  pop.style.top = `${top}px`;
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function startApp() {
  const tl = gsap.timeline({
    onComplete: () => {
      appStarted = true;
    },
  });
  tl.to("#start-content", {
    scale: 35,
    opacity: 0,
    duration: 2.2,
    ease: "power4.in",
  });
  tl.to(
    camera.position,
    { y: 55, z: 80, duration: 2.2, ease: "expo.inOut" },
    0.2
  );
  tl.to(
    "#start-screen",
    {
      opacity: 0,
      duration: 1.5,
      ease: "power2.inOut",
      onComplete: () => {
        document.getElementById("start-screen").style.display = "none";
        gsap.to(["#hud", "#scroll-tracker", "#nav-controls"], {
          opacity: 1,
          duration: 1.5,
        });
      },
    },
    1.2
  );
}

window.onload = init;