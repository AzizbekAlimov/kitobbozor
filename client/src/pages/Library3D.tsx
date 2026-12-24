import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { ArrowLeft, BookOpen, ChevronLeft, ChevronRight, Headphones, MessageCircle, Mic, Move3d, Sparkles, VolumeX, X } from "lucide-react";
import { Link } from "wouter";
import { useI18n } from "@/i18n";

type Wing = { id: string; label: string; subtitle: string; color: string; position: [number, number, number] };
type Inspectable = THREE.Object3D & { userData: { title?: string; wing?: string; shelf?: string } };

const wings: Wing[] = [
  { id: "atrium", label: "Grand Atrium", subtitle: "Welcome hall", color: "#c98463", position: [0, 0, 0] },
  { id: "fiction", label: "Fiction Wing", subtitle: "Stories and novels", color: "#6f8e7e", position: [-15, 0, -2] },
  { id: "nonfiction", label: "Knowledge Wing", subtitle: "Ideas and essays", color: "#c59a65", position: [15, 0, -2] },
  { id: "lounge", label: "Reading Lounges", subtitle: "Quiet corners", color: "#947a70", position: [0, 0, -17] },
  { id: "vault", label: "Rare Books Vault", subtitle: "The special collection", color: "#826b49", position: [0, 0, 17] },
];

const copyByLanguage = {
  uz: {
    back: "Booklane’ga qaytish", title: "Tirik 3D kutubxona", eyebrow: "Kitoblar orasida sayr qiling", subtitle: "Grand Atrium, janr qanotlari, o‘qish lounge’lari va Rare Books Vault bo‘ylab o‘zingizga mos tezlikda yuring.", controls: "WASD / strelkalar · sichqoncha bilan qarash · touch pad", inspect: "Kitobni ko‘rish", close: "Yopish", selected: "Tanlangan joy", social: "Kutubxona ijtimoiy qatlami", text: "Matn kanallari", voice: "Proximity voice", unavailable: "Provider sozlanishi kutilmoqda", quality: "Grafika sifati", high: "High", balanced: "Balanced", mobile: "Mobile", start: "Boshlash", voiceHint: "LiveKit/WSS endpoint ulanganda push-to-talk yoqiladi.", avatar: "Avatar studio", avatarHint: "Realistik rig va clothing manifest keyingi asset bosqichida ulanadi.", book: "Kitob", shelf: "Javon", wing: "Qanot", room: "Xona", empty: "Javonni tanlang", loading: "Kutubxona ochilmoqda…",
  },
  ru: {
    back: "Назад в Booklane", title: "Живая 3D библиотека", eyebrow: "Прогуляйтесь среди книг", subtitle: "Исследуйте Grand Atrium, жанровые крылья, читальные лаунжи и Rare Books Vault в удобном темпе.", controls: "WASD / стрелки · взгляд мышью · touch pad", inspect: "Открыть книгу", close: "Закрыть", selected: "Выбранное место", social: "Социальный слой библиотеки", text: "Текстовые каналы", voice: "Proximity voice", unavailable: "Ожидается настройка провайдера", quality: "Качество графики", high: "High", balanced: "Balanced", mobile: "Mobile", start: "Начать", voiceHint: "Push-to-talk включится после подключения LiveKit/WSS endpoint.", avatar: "Студия аватара", avatarHint: "Реалистичный риг и clothing manifest подключаются на следующем asset-этапе.", book: "Книга", shelf: "Полка", wing: "Крыло", room: "Комната", empty: "Выберите полку", loading: "Библиотека загружается…",
  },
  en: {
    back: "Back to Booklane", title: "The living 3D Library", eyebrow: "Walk between the books", subtitle: "Explore the Grand Atrium, genre wings, reading lounges, and Rare Books Vault at your own pace.", controls: "WASD / arrows · mouse look · touch pad", inspect: "Inspect book", close: "Close", selected: "Selected place", social: "Library social layer", text: "Text channels", voice: "Proximity voice", unavailable: "Provider setup required", quality: "Graphics quality", high: "High", balanced: "Balanced", mobile: "Mobile", start: "Enter", voiceHint: "Push-to-talk activates after a LiveKit/WSS endpoint is configured.", avatar: "Avatar studio", avatarHint: "Realistic rig and clothing manifest connect in the next asset phase.", book: "Book", shelf: "Shelf", wing: "Wing", room: "Room", empty: "Select a shelf", loading: "Opening the library…",
  },
} as const;

