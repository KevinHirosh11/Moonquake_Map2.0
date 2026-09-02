import * as THREE from 'three';
import { scene } from './scene.js';
import { clickableObjects } from './markers.js';

let asteroidsGroup = new THREE.Group();
scene.add(asteroidsGroup);
let animationMeshes = [];

let isPlaying = false;

// Setup play button listener once this module is loaded
const playBtn = document.getElementById('btn-play');
if (playBtn) {
  playBtn.addEventListener('click', () => {
    isPlaying = !isPlaying;
    playBtn.textContent = isPlaying ? "⏸ Pause" : "▶ Auto-Play";
    playBtn.style.background = isPlaying ? "#475569" : "#334155";
  });
}

// This will be called from the animation loop
export function updateAsteroids() {
  const slider = document.getElementById('time-slider');
  if (!slider) return;
  
  // If auto-playing, advance the slider automatically
  if (isPlaying) {
    let val = parseFloat(slider.value);
    val += 0.0015; // Animation speed
    if (val > 1) val = 0; // Loop back to start when reaching 30 days
    slider.value = val;
  }
  
  // t goes from 0 (Start of pathway / Right Now) to 1 (End of pathway / +30 Days)
  const t = parseFloat(slider.value);
  
  animationMeshes.forEach(item => {
    // Position the asteroid at the exact point in time on its path
    item.curve.getPoint(t, item.mesh.position);
  });
}

