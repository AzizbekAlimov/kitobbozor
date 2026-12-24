import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { ArrowLeft, BookOpen, ChevronLeft, ChevronRight, Headphones, MessageCircle, Mic, Move3d, PanelRight, Sparkles, VolumeX, X } from "lucide-react";
import { Link } from "wouter";
import { useI18n } from "@/i18n";
import AvatarStudio, { type AvatarTab } from "@/components/library/AvatarStudio";

type Wing = { id: string; label: string; subtitle: string; color: string };
type BookHit = { title: string; wing: string; shelf: string };
type Aabb = { minX: number; maxX: number; minZ: number; maxZ: number };

const wings: Wing[] = [
  { id: "atrium", label: "Grand Atrium", subtitle: "Welcome hall", color: "#c98463" },
  { id: "fiction", label: "Fiction Wing", subtitle: "Stories and novels", color: "#6f8e7e" },
  { id: "nonfiction", label: "Knowledge Wing", subtitle: "Ideas and essays", color: "#c59a65" },
  { id: "lounge", label: "Reading Lounges", subtitle: "Quiet corners", color: "#947a70" },
  { id: "vault", label: "Rare Books Vault", subtitle: "The special collection", color: "#826b49" },
];

const copyByLanguage = {
  uz: { back: "Booklane’ga qaytish", title: "Tirik 3D kutubxona", eyebrow: "Kitoblar orasida sayr qiling", subtitle: "Yopiq, yorug‘ va sokin kutubxona bo‘ylab o‘zingizga mos tezlikda yuring.", controls: "WASD / strelkalar · pointer lock · touch pad", inspect: "Kitobni ko‘rish", close: "Yopish", selected: "Tanlangan joy", social: "Kutubxona ijtimoiy qatlami", text: "Matn kanallari", voice: "Proximity voice", unavailable: "Provider sozlanishi kutilmoqda", quality: "Grafika sifati", high: "High", balanced: "Balanced", mobile: "Mobile", start: "Boshlash", voiceHint: "LiveKit/WSS endpoint ulanganda push-to-talk yoqiladi.", avatar: "Avatar Studio", avatarHint: "GLB model bo‘lsa yuklanadi; bo‘lmasa articulated 3D preview ishlaydi.", avatarMale: "Erkak", avatarFemale: "Ayol", avatarLoading: "Model yuklanmoqda…", avatarReady: "3D model tayyor", avatarFallback: "3D preview", avatarModel: "Avatar preview", avatarControls: "sozlamalari", avatarDrag: "Aylantirish uchun torting", book: "Kitob", shelf: "Javon", wing: "Qanot", room: "Xona", empty: "Javonni tanlang", loading: "Kutubxona ochilmoqda…", collision: "Bino chegarasi faol" },
  ru: { back: "Назад в Booklane", title: "Живая 3D библиотека", eyebrow: "Прогуляйтесь среди книг", subtitle: "Исследуйте закрытую, светлую и тихую библиотеку в удобном темпе.", controls: "WASD / стрелки · pointer lock · touch pad", inspect: "Открыть книгу", close: "Закрыть", selected: "Выбранное место", social: "Социальный слой библиотеки", text: "Текстовые каналы", voice: "Proximity voice", unavailable: "Ожидается настройка провайдера", quality: "Качество графики", high: "High", balanced: "Balanced", mobile: "Mobile", start: "Начать", voiceHint: "Push-to-talk включится после подключения LiveKit/WSS endpoint.", avatar: "Студия аватара", avatarHint: "GLB-модель загружается при наличии; иначе работает articulated 3D preview.", avatarMale: "Мужской", avatarFemale: "Женский", avatarLoading: "Загрузка модели…", avatarReady: "3D-модель готова", avatarFallback: "3D preview", avatarModel: "Предпросмотр аватара", avatarControls: "настройки", avatarDrag: "Потяните, чтобы повернуть", book: "Книга", shelf: "Полка", wing: "Крыло", room: "Комната", empty: "Выберите полку", loading: "Библиотека загружается…", collision: "Границы здания активны" },
  en: { back: "Back to Booklane", title: "The living 3D Library", eyebrow: "Walk between the books", subtitle: "Explore a sealed, softly lit and quiet library at your own pace.", controls: "WASD / arrows · pointer lock · touch pad", inspect: "Inspect book", close: "Close", selected: "Selected place", social: "Library social layer", text: "Text channels", voice: "Proximity voice", unavailable: "Provider setup required", quality: "Graphics quality", high: "High", balanced: "Balanced", mobile: "Mobile", start: "Enter", voiceHint: "Push-to-talk activates after a LiveKit/WSS endpoint is configured.", avatar: "Avatar Studio", avatarHint: "The GLB model loads when available; otherwise an articulated 3D preview is used.", avatarMale: "Male", avatarFemale: "Female", avatarLoading: "Loading model…", avatarReady: "3D model ready", avatarFallback: "3D preview", avatarModel: "Avatar preview", avatarControls: "controls", avatarDrag: "Drag to rotate", book: "Book", shelf: "Shelf", wing: "Wing", room: "Room", empty: "Select a shelf", loading: "Opening the library…", collision: "Building boundaries active" },
} as const;

