// Map Play route links.
//
// A shared route lives entirely in the URL fragment, which browsers never send to the
// server: https://wildbrains.github.io/mapplay/r/#1.w.<points>
//
//   1         format version
//   w|r|b|d   travel mode: walk, run, bike, drive
//   <points>  latitude/longitude pairs, 5 decimals, each the difference from the previous
//             point, zigzag-encoded, cut into 5-bit groups (lowest first, 0x20 = more follows)
//             and written in the base64url alphabet. This is Google's polyline algorithm
//             with a URL-safe alphabet. The iOS app has the same codec (RouteLink.swift).

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const INDEX = Object.fromEntries([...ALPHABET].map((c, i) => [c, i]));

export const MODES = {
  w: { key: 'walk', label: 'Walk', metersPerHour: 5000 },
  r: { key: 'run', label: 'Run', metersPerHour: 10000 },
  b: { key: 'bike', label: 'Bike', metersPerHour: 25000 },
  d: { key: 'drive', label: 'Drive', metersPerHour: 40000 },
};

const MAX_POINTS = 20000;

function encodeNumber(value, out) {
  let v = value < 0 ? ~(value << 1) : value << 1;
  while (v >= 0x20) {
    out.push(ALPHABET[(v & 0x1f) | 0x20]);
    v >>>= 5;
  }
  out.push(ALPHABET[v]);
}

/** @param {Array<[number, number]>} points [lat, lon] pairs */
export function encodeRoute(points, mode = 'w') {
  const out = [];
  let lastLat = 0;
  let lastLon = 0;
  for (const [lat, lon] of points) {
    const la = Math.round(lat * 1e5);
    const lo = Math.round(lon * 1e5);
    encodeNumber(la - lastLat, out);
    encodeNumber(lo - lastLon, out);
    lastLat = la;
    lastLon = lo;
  }
  return `1.${mode}.${out.join('')}`;
}

/**
 * Reads a link fragment (with or without the leading '#').
 * @returns {{ mode: string, points: Array<[number, number]> } | null} null when it is not a valid route
 */
export function decodeRoute(fragment) {
  const text = decodeURIComponent((fragment || '').replace(/^#/, ''));
  const match = /^1\.([wrbd])\.([A-Za-z0-9_-]+)$/.exec(text);
  if (!match) return null;
  const [, mode, data] = match;

  const numbers = [];
  let value = 0;
  let shift = 0;
  for (const char of data) {
    const chunk = INDEX[char];
    value |= (chunk & 0x1f) << shift;
    if (chunk & 0x20) {
      shift += 5;
      if (shift > 30) return null;
    } else {
      numbers.push(value & 1 ? ~(value >>> 1) : value >>> 1);
      value = 0;
      shift = 0;
    }
  }
  if (shift !== 0 || numbers.length % 2 !== 0) return null;
  if (numbers.length < 4 || numbers.length / 2 > MAX_POINTS) return null;

  const points = [];
  let lat = 0;
  let lon = 0;
  for (let i = 0; i < numbers.length; i += 2) {
    lat += numbers[i];
    lon += numbers[i + 1];
    const p = [lat / 1e5, lon / 1e5];
    if (Math.abs(p[0]) > 90 || Math.abs(p[1]) > 180) return null;
    points.push(p);
  }
  return { mode, points };
}

/** Length in meters along the points (haversine). */
export function routeLength(points) {
  const R = 6371008.8;
  const rad = Math.PI / 180;
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const [lat1, lon1] = points[i - 1];
    const [lat2, lon2] = points[i];
    const dLat = (lat2 - lat1) * rad;
    const dLon = (lon2 - lon1) * rad;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
    total += 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
  }
  return total;
}
