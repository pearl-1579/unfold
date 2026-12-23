"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";

export interface Node { title: string; angle: number; ring: number }
interface Props { nodes: Node[]; labels: RefObject<(HTMLDivElement | null)[]>; active: boolean; calm: boolean; light: boolean; onReady(): void }

/** A small room of coloured light panels. Everything metal or glass reflects this, so no image has to be downloaded. */
function useStudio() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const room = new THREE.Scene(); room.background = new THREE.Color("#141236");
    const panel = (c: string, k: number, w: number, h: number, p: [number, number, number]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); room.add(m); };
    panel("#fff3e2", 9, 5, 2.2, [-3, 7, 5]); panel("#8a6bff", 7, 4, 7, [8, 1, 1]); panel("#4fc7dc", 4.5, 3, 6, [-8, -2, 2]); panel("#3a22b8", 4, 9, 4, [0, -8, 3]); panel("#ffffff", 3, 1.2, 6, [4, 3, 8]); panel("#20184f", 2, 14, 14, [0, 0, -9]); panel("#b7a8ff", 1.6, 7, 3, [6, -5, 6]); panel("#7fd6e6", 1.4, 3, 4, [-6, 1, 7]);
    const gen = new THREE.PMREMGenerator(gl), rt = gen.fromScene(room, 0.03); scene.environment = rt.texture; gen.dispose();
    return () => { scene.environment = null; rt.dispose(); room.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); o.material.dispose(); } }); };
  }, [gl, scene]);
}
/** One folded kite with real thickness, hinged at its base. */
function petalGeometry(L: number, w: number, fold: number) {
  const m = L * 0.32, t = 0.045, v: number[] = []; const A = [0, 0, 0], T = [0, L, 0], l = [-w, m, -fold], r = [w, m, -fold], b = (p: number[]) => [p[0], p[1], p[2] - t];
  const tri = (...p: number[][]) => p.forEach((x) => v.push(...x)); tri(A, T, l); tri(A, r, T); tri(b(A), b(l), b(T)); tri(b(A), b(T), b(r)); const side = (p: number[], q: number[]) => { tri(p, q, b(q)); tri(p, b(q), b(p)); }; side(T, l); side(l, A); side(A, r); side(r, T);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
}
const at = (deg: number, r: number, z = 0) => { const a = ((90 - deg) * Math.PI) / 180; return new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, z); };

