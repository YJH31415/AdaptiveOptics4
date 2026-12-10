import { useEffect, useRef } from 'react';
import * as THREE from 'three';
type Props = { values: Float32Array; size: number; title: string };
export default function WavefrontSurface({ values, size, title }: Props) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current; if (!el) return;
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#0b1424');
    const camera = new THREE.PerspectiveCamera(42, el.clientWidth / 230, 0.1, 100);
    camera.position.set(1.6, 1.8, 2.2); camera.lookAt(0, 0, 0);
    const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(el.clientWidth, 230); el.appendChild(renderer.domElement);
    const geometry = new THREE.PlaneGeometry(2, 2, size - 1, size - 1); geometry.rotateX(-Math.PI / 2);
    const position = geometry.attributes.position as THREE.BufferAttribute;
    let max = 0; for (const v of values) max = Math.max(max, Math.abs(v)); max = max || 1;
    for (let i = 0; i < position.count; i++) position.setY(i, (values[i] / max) * 0.35);
    position.needsUpdate = true; geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: '#54a9d8', roughness: 0.58, metalness: 0.18, side: THREE.DoubleSide, wireframe: false }));
    scene.add(mesh); scene.add(new THREE.GridHelper(2, 12, '#39516f', '#22344c'));
    scene.add(new THREE.HemisphereLight(0xffffff, 0x24334a, 2));
    const light = new THREE.DirectionalLight(0xffffff, 2); light.position.set(2, 4, 3); scene.add(light);
    renderer.render(scene, camera);
    const resize = () => { if (!el) return; camera.aspect = el.clientWidth / 230; camera.updateProjectionMatrix(); renderer.setSize(el.clientWidth, 230); renderer.render(scene, camera); };
    window.addEventListener('resize', resize);
    return () => { window.removeEventListener('resize', resize); geometry.dispose(); renderer.dispose(); el.removeChild(renderer.domElement); };
  }, [values, size]);
  return <div className="surface-wrap"><div className="surface-title">{title}</div><div ref={host} className="surface-canvas" /></div>;
}