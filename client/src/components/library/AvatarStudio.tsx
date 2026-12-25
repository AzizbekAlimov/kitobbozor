import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Sparkles } from "lucide-react";

type AvatarGender = "male" | "female";
export type AvatarTab = "Body" | "Face" | "Hair" | "Outfit" | "Accessories";

type AvatarStudioLabels = {
  male: string;
  female: string;
  loading: string;
  ready: string;
  fallback: string;
  model: string;
  controls: string;
  drag: string;
};

type AvatarStudioProps = {
  gender: AvatarGender;
  onGenderChange: (gender: AvatarGender) => void;
  tab: AvatarTab;
  onTabChange: (tab: AvatarTab) => void;
  labels: AvatarStudioLabels;
  maleReference: string;
  femaleReference: string;
};

const tabs: AvatarTab[] = ["Body", "Face", "Hair", "Outfit", "Accessories"];

function createFallbackAvatar(gender: AvatarGender) {
  const avatar = new THREE.Group();
  avatar.userData.rig = "booklane-fallback-humanoid";
  const skin = new THREE.MeshStandardMaterial({ color: gender === "male" ? "#c98f6b" : "#e0ad88", roughness: 0.64 });
  const hair = new THREE.MeshStandardMaterial({ color: "#252321", roughness: 0.46 });
  const shirt = new THREE.MeshStandardMaterial({ color: "#f2eee3", roughness: 0.84 });
  const outfit = new THREE.MeshStandardMaterial({ color: gender === "male" ? "#273a59" : "#2f775d", roughness: 0.78 });
  const trousers = new THREE.MeshStandardMaterial({ color: gender === "male" ? "#252b39" : "#d9c9aa", roughness: 0.86 });
  const shoes = new THREE.MeshStandardMaterial({ color: gender === "male" ? "#f6f5ef" : "#754c32", roughness: 0.68 });
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D, position: [number, number, number], scale?: [number, number, number]) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    if (scale) mesh.scale.set(...scale);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const capsule = (radius: number, length: number) => new THREE.CapsuleGeometry(radius, length, 6, 14);

  const neck = new THREE.Group(); neck.position.y = 1.93; avatar.add(neck);
  add(new THREE.CylinderGeometry(0.105, 0.11, 0.18, 16), skin, neck, [0, 0, 0]);
  const head = new THREE.Group(); head.position.y = 2.19; avatar.add(head);
  add(new THREE.SphereGeometry(0.255, 24, 18), skin, head, [0, 0, 0], gender === "male" ? [1, 1.08, 0.92] : [0.96, 1.04, 0.9]);
  add(new THREE.SphereGeometry(0.27, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), hair, head, [0, 0.09, -0.01], [1.02, 0.92, 1.02]);
  add(new THREE.BoxGeometry(0.12, 0.045, 0.018), hair, head, [-0.085, 0.21, 0.225], [1.8, 1, 1]);
  add(new THREE.SphereGeometry(0.032, 12, 8), hair, head, [-0.095, 0.03, 0.235]);
  add(new THREE.SphereGeometry(0.032, 12, 8), hair, head, [0.095, 0.03, 0.235]);
  add(new THREE.SphereGeometry(0.024, 12, 8), hair, head, [-0.09, 0.01, 0.238]);
  add(new THREE.SphereGeometry(0.024, 12, 8), hair, head, [0.09, 0.01, 0.238]);
  add(new THREE.SphereGeometry(0.027, 12, 8), new THREE.MeshStandardMaterial({ color: "#161c1a", roughness: 0.24 }), head, [-0.088, -0.01, 0.235]);
  add(new THREE.SphereGeometry(0.027, 12, 8), new THREE.MeshStandardMaterial({ color: "#161c1a", roughness: 0.24 }), head, [0.088, -0.01, 0.235]);
  const nose = add(new THREE.ConeGeometry(0.025, 0.075, 8), skin, head, [0, -0.055, 0.25]); nose.rotation.x = Math.PI / 2;
  add(new THREE.TorusGeometry(0.055, 0.012, 8, 16, Math.PI), new THREE.MeshStandardMaterial({ color: "#9c574f", roughness: 0.5 }), head, [0, -0.12, 0.236], [1.05, 0.55, 1]);

  const torso = new THREE.Group(); torso.position.y = 1.44; avatar.add(torso);
  add(new THREE.CapsuleGeometry(gender === "male" ? 0.36 : 0.32, 0.55, 6, 18), outfit, torso, [0, 0, 0], [gender === "male" ? 1.07 : 0.98, 1, 0.64]);
  add(new THREE.BoxGeometry(0.18, 0.22, 0.025), shirt, torso, [0, 0.2, 0.22]);
  add(new THREE.BoxGeometry(0.5, 0.05, 0.04), shirt, torso, [0, 0.28, 0.19], [1, 1, 0.7]);
  if (gender === "female") {
    add(new THREE.BoxGeometry(0.47, 0.05, 0.04), outfit, torso, [0, -0.12, 0.22], [1, 1, 0.7]);
  }

  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group(); shoulder.position.set(side * 0.36, 1.68, 0); avatar.add(shoulder);
    add(new THREE.SphereGeometry(0.115, 16, 12), outfit, shoulder, [0, 0, 0]);
    const upper = new THREE.Group(); upper.position.y = -0.22; shoulder.add(upper);
    add(capsule(0.095, 0.27), outfit, upper, [0, -0.15, 0]);
    const elbow = new THREE.Group(); elbow.position.y = -0.37; upper.add(elbow);
    add(new THREE.SphereGeometry(0.1, 14, 10), outfit, elbow, [0, 0, 0]);
    const forearm = new THREE.Group(); forearm.position.y = -0.18; elbow.add(forearm);
    add(capsule(0.082, 0.25), outfit, forearm, [0, -0.15, 0]);
    const wrist = new THREE.Group(); wrist.position.y = -0.34; forearm.add(wrist);
    add(new THREE.SphereGeometry(0.09, 14, 10), skin, wrist, [0, -0.03, 0]);
  };
  makeArm(-1); makeArm(1);

  const makeLeg = (side: -1 | 1) => {
    const hip = new THREE.Group(); hip.position.set(side * (gender === "male" ? 0.16 : 0.14), 1.02, 0); avatar.add(hip);
    add(new THREE.SphereGeometry(0.14, 16, 12), trousers, hip, [0, 0, 0]);
    const thigh = new THREE.Group(); thigh.position.y = -0.24; hip.add(thigh);
    add(capsule(gender === "male" ? 0.115 : 0.105, 0.34), trousers, thigh, [0, -0.2, 0]);
    const knee = new THREE.Group(); knee.position.y = -0.49; thigh.add(knee);
    add(new THREE.SphereGeometry(0.11, 14, 10), trousers, knee, [0, 0, 0]);
    const shin = new THREE.Group(); shin.position.y = -0.18; knee.add(shin);
    add(capsule(gender === "male" ? 0.095 : 0.085, 0.35), trousers, shin, [0, -0.2, 0]);
    const ankle = new THREE.Group(); ankle.position.y = -0.48; shin.add(ankle);
    add(new THREE.SphereGeometry(0.08, 14, 10), skin, ankle, [0, 0, 0]);
    add(new THREE.BoxGeometry(0.22, 0.11, 0.36), shoes, ankle, [0, -0.08, 0.09], [1, 1, 1.1]);
  };
  makeLeg(-1); makeLeg(1);
  return avatar;
}

