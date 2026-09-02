import * as THREE from 'three';
import { scene } from './scene.js';

let asteroidsGroup = new THREE.Group();
scene.add(asteroidsGroup);
let animationMeshes = [];

// This will be called from the animation loop if we export an update function
export function updateAsteroids() {
  const time = Date.now() * 0.001; // seconds
  
  animationMeshes.forEach(item => {
    // move asteroid along the curve
    const loopDuration = 10; // 10 seconds to complete the flyby
    let t = (time % loopDuration) / loopDuration;
    
    // Get the point on the path (t goes from 0 to 1)
    item.curve.getPoint(t, item.mesh.position);
  });
}

export async function detectAsteroids(moonRadius) {
  console.log("Fetching Near-Earth Objects from NASA NeoWs / SBDB CAD API...");
  const btn = document.getElementById('btn-detect');
  btn.textContent = "Scanning...";
  btn.style.background = "#ff9f43";
  
  try {
    // 1. Fetch objects within 15 Lunar Distances
    const cadUrl = 'https://ssd-api.jpl.nasa.gov/cad.api?dist-max=15LD&date-min=now';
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
    future.setDate(future.getDate() + 5); 
    
    const startStr = today.toISOString().split('T')[0];
    const stopStr = future.toISOString().split('T')[0];
    
    let count = 0;

    for (const ast of topAsteroids) {
      const des = ast[0]; // e.g. "2024 PT5"
      console.log(`Fetching 3D trajectory for ${des}...`);
      
      // 2. Fetch Exact 3D Path from JPL Horizons - Must encode spaces!
      const encodedDes = encodeURIComponent(`'${des}'`);
      
      const horizonsUrl = `https://ssd.jpl.nasa.gov/api/horizons.api` + 
        `?format=json` +
        `&COMMAND=${encodedDes}` + 
        `&CENTER='@301'` + 
        `&MAKE_EPHEM='YES'` + 
        `&EPHEM_TYPE='VECTORS'` + 
        `&START_TIME='${startStr}'` + 
        `&STOP_TIME='${stopStr}'` + 
        `&STEP_SIZE='2 h'` + 
        `&CSV_FORMAT='YES'`;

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
              const scale = moonRadius / 1737.4; 
              points.push(new THREE.Vector3(x_km * scale, y_km * scale, z_km * scale));
            }
          });
          
          if (points.length > 1) {
            // Create a smooth curve through the points
            const curve = new THREE.CatmullRomCurve3(points);
            
            // Draw the pathway line
            const pathGeom = new THREE.BufferGeometry().setFromPoints(curve.getPoints(100));
            const pathMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3 });
            const pathLine = new THREE.Line(pathGeom, pathMat);
            asteroidsGroup.add(pathLine);
            
            // Create the asteroid object
            const astGeom = new THREE.SphereGeometry(moonRadius * 0.05, 16, 16);
            const astMat = new THREE.MeshBasicMaterial({ color: 0xff3333 });
            const asteroidMesh = new THREE.Mesh(astGeom, astMat);
            
            // Set arbitrary user data for clicking (optional)
            asteroidMesh.userData = { title: `Asteroid ${des}`, details: 'Passing near Earth/Moon system.' };
            
            asteroidsGroup.add(asteroidMesh);
            animationMeshes.push({ mesh: asteroidMesh, curve: curve });
            count++;
          }
        }
      } catch (err) {
        console.warn(`Failed to fetch Horizons data for ${des}:`, err);
      }
    }
    
    console.log(`Successfully mapped ${count} asteroids.`);
    btn.textContent = `Detect Asteroids (${count} found)`;
    btn.style.background = "#00ffcc";
    
  } catch (err) {
    console.error("Asteroid detection failed:", err);
    btn.textContent = "Error: " + err.message.substring(0, 20);
    btn.style.background = "#ff3333";
  }
}
