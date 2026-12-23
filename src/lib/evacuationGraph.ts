import {
  EventType,
  EvacuationHazardZone,
  EvacuationRouteCorridor,
  GhatSector,
} from '../types';

export interface GraphNode {
  id: string;
  label: string;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  isSafeZone: boolean;
  safeZoneCapacity?: number;
}

export interface GraphEdge {
  edgeKey: string;
  from: string;
  to: string;
  roadName: string;
  distanceM: number;
  widthM: number;
  mobilityFriendly: boolean;
}

export interface EventEvacuationNetwork {
  nodes: GraphNode[];
  edges: GraphEdge[];
  defaultHazards: EvacuationHazardZone[];
}

export const EVACUATION_NETWORKS: Record<EventType, EventEvacuationNetwork> = {
  godavari: {
    nodes: [
      { id: 'vip-ghat', label: 'VIP / Railway Bridge Ghat', x: 22, y: 22, isSafeZone: false },
      { id: 'kotilingala-ghat', label: 'Kotilingala Ghat', x: 30, y: 35, isSafeZone: false },
      { id: 'pushkar-ghat', label: 'Pushkar Main Ghat', x: 42, y: 48, isSafeZone: false },
      { id: 'markandeya-ghat', label: 'Markandeya Ghat', x: 50, y: 55, isSafeZone: false },
      { id: 'saraswati-ghat', label: 'Saraswati Ghat', x: 62, y: 64, isSafeZone: false },
      { id: 'dowleswaram-ghat', label: 'Dowleswaram Barrage Ghat', x: 78, y: 82, isSafeZone: false },

      // Inland junctions & Safe Assembly Grounds (South-West of Godavari embankment)
      { id: 'node-railway-flyover', label: 'Rajahmundry Rly Flyover Plaza', x: 11, y: 24, isSafeZone: true, safeZoneCapacity: 18000 },
      { id: 'node-innespeta-ring', label: 'Innespeta Ring Bypass', x: 16, y: 42, isSafeZone: false },
      { id: 'node-clock-tower', label: 'Clock Tower Heritage Junction', x: 31, y: 56, isSafeZone: false },
      { id: 'node-subramanya-plaza', label: 'Subramanya Grounds Relief Plaza', x: 13, y: 63, isSafeZone: true, safeZoneCapacity: 28000 },
      { id: 'node-subhash-rd', label: 'Subhash Road Express Mall', x: 39, y: 67, isSafeZone: false },
      { id: 'node-south-bund', label: 'South Bund 14m Arterial', x: 52, y: 74, isSafeZone: false },
      { id: 'node-arts-college', label: 'Arts College Evacuation Ground', x: 24, y: 83, isSafeZone: true, safeZoneCapacity: 42000 },
      { id: 'node-giet-plaza', label: 'GIET Transit & Medical Hub', x: 48, y: 88, isSafeZone: true, safeZoneCapacity: 35000 },
      { id: 'node-cotton-arena', label: 'Cotton Memorial Assembly Arena', x: 70, y: 92, isSafeZone: true, safeZoneCapacity: 50000 },
    ],
    edges: [
      { edgeKey: 'vip-ghat__node-railway-flyover', from: 'vip-ghat', to: 'node-railway-flyover', roadName: 'Station Pedestrian Flyover Ramp', distanceM: 420, widthM: 10, mobilityFriendly: true },
      { edgeKey: 'vip-ghat__node-innespeta-ring', from: 'vip-ghat', to: 'node-innespeta-ring', roadName: 'North Bund Link Road', distanceM: 640, widthM: 8, mobilityFriendly: true },
      { edgeKey: 'kotilingala-ghat__node-innespeta-ring', from: 'kotilingala-ghat', to: 'node-innespeta-ring', roadName: 'Innespeta Bypass Footbridge', distanceM: 520, widthM: 10, mobilityFriendly: true },
      { edgeKey: 'kotilingala-ghat__node-clock-tower', from: 'kotilingala-ghat', to: 'node-clock-tower', roadName: 'Sanctum Bazaar Archway', distanceM: 480, widthM: 4.5, mobilityFriendly: false },
      { edgeKey: 'pushkar-ghat__node-clock-tower', from: 'pushkar-ghat', to: 'node-clock-tower', roadName: 'Main Heritage Bund Road', distanceM: 390, widthM: 7, mobilityFriendly: false },
      { edgeKey: 'pushkar-ghat__node-subhash-rd', from: 'pushkar-ghat', to: 'node-subhash-rd', roadName: 'Subhash Road Wide Exit Mall', distanceM: 460, widthM: 12, mobilityFriendly: true },
      { edgeKey: 'markandeya-ghat__node-subhash-rd', from: 'markandeya-ghat', to: 'node-subhash-rd', roadName: 'Markandeya Temple Link Road', distanceM: 410, widthM: 8, mobilityFriendly: true },
      { edgeKey: 'markandeya-ghat__node-south-bund', from: 'markandeya-ghat', to: 'node-south-bund', roadName: 'South Promenade Walkway', distanceM: 520, widthM: 12, mobilityFriendly: true },
      { edgeKey: 'saraswati-ghat__node-south-bund', from: 'saraswati-ghat', to: 'node-south-bund', roadName: 'Saraswati 14m Concrete Apron', distanceM: 380, widthM: 14, mobilityFriendly: true },
      { edgeKey: 'dowleswaram-ghat__node-cotton-arena', from: 'dowleswaram-ghat', to: 'node-cotton-arena', roadName: 'Sir Arthur Cotton Boulevard', distanceM: 450, widthM: 16, mobilityFriendly: true },

      // Inland cross-arterials
      { edgeKey: 'node-innespeta-ring__node-railway-flyover', from: 'node-innespeta-ring', to: 'node-railway-flyover', roadName: 'Station Outer Expressway', distanceM: 560, widthM: 12, mobilityFriendly: true },
      { edgeKey: 'node-innespeta-ring__node-subramanya-plaza', from: 'node-innespeta-ring', to: 'node-subramanya-plaza', roadName: 'Ring Road West Corridor', distanceM: 510, widthM: 12, mobilityFriendly: true },
      { edgeKey: 'node-innespeta-ring__node-clock-tower', from: 'node-innespeta-ring', to: 'node-clock-tower', roadName: 'Fort Gate Lateral Avenue', distanceM: 540, widthM: 8, mobilityFriendly: true },
      { edgeKey: 'node-clock-tower__node-subhash-rd', from: 'node-clock-tower', to: 'node-subhash-rd', roadName: 'Municipal Stadium Bypass', distanceM: 360, widthM: 10, mobilityFriendly: true },
      { edgeKey: 'node-subramanya-plaza__node-arts-college', from: 'node-subramanya-plaza', to: 'node-arts-college', roadName: 'Stadium Outer Arterial', distanceM: 580, widthM: 14, mobilityFriendly: true },
      { edgeKey: 'node-subhash-rd__node-arts-college', from: 'node-subhash-rd', to: 'node-arts-college', roadName: 'Danavaipeta Wide Boulevard', distanceM: 610, widthM: 13, mobilityFriendly: true },
      { edgeKey: 'node-subhash-rd__node-south-bund', from: 'node-subhash-rd', to: 'node-south-bund', roadName: 'South Bund Connector', distanceM: 420, widthM: 12, mobilityFriendly: true },
      { edgeKey: 'node-south-bund__node-giet-plaza', from: 'node-south-bund', to: 'node-giet-plaza', roadName: 'GIET Bus Terminal Approach', distanceM: 470, widthM: 14, mobilityFriendly: true },
      { edgeKey: 'node-arts-college__node-giet-plaza', from: 'node-arts-college', to: 'node-giet-plaza', roadName: 'NH-16 Inner Service Road', distanceM: 650, widthM: 16, mobilityFriendly: true },
      { edgeKey: 'node-giet-plaza__node-cotton-arena', from: 'node-giet-plaza', to: 'node-cotton-arena', roadName: 'Dowleswaram Express Corridor', distanceM: 690, widthM: 16, mobilityFriendly: true },
    ],
    defaultHazards: [
      {
        id: 'haz-godavari-archway',
        name: 'Sanctum Archway Barricade Lock',
        type: 'road_blockage',
        blockedEdgeKey: 'kotilingala-ghat__node-clock-tower',
        locationDesc: 'Clock Tower – Kotilingala Sanctum narrow stone corridor',
        coordinates: { x: 30.5, y: 45.5 },
        severity: 'blocked',
        active: true,
        notes: 'Scaffolding & inflow barrier locked following 4.3 ppl/m² surge; pedestrian exit blocked.',
      },
      {
        id: 'haz-godavari-ambulance',
        name: '108 Ambulance & Fire Green Corridor',
        type: 'emergency_vehicle_zone',
        blockedEdgeKey: 'pushkar-ghat__node-clock-tower',
        locationDesc: 'Main Heritage Bund Road (Pushkar North Ramp to Clock Tower)',
        coordinates: { x: 36.5, y: 52 },
        severity: 'sterile_emergency',
        active: true,
        notes: 'Reserved sterile lane for 108 Ambulance Unit #7 & SDRF rescue vehicles. Keep clear of pedestrians.',
      },
      {
        id: 'haz-godavari-vip',
        name: 'VIP Convoy Sterile Perimeter',
        type: 'vip_sterile_corridor',
        blockedEdgeKey: 'node-innespeta-ring__node-clock-tower',
        locationDesc: 'Fort Gate Lateral Avenue approaching Heritage Pier',
        coordinates: { x: 23.5, y: 49 },
        severity: 'sterile_emergency',
        active: false,
        notes: 'Temporary Z+ security convoy sterile corridor. Activate during VIP ghat arrival.',
      },
    ],
  },
  kumbh: {
    nodes: [
      { id: 'qila-ghat', label: 'Qila Ghat (Fort Bank)', x: 42, y: 38, isSafeZone: false },
      { id: 'sangam-main', label: 'Triveni Sangam Sector 1', x: 50, y: 46, isSafeZone: false },
      { id: 'ram-ghat', label: 'Ram Ghat (Daraganj)', x: 68, y: 32, isSafeZone: false },
      { id: 'arail-ghat', label: 'Arail Ghat (South Yamuna)', x: 34, y: 72, isSafeZone: false },

      // Inland junctions & Safe Staging Grounds
      { id: 'node-kumbh-fort-gate', label: 'Akshaya Vat Parade Junction', x: 24, y: 34, isSafeZone: false },
      { id: 'node-kumbh-parade-ground', label: 'Parade Ground Central Staging (Safe Zone)', x: 14, y: 26, isSafeZone: true, safeZoneCapacity: 75000 },
      { id: 'node-kumbh-daraganj', label: 'Daraganj Shastri Approach', x: 74, y: 18, isSafeZone: false },
      { id: 'node-kumbh-jhunsi', label: 'Jhunsi Sector 4 Relief Hub (Safe Zone)', x: 86, y: 20, isSafeZone: true, safeZoneCapacity: 80000 },
      { id: 'node-kumbh-pontoon-west', label: 'Sector 2 Bund Corridor', x: 30, y: 52, isSafeZone: false },
      { id: 'node-kumbh-arail-plaza', label: 'Arail Sector 22 Tent Plaza (Safe Zone)', x: 22, y: 84, isSafeZone: true, safeZoneCapacity: 90000 },
      { id: 'node-kumbh-naini-hub', label: 'Naini Highway Transit Hub (Safe Zone)', x: 56, y: 86, isSafeZone: true, safeZoneCapacity: 65000 },
    ],
    edges: [
      { edgeKey: 'qila-ghat__node-kumbh-fort-gate', from: 'qila-ghat', to: 'node-kumbh-fort-gate', roadName: 'Akshaya Vat Fort Ramp', distanceM: 450, widthM: 6, mobilityFriendly: false },
      { edgeKey: 'qila-ghat__node-kumbh-pontoon-west', from: 'qila-ghat', to: 'node-kumbh-pontoon-west', roadName: 'Western Fort Trench Path', distanceM: 520, widthM: 12, mobilityFriendly: true },
      { edgeKey: 'sangam-main__node-kumbh-pontoon-west', from: 'sangam-main', to: 'node-kumbh-pontoon-west', roadName: 'Pontoon Bridge 3 Express Exit', distanceM: 580, widthM: 14, mobilityFriendly: true },
      { edgeKey: 'sangam-main__ram-ghat', from: 'sangam-main', to: 'ram-ghat', roadName: 'Pontoon Bridge 2 East Link', distanceM: 690, widthM: 10, mobilityFriendly: false },
      { edgeKey: 'sangam-main__arail-ghat', from: 'sangam-main', to: 'arail-ghat', roadName: 'Yamuna South Crossing Ferry/Bridge', distanceM: 760, widthM: 12, mobilityFriendly: true },
      { edgeKey: 'ram-ghat__node-kumbh-daraganj', from: 'ram-ghat', to: 'node-kumbh-daraganj', roadName: 'Daraganj Bund Overbridge', distanceM: 490, widthM: 12, mobilityFriendly: true },
      { edgeKey: 'node-kumbh-daraganj__node-kumbh-jhunsi', from: 'node-kumbh-daraganj', to: 'node-kumbh-jhunsi', roadName: 'Shastri Bridge Wide Arterial', distanceM: 620, widthM: 18, mobilityFriendly: true },
      { edgeKey: 'node-kumbh-fort-gate__node-kumbh-parade-ground', from: 'node-kumbh-fort-gate', to: 'node-kumbh-parade-ground', roadName: 'Mela Parade Ground Avenue', distanceM: 480, widthM: 18, mobilityFriendly: true },
      { edgeKey: 'node-kumbh-pontoon-west__node-kumbh-fort-gate', from: 'node-kumbh-pontoon-west', to: 'node-kumbh-fort-gate', roadName: 'Kali Road Bund Link', distanceM: 510, widthM: 12, mobilityFriendly: true },
      { edgeKey: 'node-kumbh-pontoon-west__arail-ghat', from: 'node-kumbh-pontoon-west', to: 'arail-ghat', roadName: 'West Bank Promenade', distanceM: 640, widthM: 14, mobilityFriendly: true },
      { edgeKey: 'arail-ghat__node-kumbh-arail-plaza', from: 'arail-ghat', to: 'node-kumbh-arail-plaza', roadName: 'Arail 20m Paved Promenade', distanceM: 430, widthM: 20, mobilityFriendly: true },
      { edgeKey: 'arail-ghat__node-kumbh-naini-hub', from: 'arail-ghat', to: 'node-kumbh-naini-hub', roadName: 'Naini Bypass Express Road', distanceM: 720, widthM: 18, mobilityFriendly: true },
    ],
    defaultHazards: [
      {
        id: 'haz-kumbh-fort-arch',
        name: 'Fort Masonry Arched Gate Lock',
        type: 'barricade_lock',
        blockedEdgeKey: 'qila-ghat__node-kumbh-fort-gate',
        locationDesc: 'Narrow stone rampart exit beneath Akbar Fort',
        coordinates: { x: 33, y: 36 },
        severity: 'blocked',
        active: true,
        notes: 'High crush pressure at tree-root constriction; outward exit locked.',
      },
      {
        id: 'haz-kumbh-ndrf-ambulance',
        name: 'NDRF Central Hospital Green Corridor',
        type: 'emergency_vehicle_zone',
        blockedEdgeKey: 'sangam-main__ram-ghat',
        locationDesc: 'Pontoon Bridge 2 Central Spine',
        coordinates: { x: 59, y: 39 },
        severity: 'sterile_emergency',
        active: true,
        notes: 'Dedicated ambulance & fire tender pontoon lane; no pedestrian outflow.',
      },
    ],
  },
};

