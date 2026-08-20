import * as THREE from 'three';
import { scene } from './scene.js';

// All clickable markers
export const clickableObjects = [];

// Apollo markers
export const apolloObjects = [];

// Moonquake markers
export const shallowObjects = [];
export const deepObjects = [];
export const impactObjects = [];

// Pulse rings
export const pulseRings = [];

export function latLonToVector3(lat, lon, radius) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);

  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);

  return new THREE.Vector3(x, y, z);
}

export function getQuakeColor(eventType) {
  switch (eventType) {
    case 'shallow':
      return 0xff3333;
    case 'deep':
      return 0xff9f43;
    case 'artificial_impact':
      return 0xb56cff;
    default:
      return 0xffffff;
  }
}

export function createApolloMarkers(sites, moonRadius) {
  sites.forEach((site) => {
    const geometry = new THREE.SphereGeometry(moonRadius * 0.025, 20, 20);
    const material = new THREE.MeshBasicMaterial({ color: 0x00ffcc });
    const marker = new THREE.Mesh(geometry, material);

    const position = latLonToVector3(site.latitude, site.longitude, moonRadius * 1.03);
    marker.position.copy(position);

    marker.userData = {
      title: site.mission,
      details: `
        Instrument: ${site.instrument}<br>
        Latitude: ${site.latitude}°<br>
        Longitude: ${site.longitude}°
      `
    };

    scene.add(marker);
    clickableObjects.push(marker);
    apolloObjects.push(marker);
  });
}

function updateQuakeCounts(quakes) {
  let shallowCount = 0;
  let deepCount = 0;
  let impactCount = 0;

  quakes.forEach((quake) => {
    if (quake.event_type === 'shallow') shallowCount++;
    else if (quake.event_type === 'deep') deepCount++;
    else if (quake.event_type === 'artificial_impact') impactCount++;
  });

  const quakeCount = document.getElementById('quake-count');
  const shallowCountElement = document.getElementById('shallow-count');
  const deepCountElement = document.getElementById('deep-count');
  const impactCountElement = document.getElementById('impact-count');

  if (quakeCount) quakeCount.textContent = quakes.length;
  if (shallowCountElement) shallowCountElement.textContent = `${shallowCount} events`;
  if (deepCountElement) deepCountElement.textContent = `${deepCount} events`;
  if (impactCountElement) impactCountElement.textContent = `${impactCount} events`;
}

export function createQuakeMarkers(quakes, moonRadius) {
  updateQuakeCounts(quakes);

  quakes.forEach((quake) => {
    // Ignore records without coordinates
    if (
      quake.latitude === null ||
      quake.latitude === undefined ||
      quake.longitude === null ||
      quake.longitude === undefined
    ) {
      console.warn('Skipping quake without coordinates:', quake);
      return;
    }

    const position = latLonToVector3(
      Number(quake.latitude),
      Number(quake.longitude),
      moonRadius * 1.06
    );

    const markerColor = getQuakeColor(quake.event_type);

    const geometry = new THREE.SphereGeometry(moonRadius * 0.025, 20, 20);
    const material = new THREE.MeshBasicMaterial({ color: markerColor });
    const marker = new THREE.Mesh(geometry, material);
    marker.position.copy(position);

    marker.userData = {
      title: quake.event_type,
      details: `
        Date: ${quake.event_timestamp ?? 'Unknown'}<br>
        Latitude: ${quake.latitude}°<br>
        Longitude: ${quake.longitude}°<br>
        Magnitude: ${quake.magnitude ?? 'N/A'}<br>
        Depth: ${quake.depth_km ?? 'N/A'} km
      `
    };

    scene.add(marker);
    clickableObjects.push(marker);

    if (quake.event_type === 'shallow') {
      shallowObjects.push(marker);
    } else if (quake.event_type === 'deep') {
      deepObjects.push(marker);
    } else if (quake.event_type === 'artificial_impact') {
      impactObjects.push(marker);
    }

    const ringGeometry = new THREE.RingGeometry(moonRadius * 0.03, moonRadius * 0.06, 32);
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: markerColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8
    });

    const ring = new THREE.Mesh(ringGeometry, ringMaterial);
    ring.position.copy(position);
    ring.lookAt(0, 0, 0);

    scene.add(ring);
    pulseRings.push({ object: ring, type: quake.event_type });
  });
}