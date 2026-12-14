/**
 * Normalisation et reprojection automatique GeoJSON (UTM Zone 32N / EPSG:32632 -> WGS84)
 * pour les plans d'aménagement urbain issus de logiciels CAO/SIG (AutoCAD, QGIS).
 * Inclut un allègement géométrique (arrondi à 6 décimales ≈ 11 cm + simplification
 * Douglas-Peucker sur les polylignes CAO très denses) pour un rendu fluide dans Leaflet.
 */

function utm32NToWgs84(easting: number, northing: number): [number, number] {
  const a = 6378137.0;
  const f = 1 / 298.257223563;
  const e2 = 2 * f - f * f;
  const ep2 = e2 / (1 - e2);
  const k0 = 0.9996;
  const x = easting - 500000.0;
  const y = northing;
  const M = y / k0;
  const mu = M / (a * (1 - e2 / 4 - (3 * e2 * e2) / 64 - (5 * Math.pow(e2, 3)) / 256));
  const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
  const phi1 =
    mu +
    ((3 * e1) / 2 - (27 * Math.pow(e1, 3)) / 32) * Math.sin(2 * mu) +
    ((21 * e1 * e1) / 16 - (55 * Math.pow(e1, 4)) / 32) * Math.sin(4 * mu) +
    ((151 * Math.pow(e1, 3)) / 96) * Math.sin(6 * mu) +
    ((1097 * Math.pow(e1, 4)) / 512) * Math.sin(8 * mu);

  const sinPhi1 = Math.sin(phi1);
  const cosPhi1 = Math.cos(phi1);
  const tanPhi1 = Math.tan(phi1);
  const N1 = a / Math.sqrt(1 - e2 * sinPhi1 * sinPhi1);
  const T1 = tanPhi1 * tanPhi1;
  const C1 = ep2 * cosPhi1 * cosPhi1;
  const R1 = (a * (1 - e2)) / Math.pow(1 - e2 * sinPhi1 * sinPhi1, 1.5);
  const D = x / (N1 * k0);

  const latRad =
    phi1 -
    ((N1 * tanPhi1) / R1) *
      ((D * D) / 2 -
        ((5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * ep2) * Math.pow(D, 4)) / 24 +
        ((61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * ep2 - 3 * C1 * C1) * Math.pow(D, 6)) / 720);

  const lon0 = ((32 - 1) * 6 - 180 + 3) * (Math.PI / 180);
  const lonRad =
    lon0 +
    (D -
      ((1 + 2 * T1 + C1) * Math.pow(D, 3)) / 6 +
      ((5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * ep2 + 24 * T1 * T1) * Math.pow(D, 5)) / 120) /
      cosPhi1;

  return [
    Number(((lonRad * 180) / Math.PI).toFixed(6)),
    Number(((latRad * 180) / Math.PI).toFixed(6)),
  ];
}

function isUtm32NCoord(x: number, y: number): boolean {
  return x > 100000 && x < 900000 && y > 3000000 && y < 4500000;
}

function sqSegDist(p: number[], a: number[], b: number[]): number {
  let x = a[0];
  let y = a[1];
  let dx = b[0] - x;
  let dy = b[1] - y;
  if (dx !== 0 || dy !== 0) {
    const t = ((p[0] - x) * dx + (p[1] - y) * dy) / (dx * dx + dy * dy);
    if (t > 1) {
      x = b[0];
      y = b[1];
    } else if (t > 0) {
      x += dx * t;
      y += dy * t;
    }
  }
  dx = p[0] - x;
  dy = p[1] - y;
  return dx * dx + dy * dy;
}

function simplifyLine(points: number[][], sqTol: number): number[][] {
  if (points.length <= 2) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length > 0) {
    const [first, last] = stack.pop()!;
    let maxSqDist = 0;
    let index = -1;
    for (let i = first + 1; i < last; i++) {
      const d = sqSegDist(points[i], points[first], points[last]);
      if (d > maxSqDist) {
        maxSqDist = d;
        index = i;
      }
    }
    if (maxSqDist > sqTol && index !== -1) {
      keep[index] = 1;
      if (index - first > 1) stack.push([first, index]);
      if (last - index > 1) stack.push([index, last]);
    }
  }
  const out: number[][] = [];
  for (let i = 0; i < points.length; i++) {
    if (keep[i]) out.push(points[i]);
  }
  return out;
}

