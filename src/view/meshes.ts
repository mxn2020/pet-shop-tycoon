import * as THREE from "three";
import { config } from "../sim/config";

export const hex = (value: string): number => Number.parseInt(value.slice(1), 16);

export function box(w: number, h: number, d: number, color: string): THREE.Mesh {
  return new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshLambertMaterial({ color: hex(color) }),
  );
}

export function petGroup(): THREE.Group {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.28, 0.12),
    new THREE.MeshLambertMaterial({ color: 0xffffff }),
  );
  body.name = "body";
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 10, 8),
    new THREE.MeshLambertMaterial({ color: 0xffffff }),
  );
  head.position.x = 0.3;
  head.name = "head";
  const eye = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 8, 6),
    new THREE.MeshLambertMaterial({ color: hex(config.palette.eye) }),
  );
  eye.position.set(0.4, 0.06, 0.08);
  eye.name = "eye";
  const spot = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 6, 6),
    new THREE.MeshLambertMaterial({ color: hex(config.palette.spot) }),
  );
  spot.position.set(0.02, 0.08, 0.08);
  spot.name = "spot";
  group.add(body);
  group.add(head);
  group.add(eye);
  group.add(spot);
  return group;
}

export function person(): THREE.Group {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.62, 0.12),
    new THREE.MeshLambertMaterial({ color: hex(config.palette.customer) }),
  );
  body.name = "body";
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 10, 8),
    new THREE.MeshLambertMaterial({ color: hex(config.palette.cream) }),
  );
  head.position.set(0.24, 0.4, 0);
  head.name = "head";
  const hat = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.08, 0.12),
    new THREE.MeshLambertMaterial({ color: hex(config.palette.vip) }),
  );
  hat.position.set(0.24, 0.58, 0);
  hat.name = "hat";
  const mark = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 8, 8),
    new THREE.MeshLambertMaterial({ color: hex(config.palette.coin) }),
  );
  mark.position.set(0, 0.9, 0.12);
  mark.name = "mark";
  group.add(body);
  group.add(head);
  group.add(hat);
  group.add(mark);
  return group;
}

export function eggMesh(): THREE.Mesh {
  return new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 10, 8),
    new THREE.MeshLambertMaterial({ color: hex(config.palette.egg) }),
  );
}
