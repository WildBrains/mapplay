import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeRoute, decodeRoute, routeLength } from './routeLink.js';

// Google's polyline example "_p~iF~ps|U_ulLnnqC_mqNvxq`@", in the base64url alphabet.
const SAMPLE = [[38.5, -120.2], [40.7, -120.95], [43.252, -126.453]];
const SAMPLE_LINK = '1.w.gx_qH_x09Wg2tNvvyEguyP35yhB'; // same vector in RouteLinkTests (iOS)

const fromGoogle = (s) => [...s].map((c) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'[c.charCodeAt(0) - 63]).join('');

test('matches the polyline reference, with a URL-safe alphabet', () => {
  assert.equal(encodeRoute(SAMPLE, 'w'), SAMPLE_LINK);
  assert.equal(SAMPLE_LINK, '1.w.' + fromGoogle('_p~iF~ps|U_ulLnnqC_mqNvxq`@'));
});

test('round trip keeps 5 decimals and the mode', () => {
  const pts = [[51.50735, -0.12776], [51.5081, -0.12], [-33.86882, 151.20929]];
  const r = decodeRoute('#' + encodeRoute(pts, 'b'));
  assert.equal(r.mode, 'b');
  assert.deepEqual(r.points, pts);
});

test('rejects junk', () => {
  for (const bad of ['', '#', '#2.w.abc', '#1.x.abcd', '#1.w.ab$d', '#1.w.g', '#1.w.' + encodeRoute([[1, 1]]).slice(4)]) {
    assert.equal(decodeRoute(bad), null, bad);
  }
});

test('length', () => {
  const m = routeLength([[0, 0], [0, 1]]);
  assert.ok(Math.abs(m - 111195) < 10, String(m));
});