function transformCoords(coords: any, state: { reprojected: boolean; pointCount: number }): any {
  if (!Array.isArray(coords)) return coords;
  if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
    state.pointCount += 1;
    const x = coords[0];
    const y = coords[1];
    if (isUtm32NCoord(x, y)) {
      state.reprojected = true;
      return utm32NToWgs84(x, y);
    }
    return [Number(x.toFixed(6)), Number(y.toFixed(6))];
  }
  return coords.map((c) => transformCoords(c, state));
}

function simplifyGeometryCoords(geom: any, sqTol: number) {
  if (!geom || typeof geom !== 'object') return;
  if (geom.type === 'LineString' && Array.isArray(geom.coordinates)) {
    geom.coordinates = simplifyLine(geom.coordinates, sqTol);
  } else if (geom.type === 'MultiLineString' && Array.isArray(geom.coordinates)) {
    geom.coordinates = geom.coordinates.map((line: number[][]) => simplifyLine(line, sqTol));
  } else if (geom.type === 'Polygon' && Array.isArray(geom.coordinates)) {
    geom.coordinates = geom.coordinates.map((ring: number[][]) => simplifyLine(ring, sqTol));
  } else if (geom.type === 'MultiPolygon' && Array.isArray(geom.coordinates)) {
    geom.coordinates = geom.coordinates.map((poly: number[][][]) =>
      poly.map((ring: number[][]) => simplifyLine(ring, sqTol))
    );
  } else if (geom.type === 'GeometryCollection' && Array.isArray(geom.geometries)) {
    geom.geometries.forEach((g: any) => simplifyGeometryCoords(g, sqTol));
  }
}

function transformGeometry(geom: any, state: { reprojected: boolean; pointCount: number }): any {
  if (!geom || typeof geom !== 'object') return geom;
  if (geom.type === 'GeometryCollection' && Array.isArray(geom.geometries)) {
    return {
      ...geom,
      geometries: geom.geometries.map((g: any) => transformGeometry(g, state)),
    };
  }
  if (Array.isArray(geom.coordinates)) {
    return {
      ...geom,
      coordinates: transformCoords(geom.coordinates, state),
    };
  }
  return geom;
}

export function normalizeUrbanGeoJson(input: any): {
  geoJson: Record<string, any>;
  reprojectedFromUtm32N: boolean;
  featureCount: number;
} {
  if (!input || typeof input !== 'object') {
    throw new Error('Objet GeoJSON invalide.');
  }
  const state = { reprojected: false, pointCount: 0 };

  let result: Record<string, any>;
  let featureCount = 0;

  if (input.type === 'FeatureCollection' && Array.isArray(input.features)) {
    const features = input.features.map((f: any) => ({
      ...f,
      geometry: transformGeometry(f.geometry, state),
    }));
    featureCount = features.length;
    result = {
      ...input,
      type: 'FeatureCollection',
      features,
    };
    if (state.reprojected) {
      result.crs = { type: 'name', properties: { name: 'urn:ogc:def:crs:OGC:1.3:CRS84' } };
    }
  } else if (input.type === 'Feature' && input.geometry) {
    const feature = {
      ...input,
      geometry: transformGeometry(input.geometry, state),
    };
    featureCount = 1;
    result = {
      type: 'FeatureCollection',
      features: [feature],
    };
  } else if (input.type && input.coordinates) {
    featureCount = 1;
    result = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {},
          geometry: transformGeometry(input, state),
        },
      ],
    };
  } else {
    throw new Error('Format GeoJSON non reconnu (FeatureCollection, Feature ou Geometry attendu).');
  }

  // Si la géométrie CAO contient > 3000 sommets, simplifier avec une tolérance ~0.3 m (3e-6 deg)
  if (state.pointCount > 3000 && Array.isArray(result.features)) {
    const sqTol = 3e-6 * 3e-6;
    for (const f of result.features) {
      simplifyGeometryCoords(f.geometry, sqTol);
    }
  }

  return {
    geoJson: result,
    reprojectedFromUtm32N: state.reprojected,
    featureCount,
  };
}
