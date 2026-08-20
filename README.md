# 🌕 Apollo Moonquake Map 3D 

An interactive 3D digital moon globe built for the **NASA Space Apps Challenge ("Make a Moonquake Map")**. This application visualizes lunar seismic data transmitted back to Earth by the Passive Seismic Experiments (PSE) left behind during the **Apollo 11, 12, 14, 15, 16, and 17** missions.

![NASA Space Apps](https://img.shields.io/badge/NASA%20Space%20Apps-2026-blue)
![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688)
![Three.js](https://img.shields.io/badge/Frontend-Three.js-black)
![Supabase](https://img.shields.io/badge/Database-Supabase%20%2F%20PostgreSQL-3ECF8E)

---

## 🚀 Features

* **3D Lunar Globe:** Interactive WebGL moon globe rendered in high resolution using Three.js and GLTF/GLB models.
* **Apollo Landing Site Mapping:** Highlights the 6 Apollo surface mission locations (Apollo 11, 12, 14, 15, 16, and 17) where EASEP/ALSEP instruments were deployed.
* **Pulsing Radar Epicenters:** Real-time animated pulse rings marking seismic events (deep/shallow moonquakes and artificial impacts).
* **Interactive Raycasting:** Click on any landing site or seismic marker to open a detailed overlay card with mission metadata, coordinates, magnitude, and depth readings.
* **FastAPI Microservice:** Asynchronous Python API serving coordinates and seismic datasets fetched directly from a managed PostgreSQL database.
* **Automated Data Pipeline:** Custom Python preprocessing pipeline standardizing historical NASA Planetary Data System (PDS) catalogs into unified ISO-8601 timestamps and geospatial records.

---

## 📂 Project Directory Structure

```text
Moonquake_Map2.0/
│
├── index.html                    # Main HTML UI with NASA Space Apps overlay & legend
├── main.py                       # FastAPI backend serving Apollo sites and seismic endpoints
├── clean_data.py                 # Data engineering script for parsing & merging NASA catalogs
├── cleaned_moonquakes_master.csv # Processed master dataset ready for database ingestion
├── .env.example                  # Template for Supabase URL and API key configuration
├── README.md                     # Project documentation
│
├── js/                           # Frontend logic, split into small modules
│   ├── app.js                    # Entry point — starts everything, loads data in order
│   ├── scene.js                  # Three.js scene, camera, renderer, lights, starfield
│   ├── moon.js                   # Loads the Moon 3D model
│   ├── api.js                    # Fetches data from the FastAPI backend
│   ├── markers.js                # Creates Apollo & moonquake markers/rings
│   ├── layers.js                 # Show/hide checkboxes for each marker layer
│   ├── interaction.js            # Handles clicking on markers
│   ├── panel.js                  # Shows the popup info card
│   └── animation.js              # Runs the render/animation loop
│
└── models/
    └── moon.glb                  # 3D Lunar Mesh model
```

---

## 💻 How to Run

### Step 1: Clone the Repository
```bash
git clone https://github.com/KevinHirosh11/Moonquake_Map2.0.git
cd Moonquake_Map2.0
```

### Step 2: Configure Environment Variables
Create a `.env` file in the root directory and add your Supabase credentials:
```env
SUPABASE_URL=https://vmcugfolitmzcolzottp.supabase.co
SUPABASE_KEY=your_supabase_publishable_or_anon_key
```

### Step 3: Install Python Dependencies
```bash
pip install fastapi uvicorn pydantic supabase python-dotenv pandas numpy
```

### Step 4: Start the FastAPI Backend Server
```bash
python -m uvicorn main:app --reload
```
The API server will run at `http://127.0.0.1:8000`. Interactive API documentation is available at `http://127.0.0.1:8000/docs`.

### Step 5: Run the Frontend
Open `index.html` in a web browser using a local development server (such as VS Code **Live Server** or `python -m http.server 3000`).

---

## 📡 API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/` | Serves root status and health check |
| `GET` | `/api/moonquakes` | Retrieves all seismic records (timestamps, coordinates, depth, magnitude, type) |
| `GET` | `/api/apollo-sites` | Retrieves the 6 Apollo surface landing coordinates and metadata |
| `GET` | `/docs` | Interactive Swagger UI API documentation |

---

## 🧰 Tech Stack

* **Frontend:** Three.js, WebGL, HTML5, CSS3, JavaScript (ES6+)
* **Backend:** FastAPI, Python 3, Uvicorn, Pydantic
* **Database & Auth:** Supabase, PostgreSQL
* **Data Processing:** Pandas, NumPy
* **Data Source:** NASA Planetary Data System (PDS) Apollo Passive Seismic Experiment Catalogs