function matchesEdgeKey(edgeKey: string, a: string, b: string): boolean {
  return edgeKey === `${a}__${b}` || edgeKey === `${b}__${a}`;
}

function runDijkstraToBestSafeZone(
  network: EventEvacuationNetwork,
  sourceNodeId: string,
  blockedEdgeKeys: Set<string>,
  penalizedNodes: Set<string>,
  mobilityPriority: 'standard' | 'elderly_wheelchair'
): { nodeIds: string[]; edges: GraphEdge[]; totalCost: number } | null {
  const distances: Record<string, number> = {};
  const previousNode: Record<string, string | null> = {};
  const previousEdge: Record<string, GraphEdge | null> = {};
  const unvisited = new Set<string>();

  network.nodes.forEach((n) => {
    distances[n.id] = Infinity;
    previousNode[n.id] = null;
    previousEdge[n.id] = null;
    unvisited.add(n.id);
  });

  distances[sourceNodeId] = 0;

  while (unvisited.size > 0) {
    let current: string | null = null;
    let bestDist = Infinity;

    for (const nodeId of unvisited) {
      if (distances[nodeId] < bestDist) {
        bestDist = distances[nodeId];
        current = nodeId;
      }
    }

    if (!current || bestDist === Infinity) break;
    unvisited.delete(current);

    const currentNodeObj = network.nodes.find((n) => n.id === current);
    if (currentNodeObj?.isSafeZone && current !== sourceNodeId) {
      // Reconstruct path
      const nodeIds: string[] = [];
      const edges: GraphEdge[] = [];
      let trace: string | null = current;
      while (trace) {
        nodeIds.unshift(trace);
        const e = previousEdge[trace];
        if (e) edges.unshift(e);
        trace = previousNode[trace];
      }
      return { nodeIds, edges, totalCost: bestDist };
    }

    // Explore neighbors
    for (const edge of network.edges) {
      if (edge.from !== current && edge.to !== current) continue;
      const neighbor = edge.from === current ? edge.to : edge.from;
      if (!unvisited.has(neighbor)) continue;

      const isEdgeBlocked =
        blockedEdgeKeys.has(edge.edgeKey) ||
        blockedEdgeKeys.has(`${edge.to}__${edge.from}`);
      if (isEdgeBlocked) continue;

      let weight = edge.distanceM;
      // Reward wide corridors, penalize narrow bottlenecks
      if (edge.widthM < 6) weight *= 1.45;
      else if (edge.widthM >= 12) weight *= 0.88;

      if (mobilityPriority === 'elderly_wheelchair' && !edge.mobilityFriendly) {
        weight *= 2.6;
      }
      if (penalizedNodes.has(neighbor)) {
        weight += 900; // encourage diverse secondary backup route
      }

      const candidate = distances[current] + weight;
      if (candidate < distances[neighbor]) {
        distances[neighbor] = candidate;
        previousNode[neighbor] = current;
        previousEdge[neighbor] = edge;
      }
    }
  }

  return null;
}

