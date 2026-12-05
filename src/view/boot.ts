import * as THREE from "three";
import { config } from "../sim/config";
import { box, eggMesh, hex, person, petGroup } from "./meshes";
import type { Hit } from "./types";

export interface View {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
  wall: THREE.Mesh;
  floor: THREE.Mesh;
  counter: THREE.Mesh;
  lamp: THREE.Mesh;
  plant: THREE.Mesh;
  banner: THREE.Mesh;
  cafe: THREE.Mesh;
  spa: THREE.Mesh;
  door: THREE.Mesh;
  cages: THREE.Mesh[];
  dens: THREE.Mesh[];
  nests: THREE.Mesh[];
  pets: THREE.Group[];
  eggs: THREE.Mesh[];
  customers: THREE.Group[];
  hits: Hit[];
}

export function makeView(canvas: HTMLCanvasElement): View {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(hex(config.palette.cream));
  const camera = new THREE.OrthographicCamera(
    -config.layout.halfW,
    config.layout.halfW,
    config.layout.halfH,
    -config.layout.halfH,
    config.layout.near,
    config.layout.far,
  );
  camera.position.set(0, 0, config.layout.camZ);
  camera.lookAt(0, 0, 0);
  scene.add(new THREE.AmbientLight(0xffffff, 0.9));
  const sun = new THREE.DirectionalLight(0xffffff, 0.55);
  sun.position.set(2, 4, 10);
  scene.add(sun);
  const wall = box(15.4, 6.4, 0.2, config.palette.wall);
  wall.position.set(0, 0.7, -0.3);
  const floor = box(15.4, 2.6, 0.2, config.palette.floor);
  floor.position.set(0, -3.15, -0.2);
  const counter = box(2.6, 0.7, 0.3, config.palette.counter);
  counter.position.set(config.layout.counterX, config.layout.counterY, 0.1);
  const lamp = box(0.4, 0.35, 0.2, config.palette.yellow);
  lamp.position.set(config.layout.lampX, config.layout.lampY, 0.2);
  const plant = box(0.45, 0.7, 0.2, config.palette.plant);
  plant.position.set(config.layout.plantX, config.layout.plantY, 0.2);
  const banner = box(1.6, 0.35, 0.08, config.palette.banner);
  banner.position.set(config.layout.bannerX, config.layout.bannerY, 0.25);
  const cafe = box(0.7, 1.5, 0.16, config.palette.lock);
  cafe.position.set(config.layout.cafeX, config.layout.cafeY, 0.1);
  const spa = box(0.7, 1.3, 0.16, config.palette.lock);
  spa.position.set(config.layout.spaX, config.layout.spaY, 0.1);
  const door = box(0.7, 1.5, 0.16, config.palette.wood);
  door.position.set(config.layout.doorX, config.layout.doorY, 0.05);
  scene.add(wall, floor, counter, lamp, plant, banner, cafe, spa, door);
  const cages = pool(scene, 12, () => box(1.25, 1.05, 0.12, config.palette.cage));
  const dens = pool(scene, 3, () => box(1.15, 0.85, 0.12, config.palette.den));
  const nests = pool(scene, 3, () => box(0.9, 0.7, 0.12, config.palette.nest));
  const pets = pool(scene, 16, petGroup);
  const eggs = pool(scene, 6, eggMesh);
  const customers = pool(scene, 3, person);
  return {
    renderer, scene, camera, wall, floor, counter, lamp, plant, banner, cafe, spa, door,
    cages, dens, nests, pets, eggs, customers, hits: [],
  };
}

function pool<T extends THREE.Object3D>(scene: THREE.Scene, count: number, make: () => T): T[] {
  const list: T[] = [];
  for (let i = 0; i < count; i += 1) {
    const mesh = make();
    mesh.visible = false;
    scene.add(mesh);
    list.push(mesh);
  }
  return list;
}
