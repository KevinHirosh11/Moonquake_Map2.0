import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { scene } from './scene.js';

const loader = new GLTFLoader();

// Loads the Moon model and resolves with the mesh + its computed radius
export function loadMoon() {
  return new Promise((resolve, reject) => {
    loader.load(
      './models/moon.glb',

      (gltf) => {
        const moonMesh = gltf.scene;

        // Make Moon 25% larger
        moonMesh.scale.set(1.25, 1.25, 1.25);
        scene.add(moonMesh);

        console.log('Moon GLB loaded successfully!');

        const box = new THREE.Box3().setFromObject(moonMesh);
        const size = new THREE.Vector3();
        box.getSize(size);

        const moonRadius = Math.min(size.x, size.y, size.z) / 2;
        console.log('Moon radius:', moonRadius);

        resolve({ moonMesh, moonRadius });
      },

      undefined,

      (error) => {
        console.error('Error loading Moon GLB:', error);
        reject(error);
      }
    );
  });
}