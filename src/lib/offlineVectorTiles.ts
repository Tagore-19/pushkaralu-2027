import { EventType, GhatSector, Language, ShuttleStop } from '../types';
import { EVACUATION_NETWORKS, GraphEdge, GraphNode } from './evacuationGraph';
import { buildOfflineMapPackage } from './offlineMapCache';

export type VectorZoomLevel = 14 | 15 | 16;
export type TilePackDensity = 'core' | 'full';

export interface VectorTileBounds {
  xMin: number; // 0..1000 canvas units
  yMin: number; // 0..600 canvas units
  xMax: number;
  yMax: number;
}

export interface VectorPolygonFeature {
  id: string;
  kind: 'river_water' | 'sand_bank' | 'assembly_ground' | 'bridge_deck';
  points: [number, number][];
  label?: string;
}

export interface VectorLineFeature {
  id: string;
  kind: 'arterial_road' | 'pedestrian_corridor' | 'bridge' | 'bund_walkway';
  roadName: string;
  from: [number, number];
  to: [number, number];
  widthM: number;
  distanceM: number;
  mobilityFriendly: boolean;
}

export interface VectorPoiFeature {
  id: string;
  kind: 'ghat' | 'shuttle_stop' | 'medical' | 'police' | 'sdrf' | 'water' | 'safe_zone';
  label: string;
  teluguLabel?: string;
  hindiLabel?: string;
  x: number;
  y: number;
  status?: GhatSector['status'];
  density?: number;
  waitTimeMins?: number;
  waterDepthFt?: number;
  phone?: string;
  distanceNote?: string;
  nodeId?: string;
}

export interface VectorTile {
  key: string; // `${event}/${z}/${x}/${y}`
  event: EventType;
  z: VectorZoomLevel;
  x: number;
  y: number;
  bounds: VectorTileBounds;
  polygons: VectorPolygonFeature[];
  lines: VectorLineFeature[];
  pois: VectorPoiFeature[];
}

export interface OfflineVectorTileManifest {
  version: string;
  event: EventType;
  packDensity: TilePackDensity;
  savedAt: string;
  language: Language;
  tileCount: number;
  zoomLevels: VectorZoomLevel[];
  sizeBytes: number;
  ghatCount: number;
  corridorCount: number;
  emergencyPostCount: number;
  shuttleStopCount: number;
  geoBounds: {
    north: number;
    south: number;
    east: number;
    west: number;
    centerName: string;
  };
}

export interface OfflineVectorTilePack {
  manifest: OfflineVectorTileManifest;
  tiles: VectorTile[];
  nodes: GraphNode[];
  edges: GraphEdge[];
  ghats: GhatSector[];
  shuttleStops: ShuttleStop[];
}

export interface OfflineRouteStep {
  stepNumber: number;
  fromId: string;
  fromLabel: string;
  toId: string;
  toLabel: string;
  roadName: string;
  distanceM: number;
  walkMins: number;
  widthM: number;
  mobilityFriendly: boolean;
  bearing: string;
  fromCoord: [number, number];
  toCoord: [number, number];
}

export interface OfflineRoutePlan {
  found: boolean;
  fromNode: GraphNode | null;
  toNode: GraphNode | null;
  totalDistanceM: number;
  totalWalkMins: number;
  avoidedHazardCount: number;
  steps: OfflineRouteStep[];
  polyline: [number, number][];
}

const IDB_NAME = 'pushkar_vector_tiles_db_v1';
const IDB_VERSION = 1;
const STORE_PACKS = 'tile_packs';
const STORE_TILES = 'vector_tiles';
const CACHE_NAME = 'pushkar-vector-tiles-v1';
const MANIFEST_STORAGE_PREFIX = 'pushkar_vector_tile_manifest_v1_';

export const EVENT_GEO_BOUNDS: Record<
  EventType,
  { north: number; south: number; east: number; west: number; centerName: string }
> = {
  godavari: {
    north: 17.022,
    south: 16.952,
    east: 81.815,
    west: 81.755,
    centerName: 'Rajahmundry Akhanda Godavari Basin',
  },
  kumbh: {
    north: 25.458,
    south: 25.405,
    east: 81.915,
    west: 81.845,
    centerName: 'Prayagraj Triveni Sangam Basin',
  },
};