function material(color: string, roughness = 0.75, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function box(size: [number, number, number], position: [number, number, number], mat: THREE.Material, parent: THREE.Group, collision?: Aabb) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
  mesh.position.set(...position);
  parent.add(mesh);
  return { mesh, collision };
}

function addWindow(parent: THREE.Group, position: [number, number, number], rotationY = 0) {
  const frame = material("#6c4937", 0.58);
  const glass = new THREE.MeshStandardMaterial({ color: "#9fc2c0", roughness: 0.18, metalness: 0.05, emissive: "#5c817c", emissiveIntensity: 0.34, side: THREE.DoubleSide });
  const group = new THREE.Group();
  group.position.set(...position); group.rotation.y = rotationY;
  const pane = new THREE.Mesh(new THREE.BoxGeometry(4.5, 4.8, 0.12), glass);
  pane.position.y = 2.8; group.add(pane);
  const arch = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.18, 10, 32, Math.PI), frame);
  arch.position.set(0, 5.2, 0); arch.rotation.z = Math.PI; group.add(arch);
  for (const x of [-2.25, 0, 2.25]) box([0.14, 5, 0.22], [x, 2.8, 0], frame, group);
  parent.add(group);
}

function addLabel(text: string, color: string, position: [number, number, number], parent: THREE.Group) {
  const canvas = document.createElement("canvas"); canvas.width = 512; canvas.height = 128;
  const context = canvas.getContext("2d"); if (!context) return;
  context.fillStyle = "rgba(20,33,29,.9)"; context.roundRect(6, 18, 500, 90, 22); context.fill();
  context.fillStyle = color; context.font = "700 30px Inter, sans-serif"; context.fillText(text, 28, 75);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthTest: false }));
  sprite.position.set(...position); sprite.scale.set(4.8, 1.2, 1); parent.add(sprite);
}

function addChair(parent: THREE.Group, position: [number, number, number], rotationY: number, wood: THREE.Material, upholstery: THREE.Material) {
  const chair = new THREE.Group(); chair.position.set(...position); chair.rotation.y = rotationY; parent.add(chair);
  box([0.82, 0.12, 0.78], [0, 0.78, 0], wood, chair);
  box([0.78, 1.18, 0.12], [0, 1.35, -0.32], upholstery, chair);
  for (const [x, z] of [[-0.3, -0.25], [0.3, -0.25], [-0.3, 0.25], [0.3, 0.25]] as const) box([0.1, 0.75, 0.1], [x, 0.38, z], wood, chair);
}