function Sculpture({ nodes, labels, active, calm, light, onReady }: Props) {
  useStudio(); const { gl, camera, size, invalidate } = useThree(); const root = useRef<THREE.Group>(null), petals = useRef<(THREE.Group | null)[]>([]), rings = useRef<(THREE.Group | null)[]>([]), heart = useRef<THREE.Mesh>(null);
  const want = useRef({ x: 0, y: 0, spin: 0, vx: 0 }), open = useRef(calm ? 1 : 0), target = useRef(1), first = useRef(true), clock = useRef(0);
  const mats = useMemo(() => ({
    steel: new THREE.MeshStandardMaterial({ color: "#d9d3f2", metalness: 1, roughness: 0.2, envMapIntensity: 1.25, flatShading: true, side: THREE.DoubleSide }),
    glass: new THREE.MeshPhysicalMaterial({ color: "#8f78ff", metalness: 0.1, roughness: 0.06, transparent: true, opacity: 0.46, clearcoat: 1, clearcoatRoughness: 0.05, iridescence: light ? 0 : 0.7, iridescenceIOR: 1.35, envMapIntensity: 1.9, flatShading: true, side: THREE.DoubleSide, depthWrite: false }),
    ring: new THREE.MeshPhysicalMaterial({ color: "#b9adff", roughness: 0.04, metalness: 0, transparent: true, opacity: 0.2, clearcoat: 1, envMapIntensity: 2.6, side: THREE.DoubleSide, depthWrite: false }),
    bezel: new THREE.MeshStandardMaterial({ color: "#a59cd0", metalness: 1, roughness: 0.28, envMapIntensity: 1.1 }), tick: new THREE.MeshBasicMaterial({ color: "#c9beff", transparent: true, opacity: 0.55 }),
    orbit: new THREE.MeshBasicMaterial({ color: "#8d7bff", transparent: true, opacity: 0.4 }), node: new THREE.MeshStandardMaterial({ color: "#f6f1ea", emissive: "#a596ff", emissiveIntensity: 0.9, roughness: 0.3 }), core: new THREE.MeshPhysicalMaterial({ color: "#c8f3fa", emissive: "#3fb6cc", emissiveIntensity: 0.55, roughness: 0.05, clearcoat: 1, flatShading: true, envMapIntensity: 2 }),
    link: new THREE.LineBasicMaterial({ color: "#9a8cff", transparent: true, opacity: 0.22 }), dust: new THREE.PointsMaterial({ color: "#c9beff", size: 0.022, transparent: true, opacity: 0.55, sizeAttenuation: true, depthWrite: false }),
  }), [light]);
  const geo = useMemo(() => {
    const seg = light ? 72 : 128; const pos = nodes.map((n) => at(n.angle, 2.32 + n.ring * 0.42, (n.ring - 1) * 0.28)); const pts: THREE.Vector3[] = []; pos.forEach((p, i) => { const near = pos.map((q, j) => [q.distanceTo(p), j] as const).filter(([d, j]) => j > i && d < 1.7).slice(0, 2); near.forEach(([, j]) => pts.push(p, pos[j])); });
    const dust = new Float32Array((light ? 70 : 170) * 3); let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < dust.length; i += 3) { const d = 2 + rnd() * 3.4, a = rnd() * Math.PI * 2; dust[i] = Math.cos(a) * d; dust[i + 1] = Math.sin(a) * d; dust[i + 2] = (rnd() - 0.5) * 3; }
    const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.1, 0.012), mats.tick, 72); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1); for (let i = 0; i < 72; i++) { const p = at(i * 5, 2.03); q.setFromAxisAngle(Z, (-i * 5 * Math.PI) / 180); m.compose(p, q, new THREE.Vector3(1, i % 9 ? 0.55 : 1.25, 1)); ticks.setMatrixAt(i, m); }
    return { long: petalGeometry(1.86, 0.36, 0.3), short: petalGeometry(1.36, 0.34, 0.24), bezel: new THREE.TorusGeometry(2.16, 0.035, light ? 10 : 16, seg), band: new THREE.CylinderGeometry(2.62, 2.62, 0.24, seg, 1, true), band2: new THREE.CylinderGeometry(3.02, 3.02, 0.13, seg, 1, true), orbits: [0, 1, 2].map((i) => new THREE.TorusGeometry(2.32 + i * 0.42, 0.006, 6, seg)), node: new THREE.IcosahedronGeometry(0.052, 1), core: new THREE.OctahedronGeometry(0.2, 0), pos, links: new THREE.BufferGeometry().setFromPoints(pts), dust: new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(dust, 3)), ticks };
  }, [nodes, light, mats]);
  useEffect(() => () => { Object.values(mats).forEach((m) => m.dispose()); }, [mats]);
  useEffect(() => { (camera as THREE.PerspectiveCamera).position.z = size.width < 520 ? 11.6 : 11.2; camera.updateProjectionMatrix(); invalidate(); }, [camera, size, invalidate]);
  useEffect(() => {
    if (calm) return; const el = gl.domElement; let down: { x: number; y: number; moved: number } | null = null;
    const move = (e: PointerEvent) => { if (e.pointerType === "mouse") { want.current.y = (e.clientX / innerWidth - 0.5) * 0.9; want.current.x = (e.clientY / innerHeight - 0.5) * 0.6; } else if (down) { const dx = e.clientX - down.x; down.moved += Math.abs(dx); want.current.vx = dx * 0.012; want.current.spin += dx * 0.012; want.current.x = (e.clientY / innerHeight - 0.5) * 0.5; down.x = e.clientX; } };
    const press = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY, moved: 0 }; }; const up = (e: PointerEvent) => { if (down && e.type === "pointerup" && down.moved < 8 && Math.abs(e.clientX - down.x) < 8 && Math.abs(e.clientY - down.y) < 8) { target.current = 0; setTimeout(() => (target.current = 1), 620); } down = null; };
    addEventListener("pointermove", move, { passive: true }); el.addEventListener("pointerdown", press); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up); return () => { removeEventListener("pointermove", move); el.removeEventListener("pointerdown", press); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); };
  }, [gl, calm]);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05); if (active) clock.current += dt; const t = clock.current, g = root.current; if (!g) return; const k = 1 - Math.exp(-dt * 3.2);
    if (first.current) { first.current = false; onReady(); }
    if (!calm) { open.current += (target.current - open.current) * (1 - Math.exp(-dt * (target.current ? 2.1 : 6))); want.current.vx *= 0.94; want.current.spin += want.current.vx * 0.4; }
    g.rotation.x += (-0.42 + want.current.x + Math.sin(t * 0.5) * 0.04 - g.rotation.x) * k; g.rotation.y += (0.3 + want.current.y - g.rotation.y) * k; if (calm) g.rotation.set(-0.42, 0.3, 0); g.rotation.z = calm ? 0 : -t * 0.05 - want.current.spin;
    petals.current.forEach((p, i) => { if (!p) return; const o = Math.min(1, Math.max(0, open.current * 1.35 - (i % 2 ? 0.05 : 0.2) - i * 0.018)); p.rotation.x = (1 - o) * 1.42 + 0.1 + (calm ? 0 : Math.sin(t * 0.9 + i * 0.8) * 0.022); });
    rings.current.forEach((r, i) => { if (r && !calm) { r.rotation.x = Math.sin(t * (0.22 + i * 0.05) + i) * 0.16 + (i ? 0.5 : -0.3); r.rotation.y = Math.cos(t * (0.18 + i * 0.04) + i * 2) * 0.2; } }); if (heart.current && !calm) heart.current.rotation.y = t * 0.6;
    g.updateMatrixWorld(); const used: [number, number][] = []; labels.current?.forEach((el, i) => { if (!el || !geo.pos[i * 3]) return; v.copy(geo.pos[i * 3]).applyMatrix4(g.matrixWorld).project(camera); const x = (v.x * 0.5 + 0.5) * size.width, y = (-v.y * 0.5 + 0.5) * size.height; el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; const clash = used.some(([a, b]) => Math.abs(a - x) < 170 && Math.abs(b - y) < 32) || x > size.width - 150 || y < 20; if (!clash) used.push([x, y]); el.style.opacity = clash || open.current < 0.6 ? "0" : "1"; });
  });
  return (
    <group ref={root}>
      {Array.from({ length: 8 }, (_, i) => <group key={i} rotation={[0, 0, (-i * Math.PI) / 4]}><group ref={(e) => { petals.current[i] = e; }} position={[0, 0.12, i % 2 ? -0.1 : 0]}><mesh geometry={i % 2 ? geo.short : geo.long} material={i % 2 ? mats.glass : mats.steel} /></group></group>)}
      <mesh ref={heart} geometry={geo.core} material={mats.core} position={[0, 0, 0.16]} /><mesh geometry={geo.bezel} material={mats.bezel} /><primitive object={geo.ticks} />
      {[geo.band, geo.band2].map((b, i) => <group key={i} ref={(e) => { rings.current[i] = e; }} rotation={[i ? 0.5 : -0.3, 0.2, 0]}><mesh geometry={b} material={mats.ring} rotation={[Math.PI / 2, 0, 0]} /></group>)}
      {geo.orbits.map((o, i) => <mesh key={i} geometry={o} material={mats.orbit} position={[0, 0, (i - 1) * 0.28]} />)}{geo.pos.map((p, i) => <mesh key={i} geometry={geo.node} material={mats.node} position={p} scale={i % 3 ? 0.8 : 1.35} />)}<lineSegments geometry={geo.links} material={mats.link} /><points geometry={geo.dust} material={mats.dust} />
    </group>
  );
}
export default function CompassScene(p: Props) {
  return <Canvas frameloop={p.calm ? "demand" : p.active ? "always" : "never"} dpr={[1, p.light ? 1.5 : 1.9]} camera={{ fov: 36, position: [0, 0, 9] }} gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }} style={{ touchAction: "pan-y" }} onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05; }}><Sculpture {...p} /></Canvas>;
}