function gridSizeForZoom(z: VectorZoomLevel): number {
  if (z === 14) return 2;
  if (z === 15) return 4;
  return 8;
}

function pointInExpandedBounds(
  x: number,
  y: number,
  b: VectorTileBounds,
  pad = 25
): boolean {
  return (
    x >= b.xMin - pad &&
    x <= b.xMax + pad &&
    y >= b.yMin - pad &&
    y <= b.yMax + pad
  );
}

function segmentIntersectsBounds(
  a: [number, number],
  b: [number, number],
  bounds: VectorTileBounds
): boolean {
  const minX = Math.min(a[0], b[0]);
  const maxX = Math.max(a[0], b[0]);
  const minY = Math.min(a[1], b[1]);
  const maxY = Math.max(a[1], b[1]);
  return (
    maxX >= bounds.xMin - 15 &&
    minX <= bounds.xMax + 15 &&
    maxY >= bounds.yMin - 15 &&
    minY <= bounds.yMax + 15
  );
}

function polygonIntersectsBounds(
  points: [number, number][],
  bounds: VectorTileBounds
): boolean {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [px, py] of points) {
    if (px < minX) minX = px;
    if (py < minY) minY = py;
    if (px > maxX) maxX = px;
    if (py > maxY) maxY = py;
  }
  return (
    maxX >= bounds.xMin &&
    minX <= bounds.xMax &&
    maxY >= bounds.yMin &&
    minY <= bounds.yMax
  );
}

function getBasePolygonsForEvent(event: EventType): VectorPolygonFeature[] {
  if (event === 'godavari') {
    return [
      {
        id: 'poly-godavari-river',
        kind: 'river_water',
        label: 'Akhanda Godavari',
        points: [
          [130, 0],
          [235, 115],
          [320, 235],
          [440, 355],
          [600, 470],
          [870, 600],
          [1000, 600],
          [1000, 0],
        ],
      },
      {
        id: 'poly-godavari-sandbank',
        kind: 'sand_bank',
        points: [
          [95, 0],
          [130, 0],
          [235, 115],
          [320, 235],
          [440, 355],
          [600, 470],
          [870, 600],
          [805, 600],
          [555, 490],
          [395, 375],
          [275, 255],
          [190, 130],
        ],
      },
      {
        id: 'poly-godavari-bridge',
        kind: 'bridge_deck',
        label: 'Godavari Arch & Havelock Bridge',
        points: [
          [110, 115],
          [360, 75],
          [365, 92],
          [115, 132],
        ],
      },
      {
        id: 'poly-arts-ground',
        kind: 'assembly_ground',
        label: 'Arts College Safe Ground',
        points: [
          [180, 465],
          [295, 465],
          [295, 540],
          [180, 540],
        ],
      },
    ];
  }

  return [
    {
      id: 'poly-ganga-river',
      kind: 'river_water',
      label: 'Ganga & Yamuna Sangam',
      points: [
        [0, 155],
        [270, 195],
        [465, 260],
        [635, 330],
        [1000, 405],
        [1000, 0],
        [0, 0],
      ],
    },
    {
      id: 'poly-yamuna-river',
      kind: 'river_water',
      points: [
        [0, 495],
        [265, 445],
        [455, 380],
        [635, 330],
        [1000, 405],
        [1000, 600],
        [0, 600],
      ],
    },
    {
      id: 'poly-sangam-island',
      kind: 'sand_bank',
      label: 'Triveni Sangam Sandbar',
      points: [
        [420, 265],
        [625, 325],
        [420, 378],
        [285, 325],
      ],
    },
    {
      id: 'poly-parade-ground',
      kind: 'assembly_ground',
      label: 'Parade Ground Staging',
      points: [
        [85, 115],
        [210, 115],
        [210, 195],
        [85, 195],
      ],
    },
  ];
}