function buildHall(scene: THREE.Scene, lowQuality: boolean) {
  const root = new THREE.Group();
  const collisions: Aabb[] = [];
  const floor = material("#71533d", 0.72);
  const wall = material("#d2c5b1", 0.88);
  const panel = material("#8a6750", 0.67);
  const trim = material("#4f3b31", 0.62);
  const ceiling = material("#b9ac98", 0.9);
  box([46, 0.25, 36], [0, -0.15, 0], floor, root);
  const parquet = material("#8b674b", 0.72);
  const parquetAlt = material("#76533d", 0.76);
  for (let z = -16; z <= 16; z += 2) box([45.5, 0.035, 1.86], [0, 0.015, z], z % 4 === 0 ? parquet : parquetAlt, root);
  box([46, 9.5, 0.3], [0, 4.75, -18], wall, root); collisions.push({ minX: -23, maxX: 23, minZ: -18.4, maxZ: -17.4 });
  box([46, 9.5, 0.3], [0, 4.75, 18], wall, root); collisions.push({ minX: -23, maxX: 23, minZ: 17.4, maxZ: 18.4 });
  box([0.3, 9.5, 36], [-23, 4.75, 0], wall, root); collisions.push({ minX: -23.4, maxX: -22.4, minZ: -18, maxZ: 18 });
  box([0.3, 9.5, 36], [23, 4.75, 0], wall, root); collisions.push({ minX: 22.4, maxX: 23.4, minZ: -18, maxZ: 18 });
  for (const z of [-18, 18]) { box([46, 0.45, 0.55], [0, 0.38, z > 0 ? 17.7 : -17.7], trim, root); box([46, 0.35, 0.55], [0, 8.95, z > 0 ? 17.7 : -17.7], trim, root); }
  for (const x of [-23, 23]) { box([0.55, 0.45, 36], [x > 0 ? 22.7 : -22.7, 0.38, 0], trim, root); box([0.55, 0.35, 36], [x > 0 ? 22.7 : -22.7, 8.95, 0], trim, root); }
  box([46, 0.3, 36], [0, 8.45, 0], ceiling, root);
  for (let x = -18; x <= 18; x += 6) { box([5.3, 0.18, 5.1], [x, 8.58, -6.5], ceiling, root); box([0.18, 0.22, 5.1], [x + 2.7, 8.7, -6.5], trim, root); }
  for (const x of [-15, -5, 5, 15]) { box([0.2, 0.25, 6], [x, 8.7, 5], trim, root); }
  addWindow(root, [-11, 0, -17.78]); addWindow(root, [0, 0, -17.78]); addWindow(root, [11, 0, -17.78]); addWindow(root, [-22.78, 0, -7], Math.PI / 2); addWindow(root, [22.78, 0, 7], -Math.PI / 2);
  const bookGeometry = new THREE.BoxGeometry(0.28, 0.9, 0.52);
  const bookMaterial = new THREE.MeshStandardMaterial({ color: "#b87555", roughness: 0.76, vertexColors: true, emissive: "#6e3828", emissiveIntensity: 0.42 });
  const bookPositions: { position: THREE.Vector3; color: THREE.Color; userData: BookHit }[] = [];
  const shelfMat = material("#4a3528", 0.7);
  const shelfData = [
    { x: -15, z: -8, rot: 0, wing: wings[1] }, { x: -9, z: -8, rot: 0, wing: wings[1] },
    { x: 15, z: -8, rot: 0, wing: wings[2] }, { x: 9, z: -8, rot: 0, wing: wings[2] },
    { x: -15, z: 8, rot: 0, wing: wings[4] }, { x: 15, z: 8, rot: 0, wing: wings[4] },
    { x: -4.5, z: -1, rot: Math.PI / 2, wing: wings[0] }, { x: 4.5, z: -1, rot: Math.PI / 2, wing: wings[0] },
  ];
  for (const shelf of shelfData) {
    const group = new THREE.Group(); group.position.set(shelf.x, 0, shelf.z); group.rotation.y = shelf.rot; root.add(group);
    box([4.7, 7.6, 0.52], [0, 3.8, 0], shelfMat, group, { minX: shelf.x - 2.4, maxX: shelf.x + 2.4, minZ: shelf.z - 0.75, maxZ: shelf.z + 0.75 });
    for (let row = 0; row < 4; row += 1) {
      box([4.9, 0.14, 0.9], [0, 0.8 + row * 1.65, 0], shelfMat, group);
      for (let i = 0; i < 11; i += 1) {
        const local = new THREE.Vector3(-2 + i * 0.38, 1.25 + row * 1.65, 0.38).applyAxisAngle(new THREE.Vector3(0, 1, 0), shelf.rot);
        local.x += shelf.x; local.z += shelf.z;
        bookPositions.push({ position: local, color: new THREE.Color(["#c97d61", "#6f8f81", "#d0ae75", "#8a6c68", "#55728a"][i % 5]), userData: { title: `${shelf.wing.label} · ${row + 1}-${i + 1}`, wing: shelf.wing.label, shelf: `A-${Math.round(Math.abs(shelf.x))}` } });
      }
    }
    collisions.push({ minX: shelf.x - 2.5, maxX: shelf.x + 2.5, minZ: shelf.z - 0.85, maxZ: shelf.z + 0.85 });
  }
  const books = new THREE.InstancedMesh(bookGeometry, bookMaterial, bookPositions.length);
  const temp = new THREE.Object3D();
  bookPositions.forEach((entry, index) => { temp.position.copy(entry.position); temp.updateMatrix(); books.setMatrixAt(index, temp.matrix); books.setColorAt(index, entry.color); });
  books.instanceMatrix.needsUpdate = true; books.instanceColor!.needsUpdate = true; books.userData.bookHits = bookPositions.map(entry => entry.userData); root.add(books);
  const tableMat = material("#76513a", 0.68); const chairMat = material("#96735a", 0.7); const upholstery = material("#d6c5aa", 0.9); const lampMat = material("#d6ae6c", 0.38, 0.12);
  for (const [x, z] of [[-7, 7], [0, 7], [7, 7]] as const) {
    box([3.4, 0.22, 1.5], [x, 1.05, z], tableMat, root, { minX: x - 1.9, maxX: x + 1.9, minZ: z - 1.2, maxZ: z + 1.2 });
    for (const [legX, legZ] of [[-1.35, -0.5], [1.35, -0.5], [-1.35, 0.5], [1.35, 0.5]] as const) box([0.16, 1.05, 0.16], [x + legX, 0.5, z + legZ], tableMat, root);
    addChair(root, [x - 2.1, 0, z], -Math.PI / 2, chairMat, upholstery); addChair(root, [x + 2.1, 0, z], Math.PI / 2, chairMat, upholstery);
    if (!lowQuality) { addChair(root, [x - 0.9, 0, z - 1.35], 0, chairMat, upholstery); addChair(root, [x + 0.9, 0, z - 1.35], 0, chairMat, upholstery); }
    collisions.push({ minX: x - 2.55, maxX: x + 2.55, minZ: z - 1.8, maxZ: z + 1.8 });
    const lamp = new THREE.PointLight("#f6c77f", 3.2, 5, 2); lamp.position.set(x, 2.1, z); root.add(lamp); const shade = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.45, 16), lampMat); shade.position.set(x, 1.7, z); root.add(shade);
  }
  addLabel("Grand Atrium", "#c98463", [0, 7.4, 0], root); addLabel("Fiction Wing", "#6f8f81", [-15, 7.4, -8], root); addLabel("Rare Books Vault", "#d0ae75", [0, 7.4, 15], root);
  scene.add(root); return { root, collisions };
}

