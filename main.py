import os
import json
import urllib.request
import urllib.parse

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from supabase import create_client, Client

# Load SUPABASE_URL / SUPABASE_KEY from .env
load_dotenv()

SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    raise RuntimeError(
        "SUPABASE_URL and SUPABASE_KEY must be set. "
        "Create a .env file (see .env.example)."
    )

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

app = FastAPI(
    title="Make a Moonquake Map API",
    description="Backend for mapping Apollo seismic data onto a 3D lunar globe.",
    version="1.0.0"
)



app.mount("/models", StaticFiles(directory="models"), name="models")
app.mount("/js", StaticFiles(directory="js"), name="js")


@app.get("/")
def serve_frontend():
    return FileResponse("index.html")


@app.get("/app.js")
def serve_app():
    return FileResponse("/app.js", media_type="text/javascript")



app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)




class LandingSite(BaseModel):
    mission: str
    latitude: float
    longitude: float
    instrument: str


class Moonquake(BaseModel):
    event_timestamp: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    magnitude: Optional[float] = None
    depth_km: Optional[float] = None
    event_type: Optional[str] = "Unknown"



@app.get(
    "/api/landing-sites",
    response_model=List[LandingSite]
)
def get_landing_sites():
    try:
        response = (
            supabase.table("landing_sites")
            .select("mission, latitude, longitude, instrument")
            .execute()
        )
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Could not reach Supabase: {exc}"
        )

    return response.data


@app.get(
    "/api/moonquakes",
    response_model=List[Moonquake]
)
def get_moonquakes():
    try:
        response = (
            supabase.table("moonquakes")
            .select(
                "event_timestamp, latitude, longitude, "
                "magnitude, depth_km, event_type"
            )
            .execute()
        )
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Could not reach Supabase: {exc}"
        )

    quakes = response.data

    return quakes
import functools
import time

NASA_CAD_CACHE = {"data": None, "timestamp": 0}
CACHE_TTL_SECONDS = 3600 # 1 hour

@app.get("/api/nasa/cad")
def get_nasa_cad():
    if NASA_CAD_CACHE["data"] and (time.time() - NASA_CAD_CACHE["timestamp"] < CACHE_TTL_SECONDS):
        return NASA_CAD_CACHE["data"]
        
    url = "https://ssd-api.jpl.nasa.gov/cad.api?dist-max=15LD&date-min=now"
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    try:
        with urllib.request.urlopen(req) as response:
            data = json.loads(response.read().decode())
            NASA_CAD_CACHE["data"] = data
            NASA_CAD_CACHE["timestamp"] = time.time()
            return data
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))

@app.get("/api/nasa/horizons")
@functools.lru_cache(maxsize=128)
def get_nasa_horizons(des: str, start: str, stop: str):
    encoded_des = urllib.parse.quote(f"'{des}'")
    url = f"https://ssd.jpl.nasa.gov/api/horizons.api?format=json&COMMAND={encoded_des}&CENTER='@301'&MAKE_EPHEM='YES'&EPHEM_TYPE='VECTORS'&START_TIME='{start}'&STOP_TIME='{stop}'&STEP_SIZE='2%20h'&CSV_FORMAT='YES'"
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    try:
        with urllib.request.urlopen(req) as response:
            return json.loads(response.read().decode())
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