function makeLabel(text: string, color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.fillStyle = "rgba(20, 33, 29, .82)";
  context.roundRect(6, 18, 500, 90, 22);
  context.fill();
  context.fillStyle = color;
  context.font = "700 32px Inter, sans-serif";
  context.fillText(text, 28, 75);
  const texture = new THREE.CanvasTexture(canvas);
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(4.4, 1.1, 1);
  return sprite;
}

function createShelf(wing: Wing, shelfIndex: number, parent: THREE.Group) {
  const shelf = new THREE.Group();
  shelf.position.set(wing.position[0] + (shelfIndex - 1.5) * 3.1, 1.65, wing.position[2] + (wing.id === "vault" ? -1 : 0));
  shelf.rotation.y = wing.id === "fiction" ? Math.PI / 2 : wing.id === "nonfiction" ? -Math.PI / 2 : 0;
  const wood = new THREE.MeshStandardMaterial({ color: "#4b3a2e", roughness: 0.72, metalness: 0.03 });
  const plank = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.14, 0.6), wood);
  for (let row = 0; row < 4; row += 1) {
    const shelfBoard = plank.clone();
    shelfBoard.position.y = row * 1.1;
    shelf.add(shelfBoard);
    const books = 6 + ((shelfIndex + row) % 3);
    for (let bookIndex = 0; bookIndex < books; bookIndex += 1) {
      const height = 0.55 + ((bookIndex * 13 + row * 7 + shelfIndex) % 4) * 0.08;
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(0.25, height, 0.42),
        new THREE.MeshStandardMaterial({ color: ["#c97d61", "#6f8f81", "#d0ae75", "#8a6c68"][bookIndex % 4], roughness: 0.8 }),
      ) as Inspectable;
      book.position.set(-1.05 + bookIndex * 0.35, row * 1.1 + height / 2 + 0.1, 0);
      book.userData = { title: `${wing.label} · ${row + 1}-${bookIndex + 1}`, wing: wing.label, shelf: `A-${shelfIndex + 1}` };
      shelf.add(book);
    }
  }
  parent.add(shelf);
}

function buildLibrary(scene: THREE.Scene, lowQuality: boolean) {
  const root = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.CircleGeometry(31, lowQuality ? 32 : 64), new THREE.MeshStandardMaterial({ color: "#283a32", roughness: 0.94 }));
  floor.rotation.x = -Math.PI / 2;
  root.add(floor);
  const tile = new THREE.Mesh(new THREE.CircleGeometry(9, 48), new THREE.MeshStandardMaterial({ color: "#766349", roughness: 0.8 }));
  tile.rotation.x = -Math.PI / 2;
  tile.position.y = 0.01;
  root.add(tile);
  const wallMaterial = new THREE.MeshStandardMaterial({ color: "#43594d", roughness: 0.82, metalness: 0.02 });
  const archMaterial = new THREE.MeshStandardMaterial({ color: "#b98d63", roughness: 0.66 });
  const pillarGeometry = new THREE.CylinderGeometry(0.55, 0.72, 5.4, lowQuality ? 8 : 16);
  for (const [x, z] of [[-7, -7], [7, -7], [-7, 7], [7, 7]] as const) {
    const pillar = new THREE.Mesh(pillarGeometry, archMaterial);
    pillar.position.set(x, 2.7, z);
    root.add(pillar);
  }
  for (const wing of wings) {
    if (wing.id !== "atrium") {
      const room = new THREE.Mesh(new THREE.BoxGeometry(9, 0.35, 2.2), wallMaterial);
      room.position.set(wing.position[0], 4.7, wing.position[2]);
      root.add(room);
    }
    const label = makeLabel(wing.label, wing.color);
    if (label) {
      label.position.set(wing.position[0], 5.8, wing.position[2]);
      root.add(label);
    }
    if (wing.id !== "lounge") for (let i = 0; i < 4; i += 1) createShelf(wing, i, root);
  }
  const tableMaterial = new THREE.MeshStandardMaterial({ color: "#77553d", roughness: 0.75 });
  for (let i = 0; i < 3; i += 1) {
    const table = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.2, 0.18, 24), tableMaterial);
    table.position.set(-3 + i * 3, 0.95, 0);
    root.add(table);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.8, 12), tableMaterial);
    leg.position.set(-3 + i * 3, 0.1, 0);
    root.add(leg);
  }
  const vault = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.32, 12, 64, Math.PI), new THREE.MeshStandardMaterial({ color: "#d3aa70", roughness: 0.48, metalness: 0.08 }));
  vault.position.set(0, 4.2, 17);
  vault.rotation.z = Math.PI;
  root.add(vault);
  scene.add(root);
  return root;
}