export function generateVectorTileSet(
  event: EventType,
  ghats: GhatSector[],
  shuttleStops: ShuttleStop[],
  language: Language,
  packDensity: TilePackDensity = 'full'
): OfflineVectorTilePack {
  const network = EVACUATION_NETWORKS[event] || EVACUATION_NETWORKS.godavari;
  const offlineBase = buildOfflineMapPackage(event, ghats, shuttleStops, language);

  const nodeById = new Map<string, GraphNode>();
  network.nodes.forEach((n) => nodeById.set(n.id, n));

  const lines: VectorLineFeature[] = network.edges
    .map((edge) => {
      const fromNode = nodeById.get(edge.from);
      const toNode = nodeById.get(edge.to);
      if (!fromNode || !toNode) return null;
      const isGhatEdge =
        !fromNode.isSafeZone && !toNode.isSafeZone && edge.widthM <= 10;
      const isBridge = edge.roadName.toLowerCase().includes('bridge') || edge.roadName.toLowerCase().includes('flyover');
      return {
        id: edge.edgeKey,
        kind: isBridge
          ? 'bridge'
          : isGhatEdge
          ? 'bund_walkway'
          : edge.widthM >= 12
          ? 'arterial_road'
          : 'pedestrian_corridor',
        roadName: edge.roadName,
        from: [fromNode.x * 10, fromNode.y * 6] as [number, number],
        to: [toNode.x * 10, toNode.y * 6] as [number, number],
        widthM: edge.widthM,
        distanceM: edge.distanceM,
        mobilityFriendly: edge.mobilityFriendly,
      };
    })
    .filter((l): l is VectorLineFeature => Boolean(l));

  const pois: VectorPoiFeature[] = [];

  ghats.forEach((g) => {
    pois.push({
      id: `poi-ghat-${g.id}`,
      kind: 'ghat',
      label: g.name,
      teluguLabel: g.teluguName,
      hindiLabel: g.hindiName,
      x: g.coordinates.x * 10,
      y: g.coordinates.y * 6,
      status: g.status,
      density: g.density,
      waitTimeMins: g.waitTimeMins,
      waterDepthFt: g.waterDepthFt,
      distanceNote: `Medical: ${g.medicalCampDistanceM}m`,
      nodeId: nodeById.has(g.id) ? g.id : undefined,
    });
  });

  shuttleStops.forEach((s) => {
    pois.push({
      id: `poi-shuttle-${s.id}`,
      kind: 'shuttle_stop',
      label: s.name,
      teluguLabel: s.teluguName,
      hindiLabel: s.hindiName,
      x: s.coordinates.x * 10,
      y: s.coordinates.y * 6,
      distanceNote: `${s.locationDesc} · ${s.nearestGhatDistanceM}m to ghat`,
    });
  });

  offlineBase.emergencyPosts.forEach((p) => {
    pois.push({
      id: `poi-post-${p.id}`,
      kind: p.category,
      label: p.name,
      x: p.coordinates.x * 10,
      y: p.coordinates.y * 6,
      phone: p.phone,
      distanceNote: p.distanceNote,
    });
  });

  network.nodes
    .filter((n) => n.isSafeZone)
    .forEach((n) => {
      pois.push({
        id: `poi-safe-${n.id}`,
        kind: 'safe_zone',
        label: n.label,
        x: n.x * 10,
        y: n.y * 6,
        distanceNote: n.safeZoneCapacity
          ? `Cap ${n.safeZoneCapacity.toLocaleString()}`
          : 'Safe Assembly Area',
        nodeId: n.id,
      });
    });

  const polygons = getBasePolygonsForEvent(event);
  const zoomLevels: VectorZoomLevel[] =
    packDensity === 'core' ? [14, 15] : [14, 15, 16];

  const tiles: VectorTile[] = [];

  for (const z of zoomLevels) {
    const grid = gridSizeForZoom(z);
    const tileW = 1000 / grid;
    const tileH = 600 / grid;

    for (let tx = 0; tx < grid; tx++) {
      for (let ty = 0; ty < grid; ty++) {
        const bounds: VectorTileBounds = {
          xMin: +(tx * tileW).toFixed(1),
          yMin: +(ty * tileH).toFixed(1),
          xMax: +((tx + 1) * tileW).toFixed(1),
          yMax: +((ty + 1) * tileH).toFixed(1),
        };

        const tilePolygons = polygons.filter((poly) =>
          polygonIntersectsBounds(poly.points, bounds)
        );
        const tileLines =
          z === 14
            ? lines.filter(
                (ln) =>
                  (ln.kind === 'arterial_road' || ln.kind === 'bridge') &&
                  segmentIntersectsBounds(ln.from, ln.to, bounds)
              )
            : lines.filter((ln) => segmentIntersectsBounds(ln.from, ln.to, bounds));

        const tilePois =
          z === 14
            ? pois.filter(
                (p) =>
                  (p.kind === 'ghat' || p.kind === 'safe_zone') &&
                  pointInExpandedBounds(p.x, p.y, bounds, 15)
              )
            : pois.filter((p) => pointInExpandedBounds(p.x, p.y, bounds, 12));

        tiles.push({
          key: `${event}/${z}/${tx}/${ty}`,
          event,
          z,
          x: tx,
          y: ty,
          bounds,
          polygons: tilePolygons,
          lines: tileLines,
          pois: tilePois,
        });
      }
    }
  }

  const savedAt = new Date().toISOString();
  const basePack: OfflineVectorTilePack = {
    manifest: {
      version: '2.0-vector',
      event,
      packDensity,
      savedAt,
      language,
      tileCount: tiles.length,
      zoomLevels,
      sizeBytes: 0,
      ghatCount: ghats.length,
      corridorCount: lines.length,
      emergencyPostCount: offlineBase.emergencyPosts.length,
      shuttleStopCount: shuttleStops.length,
      geoBounds: EVENT_GEO_BOUNDS[event],
    },
    tiles,
    nodes: network.nodes,
    edges: network.edges,
    ghats,
    shuttleStops,
  };

  const sizeBytes = new Blob([JSON.stringify(basePack)]).size;
  basePack.manifest.sizeBytes = sizeBytes;
  return basePack;
}

function openVectorTileDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PACKS)) {
        db.createObjectStore(STORE_PACKS, { keyPath: 'event' });
      }
      if (!db.objectStoreNames.contains(STORE_TILES)) {
        db.createObjectStore(STORE_TILES, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open error'));
  });
}

export async function saveVectorTilePackToDevice(
  pack: OfflineVectorTilePack,
  onProgress?: (percent: number, storedTiles: number, totalTiles: number) => void
): Promise<{
  saved: boolean;
  indexedDbSaved: boolean;
  cacheApiSaved: boolean;
  manifest: OfflineVectorTileManifest;
}> {
  let indexedDbSaved = false;
  let cacheApiSaved = false;
  const totalTiles = pack.tiles.length;

  onProgress?.(10, 0, totalTiles);

  try {
    const db = await openVectorTileDb();
    const batchSize = 18;
    for (let i = 0; i < totalTiles; i += batchSize) {
      const slice = pack.tiles.slice(i, i + batchSize);
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction([STORE_TILES], 'readwrite');
        const store = tx.objectStore(STORE_TILES);
        slice.forEach((tile) => store.put(tile));
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      const storedCount = Math.min(totalTiles, i + slice.length);
      const pct = Math.min(88, Math.round(12 + (storedCount / Math.max(1, totalTiles)) * 76));
      onProgress?.(pct, storedCount, totalTiles);
    }

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_PACKS], 'readwrite');
      tx.objectStore(STORE_PACKS).put({
        event: pack.manifest.event,
        manifest: pack.manifest,
        nodes: pack.nodes,
        edges: pack.edges,
        ghats: pack.ghats,
        shuttleStops: pack.shuttleStops,
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    indexedDbSaved = true;
  } catch (err) {
    console.warn('IndexedDB vector tile save fallback:', err);
  }

  try {
    if (typeof window !== 'undefined' && 'caches' in window) {
      const cache = await window.caches.open(CACHE_NAME);
      await cache.put(
        `/vector-tile-pack-${pack.manifest.event}.json`,
        new Response(JSON.stringify(pack), {
          headers: {
            'Content-Type': 'application/json',
            'X-Tile-Count': String(pack.manifest.tileCount),
            'X-Saved-At': pack.manifest.savedAt,
          },
        })
      );
      cacheApiSaved = true;
    }
  } catch (err) {
    console.warn('CacheStorage vector tile save fallback:', err);
  }

  try {
    localStorage.setItem(
      `${MANIFEST_STORAGE_PREFIX}${pack.manifest.event}`,
      JSON.stringify(pack.manifest)
    );
  } catch {
    // ignore localStorage quota errors
  }

  onProgress?.(100, totalTiles, totalTiles);

  return {
    saved: indexedDbSaved || cacheApiSaved,
    indexedDbSaved,
    cacheApiSaved,
    manifest: pack.manifest,
  };
}

