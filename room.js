// El cuarto: un departamento de Nueva York de noche, armado con geometría simple y luz.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { N8AOPass } from "n8ao";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const SERIF = '"Funnel Sans", sans-serif';
const DISPLAY = '"Funnel Display", sans-serif';
const MONO = '"Overpass Mono", ui-monospace, monospace';
const SANS = '"Funnel Sans", sans-serif';

// Azar con semilla: el cuarto es el mismo en cada visita.
let seed = 20261225;
const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const range = (a, b) => a + rnd() * (b - a);

function canvasTex(w, h, draw, { repeat, srgb = true } = {}) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

function speckle(base, amount, n = 9000) {
  return (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const v = rnd() < 0.5 ? 0 : 255;
      g.fillStyle = `rgba(${v},${v},${v},${rnd() * amount})`;
      g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
    }
  };
}

const mat = (color, roughness = 0.85, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });

function box(w, h, d, material, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
function rbox(w, h, d, r, material, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), material);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
function cyl(rt, rb, h, material, x = 0, y = 0, z = 0, parent, seg = 20) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}

/* ---------------- Texturas pintadas ---------------- */

function floorTexture() {
  return canvasTex(1024, 1024, (g, w, h) => {
    const rows = 8;
    for (let r = 0; r < rows; r++) {
      let x = -range(0, 400);
      while (x < w) {
        const len = range(260, 520);
        const tone = range(0, 1);
        g.fillStyle = `rgb(${58 + tone * 22},${40 + tone * 15},${27 + tone * 10})`;
        g.fillRect(x, (r * h) / rows, len, h / rows);
        for (let k = 0; k < 14; k++) { // veta
          g.strokeStyle = `rgba(20,12,6,${range(0.05, 0.18)})`;
          g.beginPath();
          const yy = (r * h) / rows + range(4, h / rows - 4);
          g.moveTo(x, yy); g.bezierCurveTo(x + len * 0.3, yy + range(-4, 4), x + len * 0.7, yy + range(-4, 4), x + len, yy);
          g.stroke();
        }
        g.fillStyle = "rgba(10,6,3,0.85)"; g.fillRect(x, (r * h) / rows, 2, h / rows);
        x += len;
      }
      g.fillStyle = "rgba(10,6,3,0.9)"; g.fillRect(0, (r * h) / rows, w, 2);
    }
  }, { repeat: [3, 3] });
}

function corkTexture() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#7a5a3a"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) {
      const t = rnd();
      g.fillStyle = t < 0.5 ? `rgba(40,24,10,${range(0.2, 0.6)})` : `rgba(200,160,110,${range(0.15, 0.45)})`;
      g.fillRect(rnd() * w, rnd() * h, range(1, 3), range(1, 3));
    }
  }, { repeat: [2, 2] });
}

function facadeTexture() {
  return canvasTex(2048, 1400, (g, w, h) => {
    const stone = g.createLinearGradient(0, 0, 0, h);
    stone.addColorStop(0, "#5f5568"); stone.addColorStop(1, "#4a4152");
    g.fillStyle = stone; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 26) { g.fillStyle = "rgba(0,0,0,0.07)"; g.fillRect(0, y, w, 2); }
    // cornisa
    g.fillStyle = "#6f6578"; g.fillRect(0, 60, w, 34);
    g.fillStyle = "#3d3545"; for (let x = 0; x < w; x += 30) g.fillRect(x, 94, 16, 18);
    g.fillStyle = "rgba(240,240,250,0.8)"; g.fillRect(0, 54, w, 7);
    const cols = 7, rows = 3, ww = 150, wh = 300;
    const pitch = w / cols;
    const lit = new Set(["1,0", "4,1", "2,2", "6,1", "0,2"]);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * pitch + (pitch - ww) / 2, y = 190 + r * 410;
        g.fillStyle = "#77708a"; g.fillRect(x - 22, y - 34, ww + 44, 28);   // dintel
        if (lit.has(`${c},${r}`)) {
          const warm = g.createLinearGradient(0, y, 0, y + wh);
          warm.addColorStop(0, "#f2c886"); warm.addColorStop(1, "#b9773a");
          g.save(); g.shadowColor = "rgba(255,190,110,0.9)"; g.shadowBlur = 40;
          g.fillStyle = warm; g.fillRect(x, y, ww, wh); g.restore();
          g.fillStyle = "rgba(120,60,30,0.55)"; g.fillRect(x, y, ww * 0.28, wh); // cortina
        } else {
          g.fillStyle = rnd() < 0.4 ? "#2c2735" : "#241f2c"; g.fillRect(x, y, ww, wh);
          g.fillStyle = "rgba(160,160,200,0.10)"; g.fillRect(x + 8, y + 8, ww * 0.4, wh * 0.45);
        }
        g.fillStyle = "#2a2430"; g.fillRect(x, y + wh / 2 - 5, ww, 10); g.fillRect(x + ww / 2 - 4, y, 8, wh);
        g.fillStyle = "#77708a"; g.fillRect(x - 14, y + wh, ww + 28, 16);
        g.fillStyle = "rgba(245,245,255,0.9)"; g.fillRect(x - 14, y + wh - 4, ww + 28, 7);
      }
    }
    // escalera de incendios
    g.strokeStyle = "#16121b"; g.lineWidth = 7;
    for (let r = 0; r < rows; r++) {
      const y = 190 + r * 410 + 310, x0 = pitch * 2.55, x1 = pitch * 4.45;
      g.fillStyle = "#16121b"; g.fillRect(x0, y, x1 - x0, 9);
      g.lineWidth = 3;
      for (let x = x0; x < x1; x += 14) { g.beginPath(); g.moveTo(x, y - 60); g.lineTo(x, y); g.stroke(); }
      g.beginPath(); g.moveTo(x0, y - 60); g.lineTo(x1, y - 60); g.stroke();
      g.lineWidth = 6;
      if (r < rows - 1) { g.beginPath(); g.moveTo(x0 + 40, y); g.lineTo(x1 - 60, y + 400); g.stroke(); }
      g.fillStyle = "rgba(245,245,255,0.85)"; g.fillRect(x0, y - 4, x1 - x0, 5);
    }
  });
}