export default function Library3D() {
  const { language } = useI18n(); const copy = copyByLanguage[language];
  const mountRef = useRef<HTMLDivElement>(null); const touchInputRef = useRef({ x: 0, y: 0 });
  const [quality, setQuality] = useState<"high" | "balanced" | "mobile">("balanced"); const [selectedWing, setSelectedWing] = useState("atrium");
  const [selectedBook, setSelectedBook] = useState<BookHit | null>(null); const [sceneReady, setSceneReady] = useState(false); const [drawerOpen, setDrawerOpen] = useState(() => typeof window === "undefined" || window.innerWidth >= 768); const [avatarTab, setAvatarTab] = useState<AvatarTab>("Body"); const [avatarGender, setAvatarGender] = useState<"male" | "female">("male");
  const qualityLabel = useMemo(() => quality === "high" ? copy.high : quality === "mobile" ? copy.mobile : copy.balanced, [copy, quality]);

  useEffect(() => {
    const mount = mountRef.current; if (!mount) return;
    const isMobile = window.innerWidth < 760; const lowQuality = quality === "mobile" || (isMobile && quality !== "high");
    const scene = new THREE.Scene(); scene.background = new THREE.Color("#1b2926"); scene.fog = new THREE.Fog("#1b2926", 18, lowQuality ? 44 : 62);
    const camera = new THREE.PerspectiveCamera(62, mount.clientWidth / mount.clientHeight, 0.1, 100); camera.position.set(0, 2.35, 13);
    const renderer = new THREE.WebGLRenderer({ antialias: !lowQuality, powerPreference: "high-performance" }); renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); renderer.setSize(mount.clientWidth, mount.clientHeight); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.shadowMap.enabled = !lowQuality; mount.appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight("#f2dfbd", "#18251f", 2.15)); const key = new THREE.DirectionalLight("#ffe0ad", 3.1); key.position.set(-10, 14, 8); key.castShadow = !lowQuality; scene.add(key);
    const { collisions } = buildHall(scene, lowQuality); setSceneReady(true);
    const keys = new Set<string>(); const raycaster = new THREE.Raycaster(); const pointer = new THREE.Vector2(); let yaw = 0; let pitch = 0; let dragging = false; let pointerLocked = false; let activePointerId: number | null = null; let lastPointer = { x: 0, y: 0 }; let velocity = new THREE.Vector3();
    const resetInput = () => { keys.clear(); touchInputRef.current = { x: 0, y: 0 }; velocity.set(0, 0, 0); dragging = false; activePointerId = null; };
    const onKeyDown = (event: KeyboardEvent) => { if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift"].includes(event.key.toLowerCase())) { event.preventDefault(); keys.add(event.key.toLowerCase()); } };
    const onKeyUp = (event: KeyboardEvent) => { keys.delete(event.key.toLowerCase()); if (keys.size === 0) velocity.set(0, 0, 0); }; const onBlur = resetInput; const onVisibility = () => { if (document.hidden) resetInput(); };
    const onPointerLock = () => { pointerLocked = document.pointerLockElement === renderer.domElement; if (!pointerLocked) resetInput(); };
    const onPointerDown = (event: PointerEvent) => { if (!event.isPrimary) return; activePointerId = event.pointerId; dragging = true; lastPointer = { x: event.clientX, y: event.clientY }; renderer.domElement.setPointerCapture?.(event.pointerId); };
    const onPointerUp = (event: PointerEvent) => { if (activePointerId === event.pointerId) { renderer.domElement.releasePointerCapture?.(event.pointerId); activePointerId = null; } dragging = false; touchInputRef.current = { x: 0, y: 0 }; };
    const onPointerMove = (event: PointerEvent) => { if (!dragging || (activePointerId !== null && activePointerId !== event.pointerId)) return; const dx = pointerLocked ? event.movementX : event.clientX - lastPointer.x; const dy = pointerLocked ? event.movementY : event.clientY - lastPointer.y; yaw += dx * 0.003; pitch = THREE.MathUtils.clamp(pitch + dy * 0.0025, -1.2, 1.2); lastPointer = { x: event.clientX, y: event.clientY }; };
    const onClick = (event: MouseEvent) => { const rect = renderer.domElement.getBoundingClientRect(); pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1; pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1; raycaster.setFromCamera(pointer, camera); const hit = raycaster.intersectObjects(scene.children, true).find(item => item.object instanceof THREE.InstancedMesh && item.instanceId !== undefined) as THREE.Intersection<THREE.InstancedMesh> | undefined; if (hit && hit.instanceId !== undefined) setSelectedBook((hit.object.userData.bookHits as BookHit[])[hit.instanceId] ?? null); };
    const collides = (x: number, z: number) => { const radius = 0.55; if (x < -22.1 || x > 22.1 || z < -17.1 || z > 17.1) return true; return collisions.some(item => x + radius > item.minX && x - radius < item.maxX && z + radius > item.minZ && z - radius < item.maxZ); };
    const tryMove = (delta: THREE.Vector3) => { const nextX = camera.position.x + delta.x; if (!collides(nextX, camera.position.z)) camera.position.x = nextX; const nextZ = camera.position.z + delta.z; if (!collides(camera.position.x, nextZ)) camera.position.z = nextZ; };
    const onResize = () => { const width = mount.clientWidth || window.innerWidth; const height = mount.clientHeight || window.innerHeight; camera.aspect = width / Math.max(height, 1); camera.updateProjectionMatrix(); renderer.setSize(width, height, false); };
    const resizeObserver = new ResizeObserver(onResize); resizeObserver.observe(mount); window.addEventListener("keydown", onKeyDown); window.addEventListener("keyup", onKeyUp); window.addEventListener("blur", onBlur); window.addEventListener("touchend", resetInput, { passive: true }); window.addEventListener("touchcancel", resetInput, { passive: true }); document.addEventListener("visibilitychange", onVisibility); document.addEventListener("pointerlockchange", onPointerLock);
    renderer.domElement.addEventListener("pointerdown", onPointerDown); renderer.domElement.addEventListener("pointerup", onPointerUp); renderer.domElement.addEventListener("pointercancel", onPointerUp); renderer.domElement.addEventListener("pointermove", onPointerMove); renderer.domElement.addEventListener("click", onClick);
    let frame = 0; let last = performance.now(); const applyDeadzone = (x: number, y: number) => { const length = Math.hypot(x, y); if (length <= 0.15) return { x: 0, y: 0 }; const scaled = (length - 0.15) / 0.85; return { x: (x / length) * Math.min(scaled, 1), y: (y / length) * Math.min(scaled, 1) }; };
    const animate = (now: number) => { frame = requestAnimationFrame(animate); const delta = Math.min((now - last) / 1000, 0.05); last = now;
      const touch = applyDeadzone(touchInputRef.current.x, touchInputRef.current.y); const gamepad = navigator.getGamepads?.()[0]; const pad = gamepad ? applyDeadzone(gamepad.axes[0] ?? 0, gamepad.axes[1] ?? 0) : { x: 0, y: 0 }; const forwardInput = (keys.has("w") || keys.has("arrowup") ? 1 : 0) - (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - touch.y - pad.y; const strafeInput = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0) + touch.x + pad.x; const horizontalForward = new THREE.Vector3(Math.sin(yaw), 0, -Math.cos(yaw)); const right = horizontalForward.clone().cross(new THREE.Vector3(0, 1, 0)).normalize(); const movement = horizontalForward.clone().multiplyScalar(forwardInput).add(right.multiplyScalar(strafeInput)); if (movement.lengthSq() > 1) movement.normalize(); velocity.copy(movement).multiplyScalar(keys.has("shift") ? 5.2 : 2.8); if (movement.lengthSq() === 0) velocity.set(0, 0, 0); tryMove(velocity.clone().multiplyScalar(delta)); const lookDirection = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)); camera.lookAt(camera.position.x + lookDirection.x * 8, camera.position.y + lookDirection.y * 8, camera.position.z + lookDirection.z * 8); renderer.render(scene, camera);
    };
    animate(performance.now());
    return () => { cancelAnimationFrame(frame); resetInput(); resizeObserver.disconnect(); window.removeEventListener("keydown", onKeyDown); window.removeEventListener("keyup", onKeyUp); window.removeEventListener("blur", onBlur); window.removeEventListener("touchend", resetInput); window.removeEventListener("touchcancel", resetInput); document.removeEventListener("visibilitychange", onVisibility); document.removeEventListener("pointerlockchange", onPointerLock); renderer.domElement.removeEventListener("pointerdown", onPointerDown); renderer.domElement.removeEventListener("pointerup", onPointerUp); renderer.domElement.removeEventListener("pointercancel", onPointerUp); renderer.domElement.removeEventListener("pointermove", onPointerMove); renderer.domElement.removeEventListener("click", onClick); scene.traverse(object => { if (object instanceof THREE.Mesh) { object.geometry.dispose(); if (Array.isArray(object.material)) object.material.forEach(item => item.dispose()); else object.material.dispose(); } }); renderer.dispose(); if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement); setSceneReady(false); };
  }, [quality]);

  return <div className="library-3d-page"><header className="library-3d-header"><Link href="/" className="library-back"><ArrowLeft size={16} /> {copy.back}</Link><div className="library-3d-title"><span className="library-orb"><Sparkles size={16} /></span><div><span>{copy.eyebrow}</span><h1>{copy.title}</h1></div></div><div className="library-quality"><span>{copy.quality}</span><select value={quality} onChange={event => setQuality(event.target.value as typeof quality)} aria-label={copy.quality}><option value="high">{copy.high}</option><option value="balanced">{copy.balanced}</option><option value="mobile">{copy.mobile}</option></select></div></header>
    <main className="library-3d-main"><section className="library-3d-stage" aria-label={copy.title}><div ref={mountRef} className="library-3d-canvas" />{!sceneReady && <div className="library-loading">{copy.loading}</div>}<div className="library-3d-hud"><span><Move3d size={14} /> {copy.controls}</span><span className="hud-ready">{sceneReady ? `60/30 FPS adaptive · ${copy.collision}` : copy.loading}</span></div><div className="library-wing-switcher">{wings.map(wing => <button key={wing.id} className={selectedWing === wing.id ? "selected" : ""} onClick={() => setSelectedWing(wing.id)}><span style={{ background: wing.color }} />{wing.label}</button>)}</div><div className="library-touch-pad" onPointerDown={event => event.currentTarget.setPointerCapture(event.pointerId)} onPointerMove={event => { const rect = event.currentTarget.getBoundingClientRect(); touchInputRef.current = { x: THREE.MathUtils.clamp((event.clientX - rect.left - rect.width / 2) / (rect.width / 2), -1, 1), y: THREE.MathUtils.clamp((event.clientY - rect.top - rect.height / 2) / (rect.height / 2), -1, 1) }; }} onPointerUp={() => { touchInputRef.current = { x: 0, y: 0 }; }} onPointerCancel={() => { touchInputRef.current = { x: 0, y: 0 }; }}><span /></div><button className="library-drawer-toggle" onClick={() => setDrawerOpen(open => !open)} aria-expanded={drawerOpen} aria-label={drawerOpen ? "Hide library drawer" : "Show library drawer"}><PanelRight size={16} /></button></section>
      <aside className={`library-3d-rail ${drawerOpen ? "open" : "closed"}`}><div className="library-rail-card library-intro"><span className="kicker light">{copy.selected}</span><h2>{wings.find(wing => wing.id === selectedWing)?.label}</h2><p>{copy.subtitle}</p><div className="library-room-meta"><span><BookOpen size={14} /> {wings.find(wing => wing.id === selectedWing)?.subtitle}</span><span><Sparkles size={14} /> {qualityLabel}</span></div></div><div className="library-rail-card library-inspect">{selectedBook ? <><div className="rail-card-heading"><span className="kicker light">{copy.inspect}</span><button onClick={() => setSelectedBook(null)} aria-label={copy.close}><X size={16} /></button></div><h3>{selectedBook.title}</h3><p>{copy.wing}: {selectedBook.wing}<br />{copy.shelf}: {selectedBook.shelf}</p><button className="library-action"><BookOpen size={15} /> {copy.inspect}</button></> : <><span className="kicker light">{copy.inspect}</span><h3>{copy.empty}</h3><p>Click a book on any shelf to open its inspection card.</p></>}</div><div className="library-rail-card library-social"><div className="rail-card-heading"><span className="kicker light">{copy.social}</span><MessageCircle size={16} /></div><div className="social-row"><MessageCircle size={15} /><span>{copy.text}</span><b className="status-dot">ready next</b></div><div className="social-row muted"><Headphones size={15} /><span>{copy.voice}</span><b>{copy.unavailable}</b></div><p><VolumeX size={14} /> {copy.voiceHint}</p><button className="library-action secondary"><Mic size={15} /> {copy.start}</button></div><div className="library-rail-card library-avatar"><div className="rail-card-heading"><span className="kicker light">{copy.avatar}</span><Sparkles size={16} /></div><AvatarStudio gender={avatarGender} onGenderChange={setAvatarGender} tab={avatarTab} onTabChange={setAvatarTab} labels={{ male: copy.avatarMale, female: copy.avatarFemale, loading: copy.avatarLoading, ready: copy.avatarReady, fallback: copy.avatarFallback, model: copy.avatarModel, controls: copy.avatarControls, drag: copy.avatarDrag }} maleReference="/avatars/avatar-male-reference.png" femaleReference="/avatars/avatar-female-reference.png" /><p>{copy.avatarHint}</p><button className="library-action secondary">{copy.avatar}</button></div></aside></main><footer className="library-3d-footer"><span>{copy.controls}</span><span><ChevronLeft size={14} /> {copy.room} <ChevronRight size={14} /></span></footer></div>;
}