export async function detectAsteroids(moonRadius) {
  const btn = document.getElementById('btn-detect');
  
  // Toggle OFF if currently visible
  if (asteroidsGroup.visible && animationMeshes.length > 0) {
    asteroidsGroup.visible = false;
    btn.textContent = "Show Asteroids";
    btn.style.background = "#00ffcc";
    document.getElementById('time-control').style.display = 'none';
    return;
  }
  
  // Toggle ON if previously fetched and hidden
  if (!asteroidsGroup.visible && animationMeshes.length > 0) {
    asteroidsGroup.visible = true;
    btn.textContent = `Hide Asteroids (${animationMeshes.length} found)`;
    btn.style.background = "#00ffcc";
    document.getElementById('time-control').style.display = 'block';
    return;
  }

  console.log("Fetching Near-Earth Objects from NASA NeoWs / SBDB CAD API...");
  btn.textContent = "Scanning...";
  btn.style.background = "#ff9f43";
  
  try {
    // 1. Fetch objects within 15 Lunar Distances (Via local proxy)
    const cadUrl = '/api/nasa/cad';
    const response = await fetch(cadUrl);
    const cadData = await response.json();
    
    if (!cadData.data || cadData.data.length === 0) {
      console.log("No asteroids found near the Moon currently.");
      btn.textContent = "Detect Asteroids (0 found)";
      btn.style.background = "#00ffcc";
      return;
    }
    
    // Clear previous safely
    while (asteroidsGroup.children.length > 0) { 
      asteroidsGroup.remove(asteroidsGroup.children[0]); 
    }
    animationMeshes = [];

    // Take top 5 to avoid overwhelming the Horizons API or the scene
    const topAsteroids = cadData.data.slice(0, 5);
    
    const today = new Date();
    const future = new Date(today);
    future.setDate(future.getDate() + 30); 
    
    const startStr = today.toISOString().split('T')[0];
    const stopStr = future.toISOString().split('T')[0];
    
    let count = 0;

    // Fetch all 5 trajectories in parallel for blazing fast performance!
    await Promise.all(topAsteroids.map(async (ast) => {
      const des = ast[0]; // e.g. "2024 PT5"
      console.log(`Fetching 3D trajectory for ${des}...`);
      
      // 2. Fetch Exact 3D Path from JPL Horizons via local proxy
      const encodedDes = encodeURIComponent(des);
      const horizonsUrl = `/api/nasa/horizons?des=${encodedDes}&start=${startStr}&stop=${stopStr}`;

      try {
        const hResponse = await fetch(horizonsUrl);
        const hData = await hResponse.json();
        
        if (hData.result && hData.result.includes('$$SOE')) {
          const ephemText = hData.result.split('$$SOE')[1].split('$$EOE')[0];
          const rows = ephemText.trim().split('\n');
          
          const points = [];
          rows.forEach(row => {
            if (!row.trim()) return;
            const cols = row.split(',');
            if (cols.length < 5) return;
            
            // X, Y, Z in Kilometers
            const x_km = parseFloat(cols[2]);
            const y_km = parseFloat(cols[3]);
            const z_km = parseFloat(cols[4]);
            
            if (!isNaN(x_km) && !isNaN(y_km) && !isNaN(z_km)) {
              // Scale km to Three.js units (moon radius = 1737.4 km)
              // Multiply by 0.001 to artificially bring them 1000x closer so they fit perfectly on the screen!
              const scale = (moonRadius / 1737.4) * 0.001; 
              points.push(new THREE.Vector3(x_km * scale, y_km * scale, z_km * scale));
            }
          });
          
          if (points.length > 1) {
            // Create a smooth curve through the points
            const curve = new THREE.CatmullRomCurve3(points);
            
            // Draw the pathway line (Bright cyan so it's very visible)
            const pathGeom = new THREE.BufferGeometry().setFromPoints(curve.getPoints(300));
            const pathMat = new THREE.LineBasicMaterial({ color: 0x00ffcc, transparent: true, opacity: 0.6 });
            const pathLine = new THREE.Line(pathGeom, pathMat);
            asteroidsGroup.add(pathLine);
            
            // Create the asteroid object (Make it bigger so it's visible)
            const astGeom = new THREE.SphereGeometry(moonRadius * 0.08, 16, 16);
            const astMat = new THREE.MeshBasicMaterial({ color: 0xff9f43 }); // Orange/Yellow
            const asteroidMesh = new THREE.Mesh(astGeom, astMat);
            
            // Add a dynamic glow effect so it illuminates the Moon as it flies past!
            const glowLight = new THREE.PointLight(0xff9f43, 2, 5); // Color, Intensity, Distance
            asteroidMesh.add(glowLight);
            
            // Make the popup dynamic to show real-time distance using a getter
            asteroidMesh.userData = { 
              title: `Asteroid ${des}`, 
              get details() {
                const slider = document.getElementById('time-slider');
                const t = slider ? parseFloat(slider.value) : 0;
                const days = Math.round(t * 30);
                
                // Calculate exact distance based on current 3D position
                const scale = (moonRadius / 1737.4) * 0.001; 
                const distKm = asteroidMesh.position.length() / scale;
                const distLd = (distKm / 384400).toFixed(2);
                
                return `<b>Time:</b> +${days} days from now<br><b>Distance to Moon:</b> ${distLd} Lunar Distances (${Math.round(distKm).toLocaleString()} km)<br><b>Speed:</b> ~${parseFloat(ast[7]).toFixed(2)} km/s<br><br><i>Data provided by NASA JPL Horizons API.</i>`;
              }
            };
            
            asteroidsGroup.add(asteroidMesh);
            animationMeshes.push({ mesh: asteroidMesh, curve: curve });
            clickableObjects.push(asteroidMesh);
            count++;
          }
        }
      } catch (err) {
        console.warn(`Failed to fetch Horizons data for ${des}:`, err);
      }
    }));
    
    console.log(`Successfully mapped ${count} asteroids.`);
    btn.textContent = `Hide Asteroids (${count} found)`;
    btn.style.background = "#00ffcc";
    asteroidsGroup.visible = true;
    
    // Unhide the time slider control
    document.getElementById('time-control').style.display = 'block';
    
  } catch (err) {
    console.error("Asteroid detection failed:", err);
    btn.textContent = "Error: " + err.message.substring(0, 20);
    btn.style.background = "#ff3333";
  }
}