export default function AvatarStudio({
  gender,
  onGenderChange,
  tab,
  onTabChange,
  labels,
  maleReference,
  femaleReference,
}: AvatarStudioProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const modelRef = useRef<THREE.Group | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "fallback">("loading");
  const [controlValue, setControlValue] = useState(54);
  const [secondaryValue, setSecondaryValue] = useState(68);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let disposed = false;
    let frame = 0;
    let mixer: THREE.AnimationMixer | null = null;
    let activePointer: number | null = null;
    let dragging = false;
    let previousX = 0;
    let previousY = 0;
    let last = performance.now();

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(29, 1, 0.01, 100);
    camera.position.set(0, 1.12, 4.7);
    camera.lookAt(0, 1.02, 0);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    mount.appendChild(renderer.domElement);

    const root = new THREE.Group();
    root.rotation.y = -0.22;
    scene.add(root);
    modelRef.current = root;

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(1.22, 48),
      new THREE.MeshStandardMaterial({ color: "#b8c9b7", roughness: 0.88, metalness: 0.02, transparent: true, opacity: 0.46 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.012;
    floor.scale.set(1, 0.58, 1);
    scene.add(floor);

    const hemisphere = new THREE.HemisphereLight("#fff4dc", "#24372d", 2.2);
    scene.add(hemisphere);
    const key = new THREE.DirectionalLight("#ffe1b2", 3.8);
    key.position.set(-3, 5, 4);
    key.castShadow = true;
    scene.add(key);
    const rim = new THREE.PointLight("#9fc7b0", 1.3, 5);
    rim.position.set(2.4, 2.4, -1.2);
    scene.add(rim);

    const resize = () => {
      const width = Math.max(mount.clientWidth, 1);
      const height = Math.max(mount.clientHeight, 1);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(mount);
    resize();

    const loader = new GLTFLoader();
    const modelPath = gender === "male" ? "/models/avatar-male-rigged.glb" : "/models/avatar-female.glb";
    setStatus("loading");
    loader.load(
      modelPath,
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;
        model.traverse((object) => {
          if (!(object instanceof THREE.Mesh)) return;
          object.castShadow = true;
          object.receiveShadow = true;
          if (object.material instanceof THREE.MeshStandardMaterial) {
            object.material.roughness = Math.max(object.material.roughness, 0.42);
          }
        });

        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        const scale = 2.35 / Math.max(size.y, 0.01);
        model.scale.setScalar(scale);
        model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
        root.add(model);

        if (gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(model);
          const idle = gltf.animations.find((clip) => /idle|stand|relax/i.test(clip.name)) ?? gltf.animations[0];
          mixer.clipAction(idle).play();
        }
        setStatus("ready");
      },
      undefined,
      () => {
        if (disposed) return;
        root.add(createFallbackAvatar(gender));
        setStatus("fallback");
      },
    );

    const onPointerDown = (event: PointerEvent) => {
      activePointer = event.pointerId;
      dragging = true;
      previousX = event.clientX;
      previousY = event.clientY;
      mount.setPointerCapture?.(event.pointerId);
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!dragging || activePointer !== event.pointerId) return;
      root.rotation.y += (event.clientX - previousX) * 0.012;
      root.rotation.x = THREE.MathUtils.clamp(root.rotation.x + (event.clientY - previousY) * 0.006, -0.22, 0.22);
      previousX = event.clientX;
      previousY = event.clientY;
    };
    const releasePointer = (event: PointerEvent) => {
      if (activePointer !== event.pointerId) return;
      mount.releasePointerCapture?.(event.pointerId);
      activePointer = null;
      dragging = false;
    };
    mount.addEventListener("pointerdown", onPointerDown);
    mount.addEventListener("pointermove", onPointerMove);
    mount.addEventListener("pointerup", releasePointer);
    mount.addEventListener("pointercancel", releasePointer);
    mount.addEventListener("pointerleave", releasePointer);

    const animate = (now: number) => {
      frame = requestAnimationFrame(animate);
      const delta = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!dragging) root.rotation.y += delta * 0.16;
      mixer?.update(delta);
      renderer.render(scene, camera);
    };
    animate(performance.now());

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      mount.removeEventListener("pointerdown", onPointerDown);
      mount.removeEventListener("pointermove", onPointerMove);
      mount.removeEventListener("pointerup", releasePointer);
      mount.removeEventListener("pointercancel", releasePointer);
      mount.removeEventListener("pointerleave", releasePointer);
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
        else object.material.dispose();
      });
      renderer.dispose();
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
      modelRef.current = null;
    };
  }, [gender]);

  const reference = gender === "male" ? maleReference : femaleReference;

  return (
    <div className="avatar-studio">
      <div ref={mountRef} className={`avatar-preview-shell ${status === "ready" ? "model-ready" : ""}`} aria-label={labels.model}>
        <img className="avatar-reference" src={reference} alt={`${gender} Booklane avatar reference`} />
        {status === "loading" && <span className="avatar-model-status"><Sparkles size={12} /> {labels.loading}</span>}
        {status === "ready" && <span className="avatar-model-status ready"><Sparkles size={12} /> {labels.ready}</span>}
        {status === "fallback" && <span className="avatar-model-status fallback">{labels.fallback}</span>}
        <span className="avatar-turntable-hint">{labels.drag}</span>
      </div>
      <div className="avatar-studio-controls">
        <div className="avatar-gender-tabs">
          <button className={gender === "male" ? "active" : ""} onClick={() => onGenderChange("male")}>{labels.male}</button>
          <button className={gender === "female" ? "active" : ""} onClick={() => onGenderChange("female")}>{labels.female}</button>
        </div>
        <div className="avatar-tabs">
          {tabs.map((item) => <button key={item} className={tab === item ? "active" : ""} onClick={() => onTabChange(item)}>{item}</button>)}
        </div>
        <div className="avatar-controls">
          <span>{tab} {labels.controls}</span>
          <input type="range" min="0" max="100" value={controlValue} onChange={(event) => setControlValue(Number(event.target.value))} aria-label={`${tab} primary control`} />
          <input type="range" min="0" max="100" value={secondaryValue} onChange={(event) => setSecondaryValue(Number(event.target.value))} aria-label={`${tab} secondary control`} />
        </div>
      </div>
    </div>
  );
}
