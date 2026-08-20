export async function fetchLandingSites() {
  const response = await fetch('/api/landing-sites');

  if (!response.ok) {
    throw new Error(`Landing site API returned ${response.status}`);
  }

  const sites = await response.json();
  console.log('Apollo sites loaded:', sites.length);
  return sites;
}

export async function fetchMoonquakes() {
  const response = await fetch('/api/moonquakes');

  if (!response.ok) {
    throw new Error(`Moonquake API returned ${response.status}`);
  }

  const quakes = await response.json();
  console.log('Moonquakes loaded:', quakes.length);
  return quakes;
}