export function computeDynamicEvacuationCorridors(params: {
  event: EventType;
  sourceGhat: GhatSector;
  hazards: EvacuationHazardZone[];
  headcountToEvacuate: number;
  mobilityPriority: 'standard' | 'elderly_wheelchair';
}): {
  primaryCorridor: EvacuationRouteCorridor;
  secondaryCorridor: EvacuationRouteCorridor;
} {
  const { event, sourceGhat, hazards, headcountToEvacuate, mobilityPriority } = params;
  const network = EVACUATION_NETWORKS[event] || EVACUATION_NETWORKS.godavari;

  const activeHazards = hazards.filter((h) => h.active);
  const blockedKeys = new Set(activeHazards.map((h) => h.blockedEdgeKey));

  const sourceId = network.nodes.some((n) => n.id === sourceGhat.id)
    ? sourceGhat.id
    : network.nodes[0].id;

  const primarySol =
    runDijkstraToBestSafeZone(network, sourceId, blockedKeys, new Set(), mobilityPriority) ||
    runDijkstraToBestSafeZone(network, sourceId, new Set(), new Set(), mobilityPriority);

  const primaryIntermediateNodes = new Set<string>(
    primarySol ? primarySol.nodeIds.slice(1) : []
  );

  // Also avoid primary's final safe zone if possible so backup distributes crowd load
  const secondarySol =
    runDijkstraToBestSafeZone(
      network,
      sourceId,
      blockedKeys,
      primaryIntermediateNodes,
      mobilityPriority
    ) ||
    runDijkstraToBestSafeZone(network, sourceId, new Set(), primaryIntermediateNodes, mobilityPriority) ||
    primarySol;

  const buildCorridor = (
    sol: { nodeIds: string[]; edges: GraphEdge[]; totalCost: number } | null,
    tier: 'primary' | 'secondary_backup',
    shareRatio: number
  ): EvacuationRouteCorridor => {
    if (!sol || sol.edges.length === 0) {
      return {
        corridorId: tier === 'primary' ? 'EVAC-ALPHA-1' : 'EVAC-BETA-2',
        routeName: `${sourceGhat.name.split('(')[0].trim()} Perimeter Safe Corridor`,
        tier,
        destinationSafeZone: 'Nearest Outer Ring Relief Plaza',
        estimatedClearanceMins: 14,
        walkingDistanceM: 650,
        corridorWidthM: 12,
        maxThroughputPpm: 320,
        avoidedHazards: activeHazards.map((h) => h.name),
        waypoints: [
          { x: sourceGhat.coordinates.x, y: sourceGhat.coordinates.y, label: sourceGhat.name.split('(')[0].trim() },
          { x: Math.max(8, sourceGhat.coordinates.x - 16), y: Math.min(92, sourceGhat.coordinates.y + 18), label: 'Safe Relief Zone' },
        ],
        turnByTurnDirectives: [
          `Exit ${sourceGhat.name.split('(')[0].trim()} via wide outer steps avoiding blocked lanes.`,
          'Proceed calmly along barricaded pedestrian zone to Relief Plaza.',
        ],
        bottleneckCheck: 'Manual Police perimeter sweep advised — all standard links congested.',
        marshalStationsNeeded: 8,
      };
    }

    const totalDistM = sol.edges.reduce((acc, e) => acc + e.distanceM, 0);
    const minWidthM = Math.min(...sol.edges.map((e) => e.widthM));
    // Standard pedestrian evacuation flow: ~55 people/min per meter of unobstructed corridor width
    const throughputPpm = Math.max(140, Math.round(minWidthM * 48));
    const allocatedHeadcount = Math.max(400, Math.round(headcountToEvacuate * shareRatio));
    const walkTimeMins = Math.round(totalDistM / (mobilityPriority === 'elderly_wheelchair' ? 48 : 65));
    const flowClearanceMins = Math.max(
      walkTimeMins + 4,
      Math.min(45, Math.round(allocatedHeadcount / throughputPpm) + walkTimeMins)
    );

    const destNode = network.nodes.find((n) => n.id === sol.nodeIds[sol.nodeIds.length - 1]);
    const waypoints = sol.nodeIds.map((nid) => {
      const nodeObj = network.nodes.find((n) => n.id === nid);
      return {
        x: nodeObj?.x ?? sourceGhat.coordinates.x,
        y: nodeObj?.y ?? sourceGhat.coordinates.y,
        label: nodeObj?.label ?? nid,
      };
    });

    const avoided = activeHazards
      .filter((h) => !sol.edges.some((e) => matchesEdgeKey(h.blockedEdgeKey, e.from, e.to)))
      .map((h) => `${h.name} (${h.type === 'emergency_vehicle_zone' ? 'Ambulance Sterile' : 'Blocked'})`);

    const directives = sol.edges.map((e, i) => {
      const nextNode = network.nodes.find((n) => n.id === sol.nodeIds[i + 1]);
      return `Step ${i + 1}: Follow ${e.roadName} (${e.distanceM}m, ${e.widthM}m wide) toward ${nextNode?.label || 'Next Junction'}.`;
    });

    const firstRoad = sol.edges[0]?.roadName || 'Outer Arterial';
    const destName = destNode?.label || 'Safe Assembly Zone';

    return {
      corridorId: tier === 'primary' ? 'EVAC-ALPHA-1' : 'EVAC-BETA-2',
      routeName: `${firstRoad} → ${destName.replace(' (Safe Zone)', '')}`,
      tier,
      destinationSafeZone: destName.replace(' (Safe Zone)', ''),
      estimatedClearanceMins: flowClearanceMins,
      walkingDistanceM: totalDistM,
      corridorWidthM: minWidthM,
      maxThroughputPpm: throughputPpm,
      avoidedHazards: avoided,
      waypoints,
      turnByTurnDirectives: directives,
      bottleneckCheck:
        minWidthM >= 10
          ? `Unobstructed wide corridor (${minWidthM}m minimum width) — low crush probability.`
          : `Moderate pinch at ${minWidthM}m segment — station 2-way rope dividers & volunteer marshals.`,
      marshalStationsNeeded: Math.max(4, sol.edges.length * 3),
    };
  };

  return {
    primaryCorridor: buildCorridor(primarySol, 'primary', 0.65),
    secondaryCorridor: buildCorridor(secondarySol, 'secondary_backup', 0.35),
  };
}