function screenTexture(kind) {
  const W = 1024, H = kind === "tablet" ? 1400 : 620;
  return canvasTex(W, H, (g) => {
    g.fillStyle = "#0a0f1f"; g.fillRect(0, 0, W, H);
    g.fillStyle = "#121a33"; g.fillRect(0, 0, W, 40);
    const bar = g.createLinearGradient(0, 0, W, 0); bar.addColorStop(0, "#5eead4"); bar.addColorStop(1, "#a78bfa"); g.fillStyle = bar; g.fillRect(0, 40, W, 3);
    g.font = `400 22px ${MONO}`; g.fillStyle = "#5eead4";
    if (kind === "pipeline") {
      g.fillText("campaign_pipeline.py — emr-serverless", 20, 28);
      const nodes = [["oracle", "campañas"], ["pyspark", "emr serverless"], ["s3", "parquet"], ["adobe aep", "api rest"]];
      nodes.forEach(([a, b], i) => {
        const x = 40 + i * 245, y = 150;
        g.strokeStyle = "#5eead4"; g.lineWidth = 3; g.strokeRect(x, y, 190, 110);
        g.fillStyle = "rgba(94,234,212,0.10)"; g.fillRect(x, y, 190, 110);
        g.fillStyle = "#e6eef8"; g.font = `600 28px ${MONO}`; g.fillText(a, x + 16, y + 48);
        g.fillStyle = "#5eead4"; g.font = `400 20px ${MONO}`; g.fillText(b, x + 16, y + 82);
        if (i < 3) { g.beginPath(); g.moveTo(x + 192, y + 55); g.lineTo(x + 243, y + 55); g.stroke();
          g.beginPath(); g.moveTo(x + 235, y + 47); g.lineTo(x + 243, y + 55); g.lineTo(x + 235, y + 63); g.stroke(); }
      });
      g.font = `400 21px ${MONO}`;
      const log = ["23:02:11  job submitted  app=campaigns", "23:02:48  read oracle  rows=1,284,903", "23:05:30  write s3  parquet partitions=24",
        "23:06:02  validate  nulls=0  dupes=0", "23:06:41  export csv → aep  status=200", "23:06:42  done  elapsed=4m31s"];
      log.forEach((l, i) => { g.fillStyle = i === 5 ? "#e6eef8" : "#8b93d6"; g.fillText(l, 40, 340 + i * 38); });
    } else if (kind === "chart") {
      g.fillText("tiempos por ejecución (min)", 20, 28);
      g.strokeStyle = "rgba(167,139,250,0.22)"; g.lineWidth = 1;
      for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(60, 110 + i * 80); g.lineTo(W - 40, 110 + i * 80); g.stroke(); }
      const line = g.createLinearGradient(60, 0, W - 40, 0); line.addColorStop(0, "#a78bfa"); line.addColorStop(1, "#5eead4");
      g.strokeStyle = line; g.lineWidth = 4; g.beginPath();
      for (let i = 0; i <= 30; i++) {
        const x = 60 + i * ((W - 100) / 30), y = 230 + (i < 15 ? 0 : 160) + Math.sin(i * 1.7) * 22 + range(-10, 10);
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
      g.fillStyle = "#e6eef8"; g.font = `600 30px ${MONO}`; g.fillText("−50%", W - 190, 330);
      g.fillStyle = "#8b93d6"; g.font = `400 20px ${MONO}`; g.fillText("antes          ·          después", 330, 560);
    } else if (kind === "code") {
      g.fillText("~/nightbuilds", 20, 28);
      const lines = [
        ["#5eead4", "from pyspark.sql import functions as F"], ["", ""],
        ["#c4b5fd", "def limpiar(df):"], ["#e6eef8", "    return (df.dropDuplicates([\"id_cliente\"])"],
        ["#e6eef8", "              .filter(F.col(\"email\").isNotNull())"], ["#e6eef8", "              .withColumn(\"fecha\", F.to_date(\"ts\")))"],
        ["", ""], ["#8b93d6", "# pendiente: pruebas de calidad"], ["#e6eef8", "df = limpiar(spark.read.parquet(RAW))"],
        ["#e6eef8", "df.write.mode(\"overwrite\").parquet(CURATED)"]];
      g.font = `400 26px ${MONO}`;
      lines.forEach(([c, t], i) => { g.fillStyle = c || "#e6eef8"; g.fillText(t, 40, 100 + i * 46); });
    } else {
      g.fillText("dic", 20, 28);
      g.fillStyle = "#e6eef8"; g.font = `400 260px ${DISPLAY}`; g.fillText("25", 120, 460);
      g.font = `400 34px ${MONO}`; g.fillStyle = "#5eead4";
      ["nieve 80%", "-3 °C", "", "pendientes", "· data lake", "· pipeline banco"].forEach((t, i) => g.fillText(t, 120, 640 + i * 64));
    }
    // reflejo y textura de pantalla
    const sheen = g.createLinearGradient(0, 0, W, H);
    sheen.addColorStop(0, "rgba(255,255,255,0.05)"); sheen.addColorStop(0.5, "rgba(255,255,255,0)");
    g.fillStyle = sheen; g.fillRect(0, 0, W, H);
  });
}

function paperTexture(kind, photo) {
  const sizes = { clip: [512, 640], note: [400, 400], photo: [420, 520], card: [560, 360], map: [560, 420], strip: [620, 200] };
  const [W, H] = sizes[kind];
  return canvasTex(W, H, (g) => {
    const paper = kind === "note" ? "#d9c98d" : kind === "card" ? "#ece6d6" : "#e2d9c3";
    g.fillStyle = paper; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(90,70,40,${range(0.02, 0.08)})`; g.fillRect(rnd() * W, rnd() * H, 2, 2); }
    g.fillStyle = "#2a231b";
    const lines = (x, y, w, n, gap = 22, h = 6) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(42,35,27,${range(0.35, 0.6)})`; g.fillRect(x, y + i * gap, w * range(0.6, 1), h); } };
    if (kind === "clip") {
      g.font = `400 54px ${DISPLAY}`; g.fillStyle = "#1d1813";
      const head = photo.title || "";
      head.split("\n").forEach((t, i) => g.fillText(t, 34, 86 + i * 58));
      g.fillStyle = "#5a4c3c"; g.font = `400 22px ${SANS}`; g.fillText(photo.kicker || "", 36, 40);
      g.fillStyle = "rgba(60,55,50,0.5)"; g.fillRect(34, 230, W - 68, 150);
      lines(34, 410, W / 2 - 50, 9); lines(W / 2 + 10, 410, W / 2 - 44, 9);
    } else if (kind === "note") {
      g.font = `400 44px ${SERIF}`; g.fillStyle = "#2a231b";
      (photo.text || "").split("\n").forEach((t, i) => g.fillText(t, 30, 90 + i * 60));
    } else if (kind === "photo") {
      g.fillStyle = "#f1ece0"; g.fillRect(0, 0, W, H);
      if (photo.img) {
        const s = Math.max(380 / photo.img.width, 380 / photo.img.height);
        g.save(); g.beginPath(); g.rect(20, 20, W - 40, 380); g.clip();
        g.filter = "sepia(0.35) saturate(0.7) contrast(0.95)";
        g.drawImage(photo.img, 20 + (W - 40 - photo.img.width * s) / 2, 20, photo.img.width * s, photo.img.height * s);
        g.restore();
      } else { g.fillStyle = "#5b5145"; g.fillRect(20, 20, W - 40, 380); }
      g.font = `italic 400 30px ${SERIF}`; g.fillStyle = "#3a3026"; g.fillText(photo.caption || "", 30, 460);
    } else if (kind === "card") {
      g.fillStyle = "rgba(196,92,92,0.6)"; g.fillRect(0, 62, W, 2);
      for (let y = 100; y < H; y += 34) { g.fillStyle = "rgba(110,145,180,0.35)"; g.fillRect(0, y, W, 2); }
      g.font = `600 34px ${SERIF}`; g.fillStyle = "#2a231b"; g.fillText(photo.title || "", 24, 48);
      g.font = `400 26px ${SERIF}`;
      (photo.items || []).forEach((t, i) => g.fillText(t, 30, 128 + i * 34));
    } else if (kind === "map") {
      g.strokeStyle = "rgba(60,50,40,0.45)"; g.lineWidth = 3;
      for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(range(0, W), 0); g.lineTo(range(0, W), H); g.stroke(); }
      for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(0, range(0, H)); g.lineTo(W, range(0, H)); g.stroke(); }
      g.strokeStyle = "#9a3f2a"; g.lineWidth = 5; g.beginPath(); g.arc(W * 0.55, H * 0.45, 34, 0, 7); g.stroke();
      g.font = `400 30px ${SANS}`; g.fillStyle = "#2a231b"; g.fillText("Querétaro", 30, H - 30);
    } else {
      g.font = `400 40px ${DISPLAY}`; g.fillStyle = "#1d1813"; g.fillText(photo.title || "", 24, 70);
      lines(24, 110, W - 48, 3, 24, 7);
    }
  });
}

