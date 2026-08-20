import * as THREE from 'three';
import { camera } from './scene.js';
import { clickableObjects } from './markers.js';
import { showPopup } from './panel.js';

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

export function initInteraction() {
  window.addEventListener('click', (event) => {
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);

    const intersects = raycaster.intersectObjects(clickableObjects);

    if (intersects.length > 0) {
      const clickedObject = intersects[0].object;
      showPopup(clickedObject.userData.title, clickedObject.userData.details);
    }
  });
}