export default function Library3D() {
  const { language } = useI18n();
  const copy = copyByLanguage[language];
  const mountRef = useRef<HTMLDivElement>(null);
  const touchInputRef = useRef({ x: 0, y: 0 });
  const [quality, setQuality] = useState<"high" | "balanced" | "mobile">("balanced");
  const [selectedWing, setSelectedWing] = useState("atrium");
  const [selectedBook, setSelectedBook] = useState<Inspectable | null>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const qualityLabel = useMemo(() => quality === "high" ? copy.high : quality === "mobile" ? copy.mobile : copy.balanced, [copy, quality]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const isMobile = window.innerWidth < 760;
    const effectiveQuality = quality === "mobile" || (isMobile && quality !== "high");
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#182a25");
    scene.fog = new THREE.Fog("#182a25", 16, effectiveQuality ? 42 : 58);
    const camera = new THREE.PerspectiveCamera(62, mount.clientWidth / mount.clientHeight, 0.1, 100);
    camera.position.set(0, 2.4, 9);
    const renderer = new THREE.WebGLRenderer({ antialias: !effectiveQuality, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, effectiveQuality ? 1.25 : 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !effectiveQuality;
    mount.appendChild(renderer.domElement);
    const hemi = new THREE.HemisphereLight("#e9d4ae", "#1b2b25", 2.1);
    scene.add(hemi);
    const key = new THREE.DirectionalLight("#ffd6a0", 3.2);
    key.position.set(-8, 13, 7);
    key.castShadow = !effectiveQuality;
    scene.add(key);
    const warm = new THREE.PointLight("#de7960", 16, 22, 2);
    warm.position.set(0, 4.5, 0);
    scene.add(warm);
    buildLibrary(scene, effectiveQuality);
    setSceneReady(true);

    const keys = new Set<string>();
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let yaw = 0;
    let pitch = 0;
    let dragging = false;
    let lastPointer = { x: 0, y: 0 };
    const onKeyDown = (event: KeyboardEvent) => keys.add(event.key.toLowerCase());
    const onKeyUp = (event: KeyboardEvent) => keys.delete(event.key.toLowerCase());
    const onPointerDown = (event: PointerEvent) => { dragging = true; lastPointer = { x: event.clientX, y: event.clientY }; };
    const onPointerUp = () => { dragging = false; };
    const onPointerMove = (event: PointerEvent) => {
      if (!dragging) return;
      yaw -= (event.clientX - lastPointer.x) * 0.003;
      pitch = THREE.MathUtils.clamp(pitch - (event.clientY - lastPointer.y) * 0.0025, -0.55, 0.45);
      lastPointer = { x: event.clientX, y: event.clientY };
    };
    const onClick = (event: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(scene.children, true).find(item => item.object.userData?.title);
      if (hit) setSelectedBook(hit.object as Inspectable);
    };
    const onResize = () => {
      if (!mount.clientWidth || !mount.clientHeight) return;
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("resize", onResize);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointerleave", onPointerUp);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("click", onClick);
    let frame = 0;
    let last = performance.now();
    const animate = (now: number) => {
      frame = requestAnimationFrame(animate);
      const delta = Math.min((now - last) / 1000, 0.05);
      last = now;
      const forward = (keys.has("w") || keys.has("arrowup") ? 1 : 0) - (keys.has("s") || keys.has("arrowdown") ? 1 : 0) + -touchInputRef.current.y;
      const strafe = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0) + touchInputRef.current.x;
      const speed = (keys.has("shift") ? 5.2 : 2.8) * delta;
      camera.position.x += Math.sin(yaw) * forward * speed + Math.cos(yaw) * strafe * speed;
      camera.position.z += Math.cos(yaw) * forward * speed - Math.sin(yaw) * strafe * speed;
      camera.position.x = THREE.MathUtils.clamp(camera.position.x, -26, 26);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, -26, 26);
      camera.lookAt(camera.position.x - Math.sin(yaw) * 8, camera.position.y + pitch * 5, camera.position.z - Math.cos(yaw) * 8);
      renderer.render(scene, camera);
    };
    animate(performance.now());
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointerleave", onPointerUp);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("click", onClick);
      scene.traverse(object => {
        if (object instanceof THREE.Mesh) { object.geometry.dispose(); if (Array.isArray(object.material)) object.material.forEach(material => material.dispose()); else object.material.dispose(); }
      });
      renderer.dispose();
      mount.removeChild(renderer.domElement);
      setSceneReady(false);
    };
  }, [quality]);

  return <div className="library-3d-page">
    <header className="library-3d-header">
      <Link href="/" className="library-back"><ArrowLeft size={16} /> {copy.back}</Link>
      <div className="library-3d-title"><span className="library-orb"><Sparkles size={16} /></span><div><span>{copy.eyebrow}</span><h1>{copy.title}</h1></div></div>
      <div className="library-quality"><span>{copy.quality}</span><select value={quality} onChange={event => setQuality(event.target.value as typeof quality)} aria-label={copy.quality}><option value="high">{copy.high}</option><option value="balanced">{copy.balanced}</option><option value="mobile">{copy.mobile}</option></select></div>
    </header>
    <main className="library-3d-main">
      <section className="library-3d-stage" aria-label={copy.title}><div ref={mountRef} className="library-3d-canvas" />{!sceneReady && <div className="library-loading">{copy.loading}</div>}<div className="library-3d-hud"><span><Move3d size={14} /> {copy.controls}</span><span className="hud-ready">{sceneReady ? "60/30 FPS adaptive" : copy.loading}</span></div><div className="library-wing-switcher">{wings.map(wing => <button key={wing.id} className={selectedWing === wing.id ? "selected" : ""} onClick={() => setSelectedWing(wing.id)}><span style={{ background: wing.color }} />{wing.label}</button>)}</div><div className="library-touch-pad" onPointerMove={event => { const rect = event.currentTarget.getBoundingClientRect(); touchInputRef.current = { x: THREE.MathUtils.clamp((event.clientX - rect.left - rect.width / 2) / (rect.width / 2), -1, 1), y: THREE.MathUtils.clamp((event.clientY - rect.top - rect.height / 2) / (rect.height / 2), -1, 1) }; }} onPointerUp={() => { touchInputRef.current = { x: 0, y: 0 }; }}><span /></div></section>
      <aside className="library-3d-rail">
        <div className="library-rail-card library-intro"><span className="kicker light">{copy.selected}</span><h2>{wings.find(wing => wing.id === selectedWing)?.label}</h2><p>{copy.subtitle}</p><div className="library-room-meta"><span><BookOpen size={14} /> {wings.find(wing => wing.id === selectedWing)?.subtitle}</span><span><Sparkles size={14} /> {qualityLabel}</span></div></div>
        <div className="library-rail-card library-inspect">{selectedBook ? <><div className="rail-card-heading"><span className="kicker light">{copy.inspect}</span><button onClick={() => setSelectedBook(null)} aria-label={copy.close}><X size={16} /></button></div><h3>{selectedBook.userData.title}</h3><p>{copy.wing}: {selectedBook.userData.wing}<br />{copy.shelf}: {selectedBook.userData.shelf}</p><button className="library-action"><BookOpen size={15} /> {copy.inspect}</button></> : <><span className="kicker light">{copy.inspect}</span><h3>{copy.empty}</h3><p>Click a book on any shelf to open its inspection card.</p></>}</div>
        <div className="library-rail-card library-social"><div className="rail-card-heading"><span className="kicker light">{copy.social}</span><MessageCircle size={16} /></div><div className="social-row"><MessageCircle size={15} /><span>{copy.text}</span><b className="status-dot">ready next</b></div><div className="social-row muted"><Headphones size={15} /><span>{copy.voice}</span><b>{copy.unavailable}</b></div><p><VolumeX size={14} /> {copy.voiceHint}</p><button className="library-action secondary"><Mic size={15} /> {copy.start}</button></div>
        <div className="library-rail-card library-avatar"><div className="rail-card-heading"><span className="kicker light">{copy.avatar}</span><Sparkles size={16} /></div><div className="avatar-preview"><div className="avatar-preview-head" /><div className="avatar-preview-body" /></div><p>{copy.avatarHint}</p><button className="library-action secondary">{copy.avatar}</button></div>
      </aside>
    </main>
    <footer className="library-3d-footer"><span>{copy.controls}</span><span><ChevronLeft size={14} /> {copy.room} <ChevronRight size={14} /></span></footer>
  </div>;
}