/* ---------------- La escena ---------------- */

export async function startRoom({ canvas, reduceMotion }) {
  await Promise.all([
    document.fonts.load(`400 40px ${DISPLAY}`), document.fonts.load(`400 40px ${SERIF}`),
    document.fonts.load(`italic 400 40px ${SERIF}`), document.fonts.load(`600 40px ${SERIF}`),
    document.fonts.load(`400 20px ${MONO}`), document.fonts.load(`600 20px ${MONO}`), document.fonts.load(`400 20px ${SANS}`),
  ]).catch(() => {});
  // modelos y texturas reales (Poly Haven, CC0). Si alguno falla, queda la versión simple.
  const gl = new GLTFLoader();
  const MODELS = ["lamp", "chair", "seat", "drawers", "bed", "books", "plant", "table"];
  const modelsP = Promise.all(MODELS.map((n) => gl.loadAsync(`m/${n}/${n}.gltf`).then((g) => {
    g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return g.scene;
  }).catch(() => null)));
  const tl = new THREE.TextureLoader();
  const texSet = (name, rx, ry) => Promise.all(["diff", "nor", "rough"].map((k) => tl.loadAsync(`m/tex/${name}_${k}.jpg`).then((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8;
    if (k === "diff") t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }))).catch(() => null);
  const [wallT, sideT, floorT, linenT] = await Promise.all([texSet("wall", 0.5, 0.5), texSet("wall", 2.6, 1.4), texSet("floor", 2.2, 2.2), texSet("linen", 1.4, 1.4)]);
  const [mLamp, mChair, mSeat, mDrawers, mBed, mBooks, mPlant, mTable] = await modelsP;
  const pbr = (set, color, extra = {}) => set ? new THREE.MeshStandardMaterial({ color, map: set[0], normalMap: set[1], roughnessMap: set[2], roughness: 1, normalScale: new THREE.Vector2(0.8, 0.8), ...extra }) : null;
  const place = (obj, parent, x, y, z, ry = 0, sc = 1) => { obj.position.set(x, y, z); obj.rotation.y = ry; typeof sc === "number" ? obj.scale.setScalar(sc) : obj.scale.set(...sc); parent.add(obj); return obj; };

  const photo = await new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = "assets/kevin.jpg"; });

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  RectAreaLightUniformsLib.init();

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0b0908");
  // reflejos suaves en metal, vidrio y pantallas
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.1;
  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 40);
  const pickables = [];
  const tag = (obj, spot) => { obj.traverse((o) => { if (o.isMesh) { o.userData.spot = spot; pickables.push(o); } }); };

  /* --- Paredes, piso y techo --- */
  const wallTex = canvasTex(256, 256, speckle("#7a6748", 0.08), { repeat: [6, 3] });
  const wallMat = pbr(wallT, "#a08a68") || mat("#ffffff", 0.95, { map: wallTex });
  const RW = 6.2, RH = 3.15, Z0 = -3.2;
  const wins = [{ x: -0.72, w: 1.02 }, { x: 1.3, w: 1.02 }];
  const sillY = 0.88, topY = 2.86;
  const shape = new THREE.Shape();
  shape.moveTo(-RW / 2, 0); shape.lineTo(RW / 2, 0); shape.lineTo(RW / 2, RH); shape.lineTo(-RW / 2, RH); shape.lineTo(-RW / 2, 0);
  for (const wi of wins) {
    const hole = new THREE.Path();
    hole.moveTo(wi.x - wi.w / 2, sillY); hole.lineTo(wi.x + wi.w / 2, sillY); hole.lineTo(wi.x + wi.w / 2, topY); hole.lineTo(wi.x - wi.w / 2, topY); hole.lineTo(wi.x - wi.w / 2, sillY);
    shape.holes.push(hole);
  }
  const back = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: false }), wallMat);
  back.position.z = Z0 - 0.3; back.receiveShadow = true; back.castShadow = true; scene.add(back);
  // la textura del extruido usa coordenadas en metros
  wallTex.repeat.set(0.9, 0.9);


  const sideTex = wallTex.clone(); sideTex.needsUpdate = true; sideTex.repeat.set(3, 1.6);
  const sideMat = pbr(sideT, "#a08a68") || mat("#ffffff", 0.95, { map: sideTex });
  const left = new THREE.Mesh(new THREE.PlaneGeometry(6, RH), sideMat);
  left.rotation.y = Math.PI / 2; left.position.set(-RW / 2, RH / 2, -0.2); left.receiveShadow = true; scene.add(left);
  const right = left.clone(); right.rotation.y = -Math.PI / 2; right.position.x = RW / 2; scene.add(right);
  // puerta oscura en la pared izquierda
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 2.15), new THREE.MeshBasicMaterial({ color: "#060504" }));
  door.rotation.y = Math.PI / 2; door.position.set(-RW / 2 + 0.01, 1.075, 0.55); scene.add(door);
  const trimMat = mat("#3d3328", 0.6);
  box(0.04, 2.25, 0.08, trimMat, -RW / 2 + 0.02, 1.12, 0.03, scene); box(0.04, 2.25, 0.08, trimMat, -RW / 2 + 0.02, 1.12, 1.07, scene);
  box(0.04, 0.08, 1.12, trimMat, -RW / 2 + 0.02, 2.2, 0.55, scene);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(RW, 6.2), pbr(floorT, "#8a6c52", { roughness: 0.9 }) || mat("#ffffff", 0.62, { map: floorTexture() }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -0.1); floor.receiveShadow = true; scene.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(RW, 6.2), mat("#4a3f30", 1));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, RH, -0.1); scene.add(ceil);

  // molduras: zoclo, guardasilla y cornisa
  const moldMat = mat("#5a4a36", 0.7);
  for (const [y, h, d] of [[0.07, 0.14, 0.03], [0.86, 0.04, 0.025], [RH - 0.06, 0.12, 0.06]]) {
    box(RW, h, d, moldMat, 0, y, Z0 + d / 2, scene);
    box(d, h, 6.2, moldMat, -RW / 2 + d / 2, y, -0.1, scene);
    box(d, h, 6.2, moldMat, RW / 2 - d / 2, y, -0.1, scene);
  }

  /* --- Afuera: la casa de enfrente y la nieve --- */
  const facade = new THREE.Mesh(new THREE.PlaneGeometry(9, 6.2), new THREE.MeshBasicMaterial({ map: facadeTexture(), color: "#e4dcef" }));
  facade.position.set(0.4, 1.9, -7.6); scene.add(facade);
  const street = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshBasicMaterial({ color: "#2b2733" }));
  street.position.set(0.4, -1.2, -6); street.rotation.x = -Math.PI / 2; scene.add(street);

  const N = reduceMotion ? 700 : 1600;
  const pos = new Float32Array(N * 3), size = new Float32Array(N), speed = new Float32Array(N), phase = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = range(-2.4, 3.2); pos[i * 3 + 1] = range(-0.6, 4.2); pos[i * 3 + 2] = range(-7.2, -3.6);
    size[i] = range(1.2, 3.6); speed[i] = range(0.18, 0.45); phase[i] = range(0, 6.28);
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  snowGeo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  snowGeo.setAttribute("aSpeed", new THREE.BufferAttribute(speed, 1));
  snowGeo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
  const snowMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uScale: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float aSize; attribute float aSpeed; attribute float aPhase;
      uniform float uTime; uniform float uScale;
      void main(){ vec3 p = position; p.y = mod(p.y - uTime * aSpeed + 0.6, 4.8) - 0.6;
        p.x += sin(uTime * 0.5 + aPhase) * 0.07;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * uScale * (4.0 / -mv.z); }`,
    fragmentShader: `void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.05, d);
        gl_FragColor = vec4(0.93, 0.93, 0.98, a * 0.85); }`,
  });
  scene.add(new THREE.Points(snowGeo, snowMat));

  /* --- Las ventanas --- */
  const casingMat = mat("#55595a", 0.55);
  const blindMat = new THREE.MeshStandardMaterial({ color: "#d8cdb8", roughness: 0.9, emissive: "#3b3542", emissiveIntensity: 0.3, side: THREE.DoubleSide });
  const windowGroups = [];
  wins.forEach((wi, idx) => {
    const g = new THREE.Group(); scene.add(g); windowGroups.push(g);
    const h = topY - sillY, cy = (sillY + topY) / 2, zf = Z0 + 0.015;
    box(0.11, h + 0.2, 0.04, casingMat, wi.x - wi.w / 2 - 0.05, cy, zf, g);
    box(0.11, h + 0.2, 0.04, casingMat, wi.x + wi.w / 2 + 0.05, cy, zf, g);
    box(wi.w + 0.32, 0.14, 0.05, casingMat, wi.x, topY + 0.07, zf, g);
    box(wi.w + 0.3, 0.045, 0.22, casingMat, wi.x, sillY - 0.02, Z0 + 0.06, g);
    // hojas de guillotina
    const zs = Z0 - 0.17, t = 0.05;
    const sash = (y0, y1, z) => {
      box(wi.w, t, t, casingMat, wi.x, y0 + t / 2, z, g); box(wi.w, t, t, casingMat, wi.x, y1 - t / 2, z, g);
      box(t, y1 - y0, t, casingMat, wi.x - wi.w / 2 + t / 2, (y0 + y1) / 2, z, g); box(t, y1 - y0, t, casingMat, wi.x + wi.w / 2 - t / 2, (y0 + y1) / 2, z, g);
      box(0.025, y1 - y0, 0.03, casingMat, wi.x, (y0 + y1) / 2, z, g);
    };
    const mid = sillY + h * 0.5;
    sash(sillY, mid + 0.03, zs + 0.03); sash(mid - 0.03, topY, zs - 0.03);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(wi.w, h), new THREE.MeshStandardMaterial({ color: "#9fb2c8", roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.07 }));
    glass.position.set(wi.x, cy, zs); g.add(glass);
    // persiana enrollable
    const drop = idx === 0 ? 0.36 : 0.5;
    const blind = new THREE.Mesh(new THREE.PlaneGeometry(wi.w + 0.06, drop), blindMat);
    blind.position.set(wi.x, topY - drop / 2, Z0 + 0.045); g.add(blind);
    cyl(0.03, 0.03, wi.w + 0.1, casingMat, wi.x, topY + 0.01, Z0 + 0.06, g).rotation.z = Math.PI / 2;
    const hem = cyl(0.012, 0.012, wi.w + 0.06, mat("#b8ab90", 0.6), wi.x, topY - drop, Z0 + 0.05, g); hem.rotation.z = Math.PI / 2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.004, 8, 20), mat("#b8ab90", 0.5));
    ring.position.set(wi.x, topY - drop - 0.03, Z0 + 0.05); g.add(ring);
    // luz fría que entra
    const wl = new THREE.RectAreaLight("#9fa3ea", 1.6, wi.w, h * 0.7);
    wl.position.set(wi.x, sillY + h * 0.38, Z0 + 0.02); wl.lookAt(wi.x, sillY + h * 0.2, 0); scene.add(wl);
    // radiador
    for (let k = 0; k < 13; k++) rbox(0.045, 0.55, 0.13, 0.015, mat("#a39b8a", 0.55), wi.x - 0.39 + k * 0.065, 0.42, Z0 + 0.12, scene);
    tag(g, "ventana");
  });

  /* --- Repisa entre ventanas --- */
  const woodDark = mat("#3a2a1c", 0.6);
  const shelfX = 0.25;
  for (const y of [1.95, 2.45]) {
    box(0.82, 0.03, 0.24, woodDark, shelfX, y, Z0 + 0.12, scene);
    if (mBooks) {
      const set = mBooks.clone(); set.children.forEach((b, i) => { if (y > 2 ? i > 14 : i > 16) b.visible = false; if (rnd() < 0.15) b.position.y += 0.0; });
      place(set, scene, shelfX - 0.33 + (y > 2 ? 0.08 : 0), y + 0.015, Z0 + 0.2, 0, [1, y > 2 ? 0.95 : 1.05, 1.1]);
      continue;
    }
    let x = shelfX - 0.36;
    while (x < shelfX + 0.34) {
      const w = range(0.025, 0.06), h = range(0.16, 0.27);
      const tones = ["#5b3428", "#2e3a48", "#6e5a3c", "#2b3528", "#7a6a55", "#40302a"];
      const b = box(w, h, range(0.14, 0.19), mat(tones[Math.floor(rnd() * tones.length)], 0.8), x + w / 2, y + 0.015 + h / 2, Z0 + 0.12, scene);
      if (rnd() < 0.15) b.rotation.z = 0.25;
      x += w + 0.004;
      if (rnd() < 0.12) x += 0.08;
    }
  }
  box(0.9, 0.18, 0.05, woodDark, shelfX, 2.72, Z0 + 0.04, scene);
  // tira LED bajo la repisa: violeta hacia el escritorio
  const ledMat = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
  box(0.78, 0.008, 0.012, ledMat("#b9a6ff"), shelfX, 1.93, Z0 + 0.2, scene);
  const shelfLed = new THREE.RectAreaLight("#8b5cf6", 5, 0.78, 0.18);
  shelfLed.position.set(shelfX, 1.925, Z0 + 0.2); shelfLed.lookAt(shelfX, 0, Z0 + 0.35); scene.add(shelfLed);

  /* --- El escritorio --- */
  const woodT = await Promise.all(["diff", "nor_gl", "arm"].map((k) => tl.loadAsync(`m/table/${k}.jpg`).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.2, 1); if (k === "diff") t.colorSpace = THREE.SRGBColorSpace; return t; }))).catch(() => null);
  const deskMat = woodT ? new THREE.MeshStandardMaterial({ color: "#a07a5a", map: woodT[0], normalMap: woodT[1], roughnessMap: woodT[2], roughness: 1 }) : mat("#5d3f27", 0.55);
  const desk = new THREE.Group(); scene.add(desk);
  const dz = Z0 + 0.48;
  box(2.5, 0.045, 0.78, deskMat, 0.2, 0.76, dz, desk);
  for (const [x, z] of [[-1.0, dz - 0.33], [1.4, dz - 0.33], [-1.0, dz + 0.33], [1.4, dz + 0.33]]) box(0.05, 0.74, 0.05, deskMat, x, 0.37, z, desk);
  box(0.42, 0.55, 0.6, deskMat, 1.15, 0.45, dz, desk);
  // teclado, ratón, papeles, taza
  rbox(0.44, 0.02, 0.14, 0.006, mat("#1b1b1d", 0.5), 0.15, 0.795, dz + 0.18, desk);
  rbox(0.06, 0.02, 0.1, 0.01, mat("#1b1b1d", 0.5), 0.47, 0.795, dz + 0.2, desk);
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.29), mat("#e6dfcf", 0.95));
    p.rotation.x = -Math.PI / 2; p.rotation.z = range(-0.4, 0.4); p.position.set(0.85 + range(-0.08, 0.08), 0.784 + i * 0.001, dz + range(-0.05, 0.2)); p.receiveShadow = true; desk.add(p);
  }
  cyl(0.04, 0.036, 0.095, mat("#e9e2d3", 0.4), 0.62, 0.83, dz + 0.05, desk);
  const tray = cyl(0.11, 0.1, 0.02, mat("#cfc8b9", 0.4), -0.55, 0.79, dz + 0.22, desk);
  // tira LED detrás del escritorio: baña la pared de turquesa a violeta
  const strip = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.01, 0.012), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  { const pos = strip.geometry.attributes.position, cols = [], a = new THREE.Color("#5eead4"), b = new THREE.Color("#a78bfa"), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) { c.copy(a).lerp(b, (pos.getX(i) + 1.15) / 2.3); cols.push(c.r, c.g, c.b); }
    strip.geometry.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); }
  strip.position.set(0.2, 0.79, Z0 + 0.1); desk.add(strip);
  for (const [x, col] of [[-0.45, "#3fd6c2"], [0.85, "#8b6cf6"]]) {
    const wash = new THREE.RectAreaLight(col, 4, 1.15, 0.3);
    wash.position.set(x, 0.8, Z0 + 0.08); wash.lookAt(x, 1.9, Z0 - 0.6); scene.add(wash);
    // y bajo el tablero, un charco de luz en el piso
    const under = new THREE.RectAreaLight(col, 5, 1.15, 0.45);
    under.position.set(x, 0.725, dz + 0.3); under.lookAt(x, 0, dz + 0.55); scene.add(under);
  }
  const lip = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.006, 0.006), strip.material); lip.geometry.setAttribute("color", strip.geometry.attributes.color.clone());
  lip.position.set(0.2, 0.733, dz + 0.37); desk.add(lip);
  // pantallas
  const monitors = new THREE.Group(); scene.add(monitors);
  const screens = [
    { kind: "pipeline", w: 0.64, h: 0.38, x: -0.22, y: 1.16, ry: 0.14 },
    { kind: "chart", w: 0.7, h: 0.42, x: 0.62, y: 1.18, ry: -0.12 },
  ];
  const bezel = mat("#141416", 0.45);
  for (const s of screens) {
    const g = new THREE.Group(); g.position.set(s.x, s.y, dz - 0.2); g.rotation.y = s.ry; monitors.add(g);
    rbox(s.w + 0.03, s.h + 0.03, 0.03, 0.008, bezel, 0, 0, -0.016, g);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffffff", emissiveMap: screenTexture(s.kind), emissiveIntensity: 1.25, roughness: 0.3 }));
    scr.position.z = 0.0005; g.add(scr);
    cyl(0.018, 0.018, s.y - 0.79, bezel, 0, -(s.y - 0.79) / 2, -0.05, g);
    box(0.22, 0.012, 0.16, bezel, 0, -(s.y - 0.785), -0.05, g);
    const rl = new THREE.RectAreaLight(s.kind === "chart" ? "#9d8cff" : "#5fe0d0", 5.5, s.w, s.h);
    rl.position.set(0, 0, 0.02); rl.lookAt(0, -0.2, 3); g.add(rl);
  }
  // laptop
  const lap = new THREE.Group(); lap.position.set(-0.92, 0.783, dz + 0.02); lap.rotation.y = 0.35; monitors.add(lap);
  box(0.36, 0.015, 0.25, mat("#2a2a2d", 0.4), 0, 0, 0, lap);
  const lid = new THREE.Group(); lid.position.set(0, 0.008, -0.125); lid.rotation.x = -0.32; lap.add(lid);
  box(0.36, 0.23, 0.01, mat("#2a2a2d", 0.4), 0, 0.115, 0, lid);
  const lscr = new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.2), new THREE.MeshStandardMaterial({ color: "#000", emissive: "#fff", emissiveMap: screenTexture("code"), emissiveIntensity: 1.15 }));
  lscr.position.set(0, 0.115, 0.0055); lid.add(lscr);
  const ll = new THREE.RectAreaLight("#5fe0d0", 3, 0.33, 0.2); ll.position.set(0, 0.115, 0.02); ll.lookAt(0, 0, 3); lid.add(ll);
  // tableta en brazo
  const tab = new THREE.Group(); tab.position.set(-0.62, 1.08, dz - 0.12); tab.rotation.y = 0.25; monitors.add(tab);
  rbox(0.19, 0.27, 0.012, 0.01, bezel, 0, 0, -0.007, tab);
  const tscr = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.245), new THREE.MeshStandardMaterial({ color: "#000", emissive: "#fff", emissiveMap: screenTexture("tablet"), emissiveIntensity: 1.1 }));
  tscr.position.z = 0.0005; tab.add(tscr);
  cyl(0.008, 0.008, 0.3, mat("#8a8a8e", 0.3, { metalness: 0.8 }), 0, -0.29, -0.02, tab);
  tag(monitors, "monitor");

  // lámpara de brazo
  const lampMat = mat("#d9d4c8", 0.4);
  const lampG = new THREE.Group(); lampG.position.set(1.02, 0.78, dz - 0.26); lampG.rotation.y = 0.5; scene.add(lampG);
  if (mLamp) { place(mLamp, scene, 1.1, 0.782, dz - 0.22, -2.2, 0.95); lampG.visible = false; }
  cyl(0.07, 0.08, 0.025, lampMat, 0, 0.012, 0, lampG);
  const a1 = cyl(0.008, 0.008, 0.48, lampMat, 0.06, 0.24, 0.02, lampG); a1.rotation.z = -0.25;
  const a2 = cyl(0.008, 0.008, 0.42, lampMat, 0.2, 0.55, 0.1, lampG); a2.rotation.z = 1.1; a2.rotation.x = -0.3;
  const head = cyl(0.025, 0.07, 0.12, lampMat, 0.36, 0.5, 0.22, lampG); head.rotation.z = 0.5;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 12), new THREE.MeshBasicMaterial({ color: "#fff1d6" }));
  bulb.position.set(0.39, 0.45, 0.23); lampG.add(bulb);
  const spot = new THREE.SpotLight("#ffe3bd", 9, 3.2, 0.75, 0.85, 2);
  lampG.updateMatrixWorld(); spot.position.copy(lampG.localToWorld(new THREE.Vector3(0.39, 0.43, 0.23))); spot.target.position.copy(lampG.localToWorld(new THREE.Vector3(0.55, 0, 0.35)));
  spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0008; spot.shadow.radius = 5; spot.shadow.blurSamples = 12;
  if (mLamp) {
    // la luz sale de la pantalla del modelo: el punto más lejano de la base
    mLamp.updateMatrixWorld(true);
    const base = mLamp.position, v = new THREE.Vector3(), tip = new THREE.Vector3(); let far = -1;
    mLamp.traverse((o) => {
      if (!o.isMesh) return;
      const pos = o.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += 3) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        const d = Math.hypot(v.x - base.x, v.z - base.z) + (v.y - base.y) * 0.3;
        if (d > far) { far = d; tip.copy(v); }
      }
    });
    const dir = new THREE.Vector3(tip.x - base.x, 0, tip.z - base.z).normalize();
    spot.position.copy(tip).addScaledVector(dir, -0.04).setY(tip.y - 0.05);
    spot.target.position.copy(tip).addScaledVector(dir, 0.12).setY(0.78);
    bulb.scale.setScalar(0.7); bulb.position.copy(spot.position).setY(spot.position.y + 0.015); scene.add(bulb);
  }
  scene.add(spot, spot.target);

  // silla vacía, de espaldas
  const fabric = mat("#1d1c1f", 0.9);
  const chair = new THREE.Group(); chair.position.set(0.18, 0, dz + 0.78); chair.rotation.y = 0.12; scene.add(chair);
  rbox(0.5, 0.08, 0.48, 0.03, fabric, 0, 0.5, 0, chair);
  rbox(0.47, 0.6, 0.07, 0.03, fabric, 0, 0.9, 0.24, chair);
  cyl(0.025, 0.025, 0.42, mat("#2b2b2e", 0.4, { metalness: 0.6 }), 0, 0.27, 0, chair);
  for (let k = 0; k < 5; k++) { const leg = box(0.34, 0.03, 0.04, mat("#232326", 0.5), 0, 0.06, 0, chair); leg.rotation.y = (k / 5) * Math.PI * 2; leg.translateX(0.15); }
  for (const s of [-1, 1]) box(0.04, 0.22, 0.04, fabric, s * 0.26, 0.64, 0.05, chair);
  if (mSeat) { chair.visible = false; place(mSeat, scene, 0.18, 0, dz + 0.72, Math.PI + 0.12, 1.05); }

  // banco de trabajo a la izquierda, con un armazón de aluminio
  const metal = mat("#8d8f93", 0.35, { metalness: 0.7 });
  const benchY = mTable ? 0.8 : 0.88;
  if (mTable) place(mTable, scene, -2.25, 0, Z0 + 0.6, 0, [0.9, 1, 0.9]);
  else {
    box(0.9, 0.04, 0.6, deskMat, -2.25, 0.86, Z0 + 0.6, scene);
    for (const [x, z] of [[-2.65, Z0 + 0.35], [-1.85, Z0 + 0.35], [-2.65, Z0 + 0.85], [-1.85, Z0 + 0.85]]) box(0.04, 0.86, 0.04, deskMat, x, 0.43, z, scene);
  }
  const rig = new THREE.Group(); rig.position.set(-2.25, benchY, Z0 + 0.55); scene.add(rig);
  for (const [x, z] of [[-0.18, -0.15], [0.18, -0.15], [-0.18, 0.15], [0.18, 0.15]]) box(0.03, 0.9, 0.03, metal, x, 0.45, z, rig);
  for (const y of [0.3, 0.62, 0.9]) { box(0.39, 0.03, 0.03, metal, 0, y, -0.15, rig); box(0.39, 0.03, 0.03, metal, 0, y, 0.15, rig); box(0.03, 0.03, 0.33, metal, -0.18, y, 0, rig); box(0.03, 0.03, 0.33, metal, 0.18, y, 0, rig); }
  box(0.22, 0.14, 0.16, mat("#2c2c30", 0.5), 0, 0.42, 0, rig);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), new THREE.MeshBasicMaterial({ color: "#5eead4" }));
  led.position.set(0.06, 0.45, 0.085); rig.add(led);
  for (let i = 0; i < 5; i++) rbox(range(0.08, 0.2), range(0.04, 0.1), range(0.08, 0.16), 0.01, mat(["#2a2d33", "#6b3a2c", "#c8c2b5"][i % 3], 0.6), -2.5 + i * 0.12, benchY + 0.04, Z0 + 0.78, scene);

  if (mPlant) place(mPlant, scene, -1.42, 0.1, Z0 + 0.42, 0.6, 0.75);

  /* --- La cómoda terracota y la máquina de coser --- */
  const terra = mat("#7b3c2a", 0.5);
  const dresser = new THREE.Group(); dresser.position.set(2.45, 0, Z0 + 0.32); scene.add(dresser);
  if (mDrawers) {
    mDrawers.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.set("#d98a6a"); } });
    place(mDrawers, dresser, 0, 0, 0.02, 0, [0.66, 0.96, 0.64]);
  } else {
  box(1.1, 1.0, 0.56, terra, 0, 0.55, 0, dresser);
  for (let k = 0; k < 3; k++) {
    box(1.04, 0.005, 0.01, mat("#3a1a10", 0.6), 0, 0.38 + k * 0.29, 0.285, dresser);
    for (const s of [-1, 1]) { const kn = cyl(0.012, 0.012, 0.02, mat("#c9a05a", 0.3, { metalness: 0.8 }), s * 0.3, 0.24 + k * 0.29, 0.29, dresser); kn.rotation.x = Math.PI / 2; }
  }
  box(0.08, 0.05, 0.5, terra, -0.5, 0.03, 0, dresser); box(0.08, 0.05, 0.5, terra, 0.5, 0.03, 0, dresser);
  }
  const cream = mat("#d6c59a", 0.45);
  const sew = new THREE.Group(); sew.position.set(-0.05, 1.05, 0); dresser.add(sew);
  rbox(0.5, 0.07, 0.24, 0.02, cream, 0, 0.035, 0, sew);
  rbox(0.1, 0.24, 0.16, 0.03, cream, 0.18, 0.18, 0, sew);
  rbox(0.42, 0.1, 0.15, 0.04, cream, 0.0, 0.31, 0, sew);
  rbox(0.07, 0.16, 0.12, 0.02, cream, -0.18, 0.2, 0, sew);
  const wheel = cyl(0.07, 0.07, 0.03, mat("#8d8f93", 0.3, { metalness: 0.7 }), 0.26, 0.24, 0, sew); wheel.rotation.z = Math.PI / 2;
  for (let i = 0; i < 3; i++) box(0.24, 0.035, 0.17, mat(["#2f3a48", "#d7cfbd", "#5b3428"][i], 0.8), 0.33, 1.07 + i * 0.036, -0.08, dresser);

  /* --- El corcho --- */
  const board = new THREE.Group(); board.position.set(2.1, 2.08, Z0 + 0.02); scene.add(board);
  box(1.42, 1.08, 0.03, mat("#3a2a1c", 0.6), 0, 0, 0, board);
  const cork = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.98), mat("#ffffff", 0.95, { map: corkTexture() }));
  cork.position.z = 0.016; cork.receiveShadow = true; board.add(cork);
  const papers = [
    ["clip", 0.26, 0.32, { title: "Maestría\nen Big Data", kicker: "UNIR · 2026–2028" }],
    ["photo", 0.17, 0.21, { img: photo, caption: "Querétaro" }],
    ["card", 0.3, 0.19, { title: "Por terminar", items: ["data lake", "pipeline del banco", "lakehouse con Spark", "RAG local"] }],
    ["note", 0.13, 0.13, { text: "iTEP\nB2" }],
    ["map", 0.26, 0.2, {}],
    ["strip", 0.3, 0.1, { title: "Data Science · MIU" }],
    ["clip", 0.21, 0.26, { title: "Terrazas\nde Madrid", kicker: "2,999 locales" }],
    ["note", 0.12, 0.12, { text: "AWS\nGlue" }],
    ["strip", 0.26, 0.085, { title: "Santander" }],
    ["clip", 0.18, 0.23, { title: "PySpark", kicker: "EMR Serverless" }],
    ["note", 0.11, 0.11, { text: "−50%" }],
    ["card", 0.24, 0.15, { title: "Ingeniería", items: ["de Software", "2021 – 2025"] }],
  ];
  const slots = [[-0.48, 0.24], [-0.2, 0.28], [0.12, 0.27], [0.44, 0.3], [-0.45, -0.18], [-0.14, -0.02], [0.17, -0.12], [0.47, 0.03],
    [-0.12, -0.36], [0.46, -0.27], [-0.32, 0.02], [0.2, -0.38]];
  papers.forEach(([kind, w, h, data], i) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat("#ffffff", 0.95, { map: paperTexture(kind, data) }));
    const [x, y] = slots[i];
    p.position.set(x + range(-0.03, 0.03), y + range(-0.02, 0.02), 0.02 + i * 0.0015);
    p.rotation.z = range(-0.12, 0.12); p.castShadow = true; p.receiveShadow = true; board.add(p);
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 10), mat(i % 3 ? "#9a3f2a" : "#d8d2c4", 0.3));
    pin.position.set(p.position.x, p.position.y + h / 2 - 0.02, 0.035 + i * 0.0015); pin.castShadow = true; board.add(pin);
  });
  // hilo entre dos recortes
  const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.62, 4), mat("#a33a2a", 0.6));
  thread.position.set(-0.05, 0.03, 0.04); thread.rotation.z = 1.25; board.add(thread);
  tag(board, "corcho");

  /* --- La cama deshecha --- */
  const bed = new THREE.Group(); bed.position.set(2.15, 0, 0.35); scene.add(bed);
  if (mBed) place(mBed, bed, 0, 0, 0, Math.PI, [1.72, 1, 1.07]);
  else box(1.55, 0.32, 2.1, mat("#2f241b", 0.7), 0, 0.16, 0, bed);
  const linen = (c) => pbr(linenT, c) || mat(c, 0.95);
  rbox(1.5, 0.2, 2.02, 0.06, linen("#b7b0a2"), 0, 0.42, 0, bed);
  rbox(0.62, 0.14, 0.36, 0.06, linen("#c4bdaf"), -0.33, 0.58, -0.78, bed);
  rbox(0.62, 0.14, 0.36, 0.06, linen("#bbb4a6"), 0.36, 0.6, -0.74, bed);
  const blanketGeo = new THREE.PlaneGeometry(1.75, 1.7, 48, 48);
  const bp = blanketGeo.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i), y = bp.getY(i);
    let zz = Math.sin(x * 6.1 + y * 2.3) * 0.03 + Math.sin(y * 9.0 - x * 3.0) * 0.022 + Math.cos(x * 13 + y * 7) * 0.008;
    const edge = Math.max(Math.abs(x) - 0.72, 0);
    zz -= edge * edge * 9;
    if (y < -0.75) zz -= (-0.75 - y) * 2.4;
    bp.setZ(i, zz + 0.06 * Math.exp(-((x - 0.2) ** 2 + (y - 0.1) ** 2) * 4));
  }
  blanketGeo.computeVertexNormals();
  const blanket = new THREE.Mesh(blanketGeo, linen("#8f979c") || mat("#9aa0a3", 0.95));
  blanket.material.side = THREE.DoubleSide;
  blanket.rotation.x = -Math.PI / 2; blanket.position.set(0, 0.54, 0.18); blanket.castShadow = true; blanket.receiveShadow = true; bed.add(blanket);
  rbox(0.4, 0.26, 0.26, 0.1, mat("#1c1c1e", 0.85), 0.25, 0.68, -0.25, bed).rotation.y = 0.4;
  const plate = cyl(0.12, 0.1, 0.015, mat("#eee9df", 0.35), -0.42, 0.6, -0.15, bed);
  for (let i = 0; i < 6; i++) { const s = box(0.04, 0.012, 0.025, mat("#b0412c", 0.5), plate.position.x + range(-0.06, 0.06), 0.615, plate.position.z + range(-0.06, 0.06), bed); s.rotation.y = range(0, 3); }

  /* --- Sillón en primer plano --- */
  const leather = mat("#5a4434", 0.75);
  const arm = new THREE.Group(); arm.position.set(-2.35, 0, 1.55); arm.rotation.y = 0.5; scene.add(arm);
  rbox(0.9, 0.42, 0.85, 0.12, leather, 0, 0.3, 0, arm);
  rbox(0.9, 0.7, 0.22, 0.1, leather, 0, 0.75, 0.33, arm);
  rbox(0.2, 0.55, 0.85, 0.09, leather, -0.4, 0.55, 0, arm); rbox(0.2, 0.55, 0.85, 0.09, leather, 0.4, 0.55, 0, arm);
  if (mChair) { arm.clear(); place(mChair, arm, 0, 0, 0, Math.PI, 0.95); }

  /* --- El aplique de latón: la única luz cálida del cuarto --- */
  const brass = mat("#a57c3e", 0.35, { metalness: 0.85 });
  const sc = new THREE.Group(); sc.position.set(-RW / 2 + 0.01, 1.95, -2.15); sc.rotation.y = Math.PI / 2; scene.add(sc);
  cyl(0.045, 0.045, 0.015, brass, 0, 0, 0.008, sc).rotation.x = Math.PI / 2;
  const sArm = cyl(0.009, 0.009, 0.2, brass, 0, 0.04, 0.09, sc); sArm.rotation.x = 1.1;
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.13, 28, 1, true),
    new THREE.MeshStandardMaterial({ color: "#f6e2b4", emissive: "#ffd79a", emissiveIntensity: 1.6, roughness: 0.9, side: THREE.DoubleSide }));
  shade.position.set(0, 0.16, 0.17); sc.add(shade);
  const sconceLight = new THREE.PointLight("#ffb571", 3.4, 0, 2);
  sconceLight.position.set(-RW / 2 + 0.25, 2.05, -2.15);
  sconceLight.castShadow = true; sconceLight.shadow.mapSize.set(1024, 1024); sconceLight.shadow.bias = -0.0015; sconceLight.shadow.radius = 7; sconceLight.shadow.blurSamples = 16;
  scene.add(sconceLight);
  // un poco de luz de pasillo por la puerta
  const hall = new THREE.PointLight("#ff9f5c", 0.8, 3, 2); hall.position.set(-RW / 2 + 0.4, 1.4, 0.6); scene.add(hall);

  scene.add(new THREE.HemisphereLight("#2c2f66", "#1a120b", 0.32));
  const bounce = new THREE.PointLight("#ffc98f", 1.4, 0, 2); bounce.position.set(0.2, 2.35, -0.6); scene.add(bounce);
  const corkFill = new THREE.PointLight("#ffd2a0", 0.9, 4, 2); corkFill.position.set(1.9, 2.7, -1.7); scene.add(corkFill);

  /* --- Cámara y encuadres --- */
  const shots = {
    overview: { pos: new THREE.Vector3(0.32, 1.5, 2.05), look: new THREE.Vector3(0.32, 1.48, -3.2), hfov: 74 },
    monitor: { pos: new THREE.Vector3(0.18, 1.36, -0.9), look: new THREE.Vector3(0.18, 1.08, Z0), hfov: 72 },
    corcho: { pos: new THREE.Vector3(1.95, 2.05, -0.95), look: new THREE.Vector3(2.1, 2.1, Z0), hfov: 52 },
    ventana: { pos: new THREE.Vector3(-0.55, 1.55, -1.2), look: new THREE.Vector3(-0.75, 1.75, -4.5), hfov: 66 },
  };
  shots.todo = shots.overview;
  const cur = { pos: shots.overview.pos.clone(), look: shots.overview.look.clone(), hfov: shots.overview.hfov };
  let from = null, to = shots.overview, tStart = 0, tDur = 1;
  const view = { ox: 0, oy: 0, tox: 0, toy: 0 };

  /* --- Postproceso: el color de película --- */
  const composer = new EffectComposer(renderer);
  // oclusión ambiental: la sombra de contacto en rincones y bajo los muebles
  const ao = new N8AOPass(scene, camera, canvas.clientWidth || 800, canvas.clientHeight || 600);
  ao.configuration.aoRadius = 0.55; ao.configuration.distanceFalloff = 0.35; ao.configuration.intensity = 3.2;
  ao.configuration.aoSamples = 16; ao.configuration.denoiseSamples = 8; ao.configuration.denoiseRadius = 10;
  ao.configuration.halfRes = true; ao.configuration.gammaCorrection = false;
  composer.addPass(ao);
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.42, 0.55, 0.78);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime; uniform vec2 uRes; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec3 c = texture2D(tDiffuse, vUv).rgb;
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(l), c, 0.8);
        c = c * 0.93 + vec3(0.032, 0.029, 0.026);
        c += (1.0 - l) * vec3(-0.006, 0.003, 0.012) + l * vec3(0.018, 0.006, -0.014);
        vec2 d = vUv - 0.5; d.x *= uRes.x / uRes.y;
        c *= 1.0 - smoothstep(0.42, 1.15, length(d)) * 0.6;
        c += (hash(vUv * uRes + fract(uTime) * 100.0) - 0.5) * 0.028;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  composer.addPass(grade);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    grade.uniforms.uRes.value.set(w, h);
    snowMat.uniforms.uScale.value = renderer.getPixelRatio() * (h / 900);
    camera.aspect = w / h;
  }
  window.addEventListener("resize", resize);
  resize();

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const mouse = new THREE.Vector2(0, 0), ndc = new THREE.Vector2(9, 9);
  const ray = new THREE.Raycaster();
  let hovered = null, onHover = () => {}, onPick = () => {}, current = "overview", running = true, raf = 0;

  canvas.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
    ndc.copy(mouse);
  });
  canvas.addEventListener("pointerleave", () => { ndc.set(9, 9); });
  canvas.addEventListener("click", () => { if (hovered) onPick(hovered); });

  function frame(now) {
    const t = now / 1000;
    if (from) {
      const k = Math.min(1, (now - tStart) / tDur), e = ease(k);
      cur.pos.lerpVectors(from.pos, to.pos, e); cur.look.lerpVectors(from.look, to.look, e); cur.hfov = from.hfov + (to.hfov - from.hfov) * e;
      if (k >= 1) from = null;
    }
    // en vertical, el cuarto sube para dejar abajo el título
    const baseOy = current === "overview" && camera.aspect < 0.8 ? canvas.clientHeight * 0.17 : 0;
    view.ox += (view.tox - view.ox) * 0.08; view.oy += ((current === "overview" ? baseOy : view.toy) - view.oy) * 0.08;
    const drift = reduceMotion ? 0 : 1;
    camera.position.copy(cur.pos);
    if (current === "overview") {
      camera.position.x += (mouse.x * 0.12 + Math.sin(t * 0.17) * 0.02) * drift;
      camera.position.y += (mouse.y * 0.05 + Math.sin(t * 0.23) * 0.012) * drift;
    }
    camera.lookAt(cur.look);
    const vfov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(cur.hfov) / 2) / camera.aspect));
    camera.fov = THREE.MathUtils.clamp(vfov, 30, 82);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (Math.abs(view.ox) > 0.5 || Math.abs(view.oy) > 0.5) camera.setViewOffset(w, h, view.ox, view.oy, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();

    // pasar el cursor
    let spot = null;
    if (current === "overview" && ndc.x < 2) {
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(pickables, false)[0];
      spot = hit ? hit.object.userData.spot : null;
    }
    if (spot !== hovered) { hovered = spot; canvas.style.cursor = spot ? "pointer" : ""; onHover(spot); }

    snowMat.uniforms.uTime.value = reduceMotion ? 3 : t;
    grade.uniforms.uTime.value = reduceMotion ? 0 : t;
    shade.material.emissiveIntensity = 1.6 + (reduceMotion ? 0 : Math.sin(t * 13.0) * 0.015);
    composer.render();
    if (running) raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  document.addEventListener("visibilitychange", () => {
    running = !document.hidden;
    cancelAnimationFrame(raf);
    if (running) raf = requestAnimationFrame(frame);
  });

  return {
    focus(name, offset = { x: 0, y: 0 }) {
      current = name === "todo" ? "todo" : name;
      from = { pos: cur.pos.clone(), look: cur.look.clone(), hfov: cur.hfov };
      to = shots[name] || shots.overview; tStart = performance.now(); tDur = reduceMotion ? 1 : 1400;
      view.tox = offset.x; view.toy = offset.y;
      if (name === "overview") current = "overview";
    },
    set onHover(fn) { onHover = fn; },
    set onPick(fn) { onPick = fn; },
  };
}