export function loadCachedVectorManifest(
  event: EventType
): OfflineVectorTileManifest | null {
  try {
    const raw = localStorage.getItem(`${MANIFEST_STORAGE_PREFIX}${event}`);
    if (!raw) return null;
    return JSON.parse(raw) as OfflineVectorTileManifest;
  } catch {
    return null;
  }
}

export async function loadVectorTilePackFromDevice(
  event: EventType
): Promise<OfflineVectorTilePack | null> {
  try {
    const db = await openVectorTileDb();
    const packMeta = await new Promise<any>((resolve, reject) => {
      const tx = db.transaction([STORE_PACKS], 'readonly');
      const req = tx.objectStore(STORE_PACKS).get(event);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });

    if (packMeta && packMeta.manifest) {
      const allTiles = await new Promise<VectorTile[]>((resolve, reject) => {
        const tx = db.transaction([STORE_TILES], 'readonly');
        const req = tx.objectStore(STORE_TILES).getAll();
        req.onsuccess = () => {
          const rows = (req.result || []) as VectorTile[];
          resolve(rows.filter((r) => r.event === event));
        };
        req.onerror = () => reject(req.error);
      });
      db.close();
      if (allTiles.length > 0) {
        return {
          manifest: packMeta.manifest,
          tiles: allTiles,
          nodes: packMeta.nodes || [],
          edges: packMeta.edges || [],
          ghats: packMeta.ghats || [],
          shuttleStops: packMeta.shuttleStops || [],
        };
      }
    } else {
      db.close();
    }
  } catch {
    // try CacheStorage fallback below
  }

  try {
    if (typeof window !== 'undefined' && 'caches' in window) {
      const cache = await window.caches.open(CACHE_NAME);
      const res = await cache.match(`/vector-tile-pack-${event}.json`);
      if (res) {
        return (await res.json()) as OfflineVectorTilePack;
      }
    }
  } catch {
    // ignore
  }

  return null;
}

