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