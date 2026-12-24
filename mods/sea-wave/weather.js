// Ocean weather presets and live Open-Meteo weather fetcher for Ocean Wave.

import { exec } from "herdr";

export const WEATHERS = [
  { id: "calm", label: "Calm", icon: "○", ampScale: 0, baseScale: 0, speedScale: 0.4 },
  { id: "breeze", label: "Breeze", icon: "〰", ampScale: 0.45, baseScale: 0.55, speedScale: 0.8 },
  { id: "swell", label: "Swell", icon: "≈", ampScale: 1.0, baseScale: 1.0, speedScale: 1.05 },
  { id: "storm", label: "Storm", icon: "⚡", ampScale: 1.85, baseScale: 1.35, speedScale: 1.55 },
];

export const WEATHER_POLL_MS = 10 * 60 * 1000; // refresh every 10 minutes
const DEFAULT_LOCATION = { lat: -6.2088, lon: 106.8456, city: "Jakarta" };

export function pickRandomWeather(currentId) {
  const others = WEATHERS.filter((w) => w.id !== currentId);
  return others[Math.floor(Math.random() * others.length)];
}

// Map Open-Meteo WMO weather_code + wind_speed_10m (km/h) to ocean wave preset.
export function mapOpenMeteoToWeather(weatherCode, windSpeed) {
  if (weatherCode >= 95 || windSpeed >= 28) return WEATHERS[3]; // storm
  if (weatherCode >= 51 || windSpeed >= 16) return WEATHERS[2]; // swell
  if (windSpeed >= 7 || weatherCode >= 2) return WEATHERS[1]; // breeze
  return WEATHERS[0]; // calm
}

async function detectLocation() {
  try {
    const { code, stdout } = await exec("curl", ["-fsSL", "--max-time", "5", "http://ip-api.com/json/?fields=lat,lon,city"]);
    if (code === 0) {
      const data = JSON.parse(stdout);
      if (typeof data.lat === "number" && typeof data.lon === "number") {
        return { lat: data.lat, lon: data.lon, city: data.city || "Local" };
      }
    }
  } catch {
    // Fall back to default coordinates if offline or blocked.
  }
  return DEFAULT_LOCATION;
}

export async function fetchOpenMeteoWeather(cachedLocation = null) {
  const loc = cachedLocation ?? (await detectLocation());
  const url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${loc.lat}&longitude=${loc.lon}` +
    `&current=weather_code,wind_speed_10m,temperature_2m`;

  const { code, stdout, stderr } = await exec("curl", ["-fsSL", "--max-time", "8", url]);
  if (code !== 0) throw new Error(stderr.trim() || `curl exited with ${code}`);

  const json = JSON.parse(stdout);
  const current = json?.current ?? {};
  const weatherCode = Number(current.weather_code ?? 0);
  const windSpeed = Number(current.wind_speed_10m ?? 0);
  const temp = current.temperature_2m != null ? Math.round(Number(current.temperature_2m)) : null;

  return {
    preset: mapOpenMeteoToWeather(weatherCode, windSpeed),
    location: loc,
    temp,
    windSpeed: Math.round(windSpeed),
    weatherCode,
  };
}