export async function clearVectorTilePackFromDevice(
  event: EventType
): Promise<void> {
  try {
    localStorage.removeItem(`${MANIFEST_STORAGE_PREFIX}${event}`);
  } catch {}

  try {
    if (typeof window !== 'undefined' && 'caches' in window) {
      const cache = await window.caches.open(CACHE_NAME);
      await cache.delete(`/vector-tile-pack-${event}.json`);
    }
  } catch {}

  try {
    const db = await openVectorTileDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction([STORE_PACKS, STORE_TILES], 'readwrite');
      tx.objectStore(STORE_PACKS).delete(event);
      const tileStore = tx.objectStore(STORE_TILES);
      const req = tileStore.getAllKeys();
      req.onsuccess = () => {
        const keys = (req.result || []) as string[];
        keys.forEach((k) => {
          if (typeof k === 'string' && k.startsWith(`${event}/`)) {
            tileStore.delete(k);
          }
        });
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch {}
}

function getCompassBearing(from: [number, number], to: [number, number]): string {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (angle >= -22.5 && angle < 22.5) return 'E';
  if (angle >= 22.5 && angle < 67.5) return 'SE';
  if (angle >= 67.5 && angle < 112.5) return 'S';
  if (angle >= 112.5 && angle < 157.5) return 'SW';
  if (angle >= -67.5 && angle < -22.5) return 'NE';
  if (angle >= -112.5 && angle < -67.5) return 'N';
  if (angle >= -157.5 && angle < -112.5) return 'NW';
  return 'W';
}

export function computeOfflinePedestrianRoute({
  event,
  fromNodeId,
  toNodeId,
  ghats,
  avoidCongested = true,
  nodesOverride,
  edgesOverride,
}: {
  event: EventType;
  fromNodeId: string;
  toNodeId: string;
  ghats: GhatSector[];
  avoidCongested?: boolean;
  nodesOverride?: GraphNode[];
  edgesOverride?: GraphEdge[];
}): OfflineRoutePlan {
  const network = EVACUATION_NETWORKS[event] || EVACUATION_NETWORKS.godavari;
  const nodes = nodesOverride && nodesOverride.length > 0 ? nodesOverride : network.nodes;
  const edges = edgesOverride && edgesOverride.length > 0 ? edgesOverride : network.edges;

  const nodeMap = new Map<string, GraphNode>();
  nodes.forEach((n) => nodeMap.set(n.id, n));

  const fromNode = nodeMap.get(fromNodeId) || null;
  const toNode = nodeMap.get(toNodeId) || null;

  if (!fromNode || !toNode || fromNodeId === toNodeId) {
    return {
      found: false,
      fromNode,
      toNode,
      totalDistanceM: 0,
      totalWalkMins: 0,
      avoidedHazardCount: 0,
      steps: [],
      polyline: fromNode ? [[fromNode.x * 10, fromNode.y * 6]] : [],
    };
  }

  const ghatStatusMap = new Map<string, GhatSector['status']>();
  ghats.forEach((g) => ghatStatusMap.set(g.id, g.status));

  const blockedKeys = new Set<string>();
  if (avoidCongested) {
    network.defaultHazards.forEach((h) => {
      if (h.active) blockedKeys.add(h.blockedEdgeKey);
    });
  }

  // Adjacency list
  const adj = new Map<string, { neighbor: string; edge: GraphEdge; weight: number }[]>();
  nodes.forEach((n) => adj.set(n.id, []));

  let avoidedHazardCount = 0;
  edges.forEach((edge) => {
    const isBlocked = blockedKeys.has(edge.edgeKey);
    if (isBlocked) {
      avoidedHazardCount += 1;
      return;
    }

    let penalty = 1;
    if (avoidCongested) {
      const sA = ghatStatusMap.get(edge.from);
      const sB = ghatStatusMap.get(edge.to);
      if (
        (sA === 'surge_critical' && edge.from !== toNodeId && edge.from !== fromNodeId) ||
        (sB === 'surge_critical' && edge.to !== toNodeId && edge.to !== fromNodeId)
      ) {
        penalty = 3.5;
      } else if (
        (sA === 'congested' && edge.from !== toNodeId && edge.from !== fromNodeId) ||
        (sB === 'congested' && edge.to !== toNodeId && edge.to !== fromNodeId)
      ) {
        penalty = 1.6;
      }
    }

    const weight = edge.distanceM * penalty;
    adj.get(edge.from)?.push({ neighbor: edge.to, edge, weight });
    adj.get(edge.to)?.push({ neighbor: edge.from, edge, weight });
  });

  // Dijkstra
  const dist = new Map<string, number>();
  const prev = new Map<string, { nodeId: string; edge: GraphEdge }>();
  const visited = new Set<string>();
  nodes.forEach((n) => dist.set(n.id, Infinity));
  dist.set(fromNodeId, 0);

  while (visited.size < nodes.length) {
    let curr: string | null = null;
    let bestD = Infinity;
    for (const [id, d] of dist.entries()) {
      if (!visited.has(id) && d < bestD) {
        bestD = d;
        curr = id;
      }
    }
    if (!curr || curr === toNodeId || bestD === Infinity) break;
    visited.add(curr);

    for (const item of adj.get(curr) || []) {
      if (visited.has(item.neighbor)) continue;
      const alt = bestD + item.weight;
      if (alt < (dist.get(item.neighbor) ?? Infinity)) {
        dist.set(item.neighbor, alt);
        prev.set(item.neighbor, { nodeId: curr, edge: item.edge });
      }
    }
  }

  if (!prev.has(toNodeId)) {
    return {
      found: false,
      fromNode,
      toNode,
      totalDistanceM: 0,
      totalWalkMins: 0,
      avoidedHazardCount,
      steps: [],
      polyline: [],
    };
  }

  const chain: { from: GraphNode; to: GraphNode; edge: GraphEdge }[] = [];
  let cursor = toNodeId;
  while (cursor !== fromNodeId) {
    const hop = prev.get(cursor);
    if (!hop) break;
    const f = nodeMap.get(hop.nodeId);
    const t = nodeMap.get(cursor);
    if (f && t) chain.unshift({ from: f, to: t, edge: hop.edge });
    cursor = hop.nodeId;
  }

  let totalDistanceM = 0;
  const polyline: [number, number][] = [];
  const steps: OfflineRouteStep[] = chain.map((hop, idx) => {
    totalDistanceM += hop.edge.distanceM;
    const fromCoord: [number, number] = [hop.from.x * 10, hop.from.y * 6];
    const toCoord: [number, number] = [hop.to.x * 10, hop.to.y * 6];
    if (idx === 0) polyline.push(fromCoord);
    polyline.push(toCoord);

    return {
      stepNumber: idx + 1,
      fromId: hop.from.id,
      fromLabel: hop.from.label,
      toId: hop.to.id,
      toLabel: hop.to.label,
      roadName: hop.edge.roadName,
      distanceM: hop.edge.distanceM,
      walkMins: Math.max(1, Math.round(hop.edge.distanceM / 70)),
      widthM: hop.edge.widthM,
      mobilityFriendly: hop.edge.mobilityFriendly,
      bearing: getCompassBearing(fromCoord, toCoord),
      fromCoord,
      toCoord,
    };
  });

  return {
    found: true,
    fromNode,
    toNode,
    totalDistanceM,
    totalWalkMins: Math.max(1, Math.round(totalDistanceM / 70)),
    avoidedHazardCount,
    steps,
    polyline,
  };
}

export function mapGpsToLocalCoords(
  event: EventType,
  lat: number,
  lng: number
): { x: number; y: number; insideBounds: boolean } {
  const b = EVENT_GEO_BOUNDS[event];
  const insideBounds =
    lat >= b.south && lat <= b.north && lng >= b.west && lng <= b.east;

  if (!insideBounds) {
    // Anchor at central station entry if user is outside event geofence
    return event === 'godavari'
      ? { x: 110, y: 144, insideBounds: false }
      : { x: 140, y: 156, insideBounds: false };
  }

  const normX = (lng - b.west) / (b.east - b.west);
  const normY = (b.north - lat) / (b.north - b.south);
  return {
    x: Math.max(20, Math.min(980, +(normX * 1000).toFixed(1))),
    y: Math.max(20, Math.min(580, +(normY * 600).toFixed(1))),
    insideBounds: true,
  };
}

export function generateVectorPackStandaloneSvg(pack: OfflineVectorTilePack): string {
  const z16Tiles = pack.tiles.filter((t) => t.z === 16);
  const tilesToRender = z16Tiles.length > 0 ? z16Tiles : pack.tiles;

  const polygons = new Map<string, VectorPolygonFeature>();
  const lines = new Map<string, VectorLineFeature>();
  const pois = new Map<string, VectorPoiFeature>();

  tilesToRender.forEach((tile) => {
    tile.polygons.forEach((p) => polygons.set(p.id, p));
    tile.lines.forEach((l) => lines.set(l.id, l));
    tile.pois.forEach((poi) => pois.set(poi.id, poi));
  });

  const polySvg = Array.from(polygons.values())
    .map((p) => {
      const pts = p.points.map(([x, y]) => `${x},${y}`).join(' ');
      const fill =
        p.kind === 'river_water'
          ? '#0284c7'
          : p.kind === 'sand_bank'
          ? '#fde68a'
          : p.kind === 'assembly_ground'
          ? '#bbf7d0'
          : '#64748b';
      return `<polygon points="${pts}" fill="${fill}" fill-opacity="0.85"/>`;
    })
    .join('\n');

  const lineSvg = Array.from(lines.values())
    .map((l) => {
      const stroke =
        l.kind === 'arterial_road'
          ? '#334155'
          : l.kind === 'bridge'
          ? '#f59e0b'
          : '#16a34a';
      const sw = l.kind === 'arterial_road' ? 5 : 3;
      return `<line x1="${l.from[0]}" y1="${l.from[1]}" x2="${l.to[0]}" y2="${l.to[1]}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round"/>`;
    })
    .join('\n');

  const poiSvg = Array.from(pois.values())
    .filter((p) => p.kind === 'ghat' || p.kind === 'medical' || p.kind === 'safe_zone')
    .map((p) => {
      const fill =
        p.kind === 'medical' ? '#dc2626' : p.kind === 'safe_zone' ? '#059669' : '#ea580c';
      return `<g transform="translate(${p.x}, ${p.y})">
        <circle r="10" fill="${fill}" stroke="#ffffff" stroke-width="2"/>
        <text y="20" font-size="9" font-family="sans-serif" font-weight="bold" fill="#0f172a" text-anchor="middle">${p.label.split('(')[0].trim()}</text>
      </g>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 600" width="1000" height="600">
  <rect width="1000" height="600" fill="#f8fafc"/>
  ${polySvg}
  ${lineSvg}
  ${poiSvg}
</svg>`;
}
