import { initScene } from './scene.js';
import { loadMoon } from './moon.js';
import { fetchLandingSites, fetchMoonquakes } from './api.js';
import { createApolloMarkers, createQuakeMarkers } from './markers.js';
import { initLayerControls } from './layers.js';
import { initInteraction } from './interaction.js';
import { startAnimationLoop } from './animation.js';

async function init() {
  initScene();
  initLayerControls();
  initInteraction();
  startAnimationLoop();

  document.getElementById('btn-detect').addEventListener('click', async () => {
    if (moonRadius) {
      const { detectAsteroids } = await import('./asteroids.js');
      detectAsteroids(moonRadius);
    } else {
      console.warn("Moon not loaded yet.");
    }
  });

  let moonRadius;

  try {
    ({ moonRadius } = await loadMoon());
  } catch (error) {
    // Load error already logged in moon.js; nothing more to do without the Moon mesh.
    return;
  }

  try {
    const sites = await fetchLandingSites();
    createApolloMarkers(sites, moonRadius);
  } catch (error) {
    console.error('Apollo site loading failed:', error);
  }

  try {
    const quakes = await fetchMoonquakes();
    createQuakeMarkers(quakes, moonRadius);
  } catch (error) {
    console.error('Moonquake loading failed:', error);
  }
}

init();