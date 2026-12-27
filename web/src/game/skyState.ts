export const weathers = ['clear', 'cloudy', 'rain', 'storm', 'fog', 'mist', 'wind'] as const;
export type Weather = (typeof weathers)[number];
export const weatherLabels: Record<Weather, string> = {
  clear: 'Clear',
  cloudy: 'Cloudy',
  rain: 'Rain',
  storm: 'Thunderstorm',
  fog: 'Fog',
  mist: 'Coastal mist',
  wind: 'Strong wind',
};
export const stationNames = [
  'Off',
  'Lume FM',
  'Costa Radio',
  'Midnight 88',
  'Radio Ferrovia',
  'Breeze Jazz',
  'Porto News',
] as const;
export const club = { x: -254, z: -185 },
  bar = { x: -244, z: -184.6 },
  decks = { x: -262, z: -185 };
export type Climate = {
  hour: number;
  weather: Weather;
  night: number;
  cloud: number;
  rain: number;
  wet: number;
  mist: number;
  wind: number;
  flash: number;
  windX: number;
  windZ: number;
  sunset: number;
  open: boolean;
};
export type AfterRecord = {
  hour: number;
  day: number;
  speed: 0 | 1 | 4;
  mode: 'auto' | Weather;
  station: number;
  volume: number;
  best: number;
  sets: number;
  earnings: number;
  cloud: number;
  rain: number;
  wet: number;
  mist: number;
  wind: number;
};
export const freshAfter = (): AfterRecord => ({
  day: 1,
  hour: 10.5,
  speed: 1,
  mode: 'auto',
  station: 0,
  volume: 0.68,
  best: 0,
  sets: 0,
  earnings: 0,
  cloud: 0.09,
  rain: 0,
  wet: 0,
  mist: 0,
  wind: 0.14,
});
export const setFee = (rating: number) => (rating >= 90 ? 150 : rating >= 65 ? 90 : rating >= 45 ? 50 : 0);
const keys = Object.keys(freshAfter()) as (keyof AfterRecord)[];
const natural = (n: number) => Number.isSafeInteger(n) && n >= 0;
const ratio = (n: number) => typeof n === 'number' && n >= 0 && n <= 1;
export function validAfter(raw: unknown): raw is AfterRecord {
  if (
    !raw ||
    typeof raw !== 'object' ||
    Object.getPrototypeOf(raw) !== Object.prototype ||
    Reflect.ownKeys(raw).length !== keys.length ||
    !keys.every((k) => Object.prototype.propertyIsEnumerable.call(raw, k))
  )
    return false;
  const v = raw as AfterRecord;
  return (
    natural(v.day) &&
    v.day >= 1 &&
    v.day <= 1e7 &&
    typeof v.hour === 'number' &&
    v.hour >= 0 &&
    v.hour < 24 &&
    [0, 1, 4].includes(v.speed) &&
    (v.mode === 'auto' || weathers.includes(v.mode)) &&
    natural(v.station) &&
    v.station < stationNames.length &&
    natural(v.best) &&
    v.best <= 100 &&
    natural(v.sets) &&
    natural(v.earnings) &&
    (v.sets > 0 || v.best === 0) &&
    v.earnings % 10 === 0 &&
    v.earnings <= v.sets * setFee(v.best) &&
    v.earnings >= setFee(v.best) &&
    [v.volume, v.cloud, v.rain, v.wet, v.mist, v.wind].every(ratio)
  );
}
// The forecast repeats over three days. Stable local time allows a saved night
// drive or a photograph to resume in the same part of a passing front.
const fronts: Weather[][] = [
  ['cloudy', 'fog', 'mist', 'clear', 'clear', 'cloudy', 'clear', 'rain'],
  ['storm', 'rain', 'wind', 'cloudy', 'clear', 'wind', 'clear', 'clear'],
  ['clear', 'mist', 'fog', 'cloudy', 'rain', 'storm', 'cloudy', 'wind'],
];
export function weatherAt(day: number, hour: number): Weather {
  return fronts[(day - 1) % fronts.length][Math.floor(hour / 3)];
}
export const profiles: Record<Weather, readonly number[]> = {
  clear: [0.09, 0, 0, 0.14],
  cloudy: [0.79, 0, 0.055, 0.3],
  rain: [0.9, 0.69, 0.14, 0.51],
  storm: [1, 1, 0.29, 0.94],
  fog: [0.82, 0, 1, 0.09],
  mist: [0.47, 0, 0.58, 0.22],
  wind: [0.37, 0, 0.07, 1],
};
export function timeOfDay(hour: number) {
  const m = Math.floor(hour * 60 + 1e-7) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}
export function ramp(x: number) {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
}
export const openAt = (hour: number) => hour >= 18 || hour < 4;
export function localLight(c: Climate, h: number, weather: Weather, t: number, reduced: boolean) {
  c.hour = h;
  c.weather = weather;
  c.open = openAt(h);
  c.night = 1 - ramp((h - 4.96) / 2.15) * ramp((20.12 - h) / 2.08);
  c.sunset = Math.max(1 - ramp(Math.abs(h - 6.13) / 1.65), 1 - ramp(Math.abs(h - 18.54) / 1.85));
  const angle = 2.38 + 0.44 * Math.sin(t * 0.085) + 0.1 * Math.cos(t * 0.175);
  c.windX = Math.cos(angle);
  c.windZ = Math.sin(angle);
  const beat = (t + 8.4) % 13.6;
  c.flash = reduced || weather !== 'storm' ? 0 : c.rain * Math.max(0, 1 - Math.abs(beat - 10.6) * 3.8);
}
export function initialClimate(): Climate {
  return {
    hour: 10.5,
    weather: 'clear',
    night: 0,
    cloud: 0.09,
    rain: 0,
    wet: 0,
    mist: 0,
    wind: 0.14,
    flash: 0,
    windX: -0.8,
    windZ: 0.6,
    sunset: 0,
    open: false,
  };
}
