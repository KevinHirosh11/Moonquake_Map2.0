import { scene, camera, renderer, controls } from './scene.js';
import { pulseRings } from './markers.js';
import { updateAsteroids } from './asteroids.js';

function updatePulseRings() {
  pulseRings.forEach((pulse) => {
    const ring = pulse.object;

    if (!ring.visible) {
      return;
    }

    ring.scale.x += 0.015;
    ring.scale.y += 0.015;
    ring.material.opacity -= 0.012;

    if (ring.material.opacity <= 0) {
      ring.scale.set(1, 1, 1);
      ring.material.opacity = 0.8;
    }
  });
}

export function startAnimationLoop() {
  function animate() {
    requestAnimationFrame(animate);

    updatePulseRings();
    updateAsteroids();
    controls.update();
    renderer.render(scene, camera);
  }

  animate();
}