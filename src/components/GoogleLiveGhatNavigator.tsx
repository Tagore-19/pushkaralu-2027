// Source: Google Maps Platform Code Assist
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  APIProvider,
  Map as GoogleMapCanvas,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useMap,
  useMapsLibrary,
  MapCameraChangedEvent,
  MapCameraProps,
} from '@vis.gl/react-google-maps';
import { usePushkar } from '../context/PushkarContext';
import { GhatSector, TransitGhatRoute } from '../types';
import {
  LiveGeoPosition,
  VerifiedGhatLocation,
  estimateWalkingMinutes,
  formatLatLongDisplay,
  haversineDistanceMeters,
  loadVerifiedGhatLocations,
  requestCurrentGpsPosition,
  resolveGhatCoordinates,
  saveVerifiedGhatLocation,
} from '../lib/geolocation';
import {
  Navigation,
  MapPin,
  Compass,
  RefreshCw,
  AlertTriangle,
  Clock,
  Footprints,
  Bus,
  ExternalLink,
  Maximize2,
  WifiOff,
  LocateFixed,
  Search,
  CheckCircle2,
  Car,
  X,
} from 'lucide-react';

import pushkarGhatPhoto from '../assets/images/godavari_pushkar_ghat_1793939554438.jpg';
import kotilingalaGhatPhoto from '../assets/images/kotilingala_ghat_aerial_1793939568622.jpg';

interface GoogleLiveGhatNavigatorProps {
  onOpenOfflineMap?: () => void;
}

interface ComputedRouteSummary {
  distanceMeters: number;
  durationMillis: number;
  steps: string[];
}

interface ActiveOriginState {
  label: string;
  lat: number;
  lng: number;
  accuracyMeters?: number;
  source: 'gps' | 'search' | 'corridor';
}

const DEFAULT_GODAVARI_CENTER = { lat: 16.9922, lng: 81.7745 };

/**
 * Renders live Google Maps Routes API polylines using modern Route.computeRoutes()
 * (no legacy DirectionsService) with strict request-key deduplication.
 */
const GhatLiveRouteOverlay: React.FC<{
  origin: { lat: number; lng: number } | null;
  destination: { lat: number; lng: number } | null;
  travelMode: 'WALKING' | 'DRIVING';
  onSummaryChange: (summary: ComputedRouteSummary | null, errorMsg: string | null, loading: boolean) => void;
}> = ({ origin, destination, travelMode, onSummaryChange }) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');

  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{
    key: string;
    promise: ReturnType<typeof google.maps.routes.Route.computeRoutes>;
  } | null>(null);
  const onSummaryRef = useRef(onSummaryChange);

  useEffect(() => {
    onSummaryRef.current = onSummaryChange;
  });

  const originKey = origin ? `${origin.lat.toFixed(5)},${origin.lng.toFixed(5)}` : '';
  const destKey = destination ? `${destination.lat.toFixed(5)},${destination.lng.toFixed(5)}` : '';

  useEffect(() => {
    if (!originKey || !destKey) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;
      inFlightRef.current = null;
      onSummaryRef.current(null, null, false);
      return;
    }

    if (!routesLib || !map || !origin || !destination) {
      return;
    }

    const requestKey = `${originKey}->${destKey}:${travelMode}`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    let activePromise: ReturnType<typeof google.maps.routes.Route.computeRoutes>;

    if (inFlightRef.current?.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: { lat: origin.lat, lng: origin.lng },
        destination: { lat: destination.lat, lng: destination.lng },
        travelMode,
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport', 'legs'],
      };

      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    onSummaryRef.current(null, null, true);

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;

        if (!routes || routes.length === 0) {
          onSummaryRef.current(null, 'No route found between these coordinates.', false);
          return;
        }

        const primaryRoute = routes[0];
        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline: google.maps.Polyline) => {
          polyline.setOptions({
            strokeColor: travelMode === 'WALKING' ? '#EA580C' : '#2563EB',
            strokeWeight: 5,
            strokeOpacity: 0.9,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, 48);
        }

        const legSteps: string[] = [];
        const firstLeg = primaryRoute.legs?.[0];
        if (firstLeg?.steps) {
          firstLeg.steps.forEach((step) => {
            if (step.instructions) {
              legSteps.push(step.instructions);
            }
          });
        }

        onSummaryRef.current(
          {
            distanceMeters: primaryRoute.distanceMeters ?? 0,
            durationMillis: primaryRoute.durationMillis ?? 0,
            steps: legSteps,
          },
          null,
          false
        );
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        // Latch failed key so failed/rate-limited inputs never auto-retry
        lastFetchedKeyRef.current = requestKey;
        const msg = err instanceof Error ? err.message : 'Unable to compute live route right now.';
        if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429') || msg.includes('Quota')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onSummaryRef.current(null, 'Unable to load live route directions. Check network or API quota.', false);
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originKey, destKey, travelMode]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
};

/**
 * Resolves and caches Google Maps Place coordinates on-demand for any Ghat missing preset lat/lng
 * (e.g. Dowleswaram Ghat or Kumbh Mela Ghats), and provides a modern Place Autocomplete search bar
 * powered by AutocompleteSuggestion + Place.fetchFields (no legacy PlacesService).
 */
const PlacesSearchAndGhatVerifier: React.FC<{
  ghats: GhatSector[];
  verifiedCoords: Record<string, VerifiedGhatLocation>;
  mapCenter: { lat: number; lng: number };
  onVerifiedGhat: (ghatId: string, loc: VerifiedGhatLocation) => void;
  onSelectOriginPlace: (origin: ActiveOriginState) => void;
  onSyncCamera: (center: { lat: number; lng: number }, zoom?: number) => void;
}> = ({
  ghats,
  verifiedCoords,
  mapCenter,
  onVerifiedGhat,
  onSelectOriginPlace,
  onSyncCamera,
}) => {
  const placesLib = useMapsLibrary('places');
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const lastFetchedQueryRef = useRef<string | null>(null);
  const resolvedAttemptedRef = useRef<Record<string, boolean>>({});
  const onVerifiedGhatRef = useRef(onVerifiedGhat);

  useEffect(() => {
    onVerifiedGhatRef.current = onVerifiedGhat;
  });

  // Resolve coordinates once per Ghat that does not have verified or preset coordinates
  useEffect(() => {
    if (!placesLib) return;
    const missingGhats = ghats.filter(
      (g) => !g.geoCoordinates && !verifiedCoords[g.id] && !resolvedAttemptedRef.current[g.id]
    );
    if (missingGhats.length === 0) return;

    let cancelled = false;

    const resolveMissing = async () => {
      for (const ghat of missingGhats) {
        if (cancelled) break;
        resolvedAttemptedRef.current[ghat.id] = true;
        try {
          const cleanName = ghat.name.split('(')[0].trim();
          const { places } = await placesLib.Place.searchByText({
            textQuery: `${cleanName}, ${ghat.locationCity}`,
            fields: ['id', 'displayName', 'formattedAddress', 'location', 'googleMapsURI'],
            maxResultCount: 1,
          });
          const first = places?.[0];
          if (first?.location) {
            const loc: VerifiedGhatLocation = {
              lat: first.location.lat(),
              lng: first.location.lng(),
              placeId: first.id,
              formattedAddress: first.formattedAddress || undefined,
              googleMapsUri: first.googleMapsURI || undefined,
              cachedAt: Date.now(),
            };
            saveVerifiedGhatLocation(ghat.id, loc);
            if (!cancelled) {
              onVerifiedGhatRef.current(ghat.id, loc);
            }
          }
        } catch (err) {
          console.warn(`Places lookup skipped for ${ghat.id}:`, err);
        }
      }
    };

    void resolveMissing();
    return () => {
      cancelled = true;
    };
  }, [placesLib, ghats, verifiedCoords]);

  // Debounced Places API (New) AutocompleteSuggestion for user starting address / landmark search
  useEffect(() => {
    if (!placesLib) return;
    const trimmed = query.trim();
    if (trimmed.length < 3) {
      lastFetchedQueryRef.current = null;
      setSuggestions([]);
      setSearchError(null);
      setIsSearching(false);
      return;
    }

    if (lastFetchedQueryRef.current === trimmed) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      lastFetchedQueryRef.current = trimmed;

      const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new AutocompleteSessionToken();
      }

      setIsSearching(true);
      setSearchError(null);

      AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: trimmed,
        sessionToken: sessionTokenRef.current,
        includedRegionCodes: ['in'],
        locationBias: {
          center: { lat: mapCenter.lat, lng: mapCenter.lng },
          radius: 25000,
        },
      })
        .then((res) => {
          if (cancelled) return;
          setSuggestions(res.suggestions || []);
          setIsSearching(false);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          setSuggestions([]);
          setIsSearching(false);
          const msg = err instanceof Error ? err.message : String(err);
          if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
          setSearchError('Could not load place suggestions right now.');
        });
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [placesLib, query, mapCenter.lat, mapCenter.lng]);

  const handleSelectSuggestion = async (suggestion: google.maps.places.AutocompleteSuggestion) => {
    if (!suggestion.placePrediction) return;
    const place = suggestion.placePrediction.toPlace();
    try {
      await place.fetchFields({
        fields: ['displayName', 'formattedAddress', 'location', 'viewport'],
      });
      if (place.location) {
        const lat = place.location.lat();
        const lng = place.location.lng();
        const label = place.displayName || place.formattedAddress || suggestion.placePrediction.text.text;
        onSelectOriginPlace({
          label,
          lat,
          lng,
          source: 'search',
        });
        onSyncCamera({ lat, lng }, 15);
      }
      setQuery('');
      setSuggestions([]);
      sessionTokenRef.current = null;
      lastFetchedQueryRef.current = null;
    } catch (err) {
      console.error('Place fetchFields error:', err);
      setSearchError('Could not fetch coordinates for the selected place.');
    }
  };

  return (
    <div className="relative w-full">
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search your exact hotel, railway gate, or landmark..."
          aria-label="Search starting landmark with Google Places"
          className="w-full min-h-[44px] pl-9 pr-9 py-2 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSuggestions([]);
              setSearchError(null);
            }}
            aria-label="Clear location search"
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {isSearching && (
        <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 px-1">
          Searching verified Google Maps places...
        </div>
      )}

      {searchError && (
        <div className="mt-1 text-[11px] text-red-700 dark:text-red-400 px-1">
          {searchError}
        </div>
      )}

      {suggestions.length > 0 && (
        <ul className="absolute z-30 left-0 right-0 mt-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl divide-y divide-slate-100 dark:divide-slate-800 max-h-60 overflow-y-auto">
          {suggestions.map((suggestion) => {
            const pred = suggestion.placePrediction;
            if (!pred) return null;
            return (
              <li key={pred.placeId || pred.text.text}>
                <button
                  type="button"
                  onClick={() => void handleSelectSuggestion(suggestion)}
                  className="w-full text-left px-3.5 py-2.5 hover:bg-orange-50 dark:hover:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 flex items-center gap-2 cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                  <span className="truncate">{pred.text.text}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export const GoogleLiveGhatNavigator: React.FC<GoogleLiveGhatNavigatorProps> = ({
  onOpenOfflineMap,
}) => {
  const {
    ghats,
    event,
    transitRoutes,
    selectedTransitRoute,
    setSelectedTransitRoute,
    livePullUpdates,
    pullLatestUpdates,
    isPullingUpdates,
    googleMapsApiKey,
    language,
    setSelectedGhat,
  } = usePushkar();

  const [verifiedCoords, setVerifiedCoords] = useState<Record<string, VerifiedGhatLocation>>(() =>
    loadVerifiedGhatLocations()
  );
  const [selectedGhatMarker, setSelectedGhatMarker] = useState<GhatSector | null>(null);
  const [targetGhatId, setTargetGhatId] = useState<string>(ghats[0]?.id || 'saraswati-ghat');
  const [activeRoute, setActiveRoute] = useState<TransitGhatRoute>(
    selectedTransitRoute || transitRoutes[0]
  );
  const [activePhotoModal, setActivePhotoModal] = useState<'pushkar' | 'kotilingala' | null>(null);
  const [travelMode, setTravelMode] = useState<'WALKING' | 'DRIVING'>('WALKING');

  // Accurate Device GPS State
  const [userGps, setUserGps] = useState<LiveGeoPosition | null>(null);
  const [isLocatingGps, setIsLocatingGps] = useState<boolean>(false);
  const [isLiveTracking, setIsLiveTracking] = useState<boolean>(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [activeOrigin, setActiveOrigin] = useState<ActiveOriginState | null>(null);

  // Live Google Routes API state
  const [computedRoute, setComputedRoute] = useState<ComputedRouteSummary | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [isComputingRoute, setIsComputingRoute] = useState<boolean>(false);

  // Camera state (controlled WITH onCameraChanged so interactive pan/zoom works smoothly)
  const [cameraProps, setCameraProps] = useState<MapCameraProps>({
    center: DEFAULT_GODAVARI_CENTER,
    zoom: 14,
  });

  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOn = () => setIsOnline(true);
    const onOff = () => setIsOnline(false);
    window.addEventListener('online', onOn);
    window.addEventListener('offline', onOff);
    return () => {
      window.removeEventListener('online', onOn);
      window.removeEventListener('offline', onOff);
    };
  }, []);

  // Re-center camera cleanly when switching between Godavari and Kumbh events
  useEffect(() => {
    const firstWithCoords = ghats.find((g) => resolveGhatCoordinates(g, verifiedCoords) !== null);
    if (firstWithCoords) {
      const coords = resolveGhatCoordinates(firstWithCoords, verifiedCoords)!;
      setCameraProps({ center: coords, zoom: 13 });
      setTargetGhatId(firstWithCoords.id);
    } else if (ghats[0]) {
      setTargetGhatId(ghats[0].id);
    }
  }, [event]);

  const handleVerifiedGhat = useCallback((ghatId: string, loc: VerifiedGhatLocation) => {
    setVerifiedCoords((prev) => ({
      ...prev,
      [ghatId]: loc,
    }));
  }, []);

  const syncCamera = useCallback((center: { lat: number; lng: number }, zoom?: number) => {
    setCameraProps((prev) => ({
      ...prev,
      center,
      ...(typeof zoom === 'number' ? { zoom } : {}),
    }));
  }, []);

  // WatchPosition effect when Live GPS tracking toggle is active
  useEffect(() => {
    if (!isLiveTracking || typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const nextPos: LiveGeoPosition = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracyMeters: Math.round(pos.coords.accuracy || 20),
          timestamp: pos.timestamp || Date.now(),
          source: 'browser_gps',
        };
        setUserGps(nextPos);
        setGpsError(null);
        setActiveOrigin({
          label: `My Live GPS (±${nextPos.accuracyMeters}m)`,
          lat: nextPos.lat,
          lng: nextPos.lng,
          accuracyMeters: nextPos.accuracyMeters,
          source: 'gps',
        });
      },
      (err) => {
        setGpsError(
          err.code === err.PERMISSION_DENIED
            ? 'GPS permission denied. Enable location access or search a landmark.'
            : 'Live GPS signal interrupted. Retrying...'
        );
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 4000 }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [isLiveTracking]);

  const handleUseMyLocation = async () => {
    setIsLocatingGps(true);
    setGpsError(null);
    try {
      const pos = await requestCurrentGpsPosition();
      setUserGps(pos);
      setActiveOrigin({
        label: `My Accurate GPS (±${pos.accuracyMeters}m)`,
        lat: pos.lat,
        lng: pos.lng,
        accuracyMeters: pos.accuracyMeters,
        source: 'gps',
      });
      syncCamera({ lat: pos.lat, lng: pos.lng }, 15);
      setIsLiveTracking(true);
    } catch (err: unknown) {
      setGpsError(err instanceof Error ? err.message : 'Unable to capture live GPS.');
    } finally {
      setIsLocatingGps(false);
    }
  };

  const apiKey = googleMapsApiKey || import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

  const targetGhat = useMemo(
    () => ghats.find((g) => g.id === targetGhatId) || ghats[0],
    [ghats, targetGhatId]
  );

  const targetGhatCoords = useMemo(
    () => (targetGhat ? resolveGhatCoordinates(targetGhat, verifiedCoords) : null),
    [targetGhat, verifiedCoords]
  );

  // Closest calm & nearest Ghat relative to active origin (GPS or searched landmark)
  const ghatDistancesFromOrigin = useMemo(() => {
    if (!activeOrigin) return {};
    const distances: Record<string, { meters: number; walkMins: number }> = {};
    ghats.forEach((g) => {
      const c = resolveGhatCoordinates(g, verifiedCoords);
      if (c) {
        const meters = haversineDistanceMeters(activeOrigin, c);
        distances[g.id] = {
          meters,
          walkMins: estimateWalkingMinutes(meters),
        };
      }
    });
    return distances;
  }, [activeOrigin, ghats, verifiedCoords]);

  const nearestCalmGhat = useMemo(() => {
    if (!activeOrigin) return null;
    const candidates = ghats.filter(
      (g) => g.density < 2.5 && !g.bathingSuspended && resolveGhatCoordinates(g, verifiedCoords)
    );
    if (candidates.length === 0) return null;
    return [...candidates].sort((a, b) => {
      const da = ghatDistancesFromOrigin[a.id]?.meters ?? Infinity;
      const db = ghatDistancesFromOrigin[b.id]?.meters ?? Infinity;
      return da - db;
    })[0];
  }, [activeOrigin, ghats, verifiedCoords, ghatDistancesFromOrigin]);

  const handleSelectRoute = (route: TransitGhatRoute) => {
    setActiveRoute(route);
    setSelectedTransitRoute(route);
    setTargetGhatId(route.toGhatId);
    setActiveOrigin({
      label: route.fromName.split('(')[0].trim(),
      lat: route.fromCoordinates.lat,
      lng: route.fromCoordinates.lng,
      source: 'corridor',
    });
    syncCamera(
      {
        lat: (route.fromCoordinates.lat + route.toCoordinates.lat) / 2,
        lng: (route.fromCoordinates.lng + route.toCoordinates.lng) / 2,
      },
      14
    );
  };

  const handleRouteSummary = useCallback(
    (summary: ComputedRouteSummary | null, err: string | null, loading: boolean) => {
      setComputedRoute(summary);
      setRouteError(err);
      setIsComputingRoute(loading);
    },
    []
  );

  const getStatusColor = (status: GhatSector['status']) => {
    switch (status) {
      case 'nominal':
        return { pinBg: '#10B981', glyph: '#ffffff', border: '#059669' };
      case 'moderate':
        return { pinBg: '#3B82F6', glyph: '#ffffff', border: '#2563EB' };
      case 'congested':
        return { pinBg: '#F59E0B', glyph: '#ffffff', border: '#D97706' };
      case 'surge_critical':
        return { pinBg: '#EF4444', glyph: '#ffffff', border: '#DC2626' };
    }
  };

  const buildGoogleMapsDirectionsHref = (dest: { lat: number; lng: number }) => {
    const modeParam = travelMode === 'WALKING' ? 'walking' : 'driving';
    if (activeOrigin) {
      return `https://www.google.com/maps/dir/?api=1&origin=${activeOrigin.lat},${activeOrigin.lng}&destination=${dest.lat},${dest.lng}&travelmode=${modeParam}`;
    }
    return `https://www.google.com/maps/dir/?api=1&destination=${dest.lat},${dest.lng}&travelmode=${modeParam}`;
  };

  return (
    <div className="space-y-6 mb-12">
      {/* Header Banner */}
      <div className="p-5 sm:p-6 bg-orange-50/70 dark:bg-slate-900 border border-orange-200 dark:border-slate-800 rounded-2xl shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-orange-600 flex items-center justify-center text-white shadow-sm shrink-0">
              <Compass className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                Live Google Maps Ghat Navigator
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Use your accurate device GPS or search any starting address for live routes and distance to verified river Ghats.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={isLocatingGps}
              className={`min-h-[44px] py-2 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-sm cursor-pointer whitespace-nowrap ${
                userGps
                  ? 'bg-blue-600 hover:bg-blue-700 text-white'
                  : 'bg-orange-600 hover:bg-orange-700 text-white'
              } disabled:opacity-60`}
            >
              <LocateFixed className="w-4 h-4 shrink-0" />
              <span>
                {isLocatingGps
                  ? 'Acquiring GPS...'
                  : userGps
                  ? `GPS Active (±${userGps.accuracyMeters}m)`
                  : 'Use My Accurate Location'}
              </span>
            </button>

            {onOpenOfflineMap && (
              <button
                type="button"
                onClick={onOpenOfflineMap}
                className={`min-h-[44px] py-2 px-3.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer border whitespace-nowrap ${
                  !isOnline
                    ? 'bg-amber-600 hover:bg-amber-500 text-white border-amber-500'
                    : 'bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                }`}
              >
                <WifiOff className="w-4 h-4 shrink-0" />
                <span>{!isOnline ? 'Offline Map' : 'Offline Vector Map'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => pullLatestUpdates()}
              disabled={isPullingUpdates}
              className="min-h-[44px] py-2 px-3.5 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw className={`w-4 h-4 text-orange-600 ${isPullingUpdates ? 'animate-spin' : ''}`} />
              <span>{isPullingUpdates ? 'Updating...' : 'Refresh Crowds'}</span>
            </button>
          </div>
        </div>

        {/* Accurate GPS / Location Status Strip */}
        {(userGps || gpsError || nearestCalmGhat) && (
          <div className="mt-4 pt-3.5 border-t border-orange-200/70 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            {gpsError ? (
              <div className="flex items-center gap-2 text-red-700 dark:text-red-400 font-semibold">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{gpsError}</span>
              </div>
            ) : activeOrigin ? (
              <div className="flex flex-wrap items-center gap-2 text-slate-800 dark:text-slate-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>
                  Origin: <strong>{activeOrigin.label}</strong>
                </span>
                <span aria-hidden="true" className="text-slate-400">·</span>
                <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                  {formatLatLongDisplay(activeOrigin.lat, activeOrigin.lng)}
                </span>
                {userGps && (
                  <button
                    type="button"
                    onClick={() => setIsLiveTracking((v) => !v)}
                    className="ml-1 text-[11px] font-bold text-blue-700 dark:text-blue-400 underline cursor-pointer"
                  >
                    {isLiveTracking ? 'Pause Live Tracking' : 'Resume Live Tracking'}
                  </button>
                )}
              </div>
            ) : null}

            {nearestCalmGhat && ghatDistancesFromOrigin[nearestCalmGhat.id] && (
              <button
                type="button"
                onClick={() => {
                  setTargetGhatId(nearestCalmGhat.id);
                  setSelectedGhat(nearestCalmGhat);
                  const c = resolveGhatCoordinates(nearestCalmGhat, verifiedCoords);
                  if (c) syncCamera(c, 15);
                }}
                className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                Nearest Calm Ghat: {nearestCalmGhat.name.split('(')[0].trim()} (
                {(ghatDistancesFromOrigin[nearestCalmGhat.id].meters / 1000).toFixed(2)} km ·{' '}
                {ghatDistancesFromOrigin[nearestCalmGhat.id].walkMins}m walk)
              </button>
            )}
          </div>
        )}

        {/* Live Crowd Feed Notice */}
        {livePullUpdates.length > 0 && (
          <div className="mt-3 pt-3 border-t border-orange-200/60 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="font-bold text-rose-900 dark:text-rose-300">
              Alert: {livePullUpdates[0].heading}
            </div>
            <div className="text-slate-600 dark:text-slate-400 text-[11px]">
              Recommended: <strong className="text-slate-900 dark:text-white">{livePullUpdates[0].actionRecommendation}</strong>
            </div>
          </div>
        )}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Cols: Google Map Canvas + Controls */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3">
            {/* Destination & Travel Mode Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Navigation className="w-4 h-4 text-orange-600 shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {event === 'godavari'
                    ? 'Godavari Riverfront Ghats & Live GPS Routing'
                    : 'Prayagraj Kumbh Sangam Ghats & Live GPS Routing'}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={targetGhatId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setTargetGhatId(nextId);
                    const g = ghats.find((item) => item.id === nextId);
                    if (g) {
                      setSelectedGhat(g);
                      const c = resolveGhatCoordinates(g, verifiedCoords);
                      if (c) syncCamera(c, 15);
                    }
                  }}
                  aria-label="Choose destination Ghat"
                  className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                >
                  {ghats.map((g) => (
                    <option key={g.id} value={g.id}>
                      To: {g.name.split('(')[0].trim()}
                    </option>
                  ))}
                </select>

                <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setTravelMode('WALKING')}
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                      travelMode === 'WALKING'
                        ? 'bg-orange-600 text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Footprints className="w-3.5 h-3.5" />
                    <span>Walk</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTravelMode('DRIVING')}
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                      travelMode === 'DRIVING'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Car className="w-3.5 h-3.5" />
                    <span>Drive</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Map Canvas or Offline/No-Key Fallback */}
            {!isOnline || !apiKey ? (
              <div className="h-[420px] w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-6 text-center space-y-3">
                <WifiOff className="w-10 h-10 text-amber-600 dark:text-amber-400" />
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {!isOnline ? 'Offline Mode Active' : 'Google Maps API Key Initializing'}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md">
                  {!isOnline
                    ? 'Live map tiles require an internet connection. Your Offline Vector Map and accurate GPS coordinates remain fully usable.'
                    : 'Reload the page if the newly provisioned Google Maps key has not hydrated into the browser session yet.'}
                </p>
                {onOpenOfflineMap && (
                  <button
                    type="button"
                    onClick={onOpenOfflineMap}
                    className="min-h-[44px] px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-xl cursor-pointer"
                  >
                    Open Offline Vector Map
                  </button>
                )}
              </div>
            ) : (
              <APIProvider
                apiKey={apiKey}
                language={language === 'te' ? 'te' : language === 'hi' ? 'hi' : language === 'mr' ? 'mr' : 'en'}
                region="IN"
              >
                <div className="mb-3">
                  <PlacesSearchAndGhatVerifier
                    ghats={ghats}
                    verifiedCoords={verifiedCoords}
                    mapCenter={cameraProps.center}
                    onVerifiedGhat={handleVerifiedGhat}
                    onSelectOriginPlace={(originPlace) => {
                      setActiveOrigin(originPlace);
                    }}
                    onSyncCamera={syncCamera}
                  />
                </div>

                {/* Explicit CSS Height (CF2) */}
                <div className="h-[500px] w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 relative bg-slate-100 dark:bg-slate-950 shadow-inner">
                  <GoogleMapCanvas
                    mapId="DEMO_MAP_ID"
                    {...cameraProps}
                    onCameraChanged={(ev: MapCameraChangedEvent) => setCameraProps(ev.detail)}
                    gestureHandling="greedy"
                    disableDefaultUI={false}
                    internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                    className="w-full h-full"
                  >
                    {/* Live Routes API Polyline Overlay */}
                    <GhatLiveRouteOverlay
                      origin={activeOrigin ? { lat: activeOrigin.lat, lng: activeOrigin.lng } : null}
                      destination={targetGhatCoords}
                      travelMode={travelMode}
                      onSummaryChange={handleRouteSummary}
                    />

                    {/* User's Accurate Live GPS / Searched Origin Marker */}
                    {activeOrigin && (
                      <AdvancedMarker
                        position={{ lat: activeOrigin.lat, lng: activeOrigin.lng }}
                        title={activeOrigin.label}
                        zIndex={50}
                      >
                        <div className="px-2.5 py-1 bg-blue-600 text-white text-[11px] font-bold rounded-lg shadow-lg border-2 border-white flex items-center gap-1.5">
                          {activeOrigin.source === 'gps' ? (
                            <LocateFixed className="w-3.5 h-3.5 shrink-0" />
                          ) : activeOrigin.source === 'corridor' ? (
                            <Bus className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{activeOrigin.label}</span>
                        </div>
                      </AdvancedMarker>
                    )}

                    {/* Ghat Sector Advanced Markers */}
                    {ghats.map((ghat) => {
                      const coords = resolveGhatCoordinates(ghat, verifiedCoords);
                      if (!coords) return null;
                      const statusColor = getStatusColor(ghat.status);
                      const isTarget = ghat.id === targetGhatId;

                      return (
                        <AdvancedMarker
                          key={ghat.id}
                          position={coords}
                          title={ghat.name}
                          onClick={() => {
                            setSelectedGhatMarker(ghat);
                            setTargetGhatId(ghat.id);
                          }}
                        >
                          <Pin
                            background={isTarget ? '#EA580C' : statusColor.pinBg}
                            borderColor={isTarget ? '#9A3412' : statusColor.border}
                            glyphColor={statusColor.glyph}
                            scale={isTarget ? 1.2 : 1}
                          />
                        </AdvancedMarker>
                      );
                    })}

                    {/* Selected Marker Info Window */}
                    {selectedGhatMarker && resolveGhatCoordinates(selectedGhatMarker, verifiedCoords) && (
                      <InfoWindow
                        position={resolveGhatCoordinates(selectedGhatMarker, verifiedCoords)!}
                        onCloseClick={() => setSelectedGhatMarker(null)}
                      >
                        <div className="p-1 max-w-[250px] text-slate-900 font-sans space-y-1.5">
                          <h4 className="font-bold text-xs leading-tight">
                            {selectedGhatMarker.name}
                          </h4>
                          <div className="text-[11px] text-slate-600 flex items-center gap-1.5">
                            <span>Density: <strong>{selectedGhatMarker.density} ppl/m²</strong></span>
                            <span>·</span>
                            <span>Wait: <strong>{selectedGhatMarker.waitTimeMins}m</strong></span>
                          </div>
                          {verifiedCoords[selectedGhatMarker.id]?.formattedAddress && (
                            <div className="text-[10px] text-slate-500">
                              {verifiedCoords[selectedGhatMarker.id].formattedAddress}
                            </div>
                          )}
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setTargetGhatId(selectedGhatMarker.id)}
                              className="px-2 py-1 rounded bg-orange-600 text-white text-[11px] font-bold cursor-pointer"
                            >
                              Route Here
                            </button>
                            <a
                              href={buildGoogleMapsDirectionsHref(
                                resolveGhatCoordinates(selectedGhatMarker, verifiedCoords)!
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:text-blue-800 underline"
                            >
                              <span>Open Maps</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        </div>
                      </InfoWindow>
                    )}
                  </GoogleMapCanvas>
                </div>

                {/* Live Routes API Summary Strip */}
                {(isComputingRoute || computedRoute || routeError) && (
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-2">
                    {isComputingRoute ? (
                      <div className="font-semibold text-slate-700 dark:text-slate-300">
                        Computing live Google Maps {travelMode === 'WALKING' ? 'walking' : 'driving'} route...
                      </div>
                    ) : routeError ? (
                      <div className="text-red-700 dark:text-red-400 font-semibold">
                        {routeError}
                      </div>
                    ) : computedRoute ? (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900 dark:text-white">
                            Live Route to {targetGhat?.name.split('(')[0].trim()}
                          </span>
                          <span aria-hidden="true" className="text-slate-400">·</span>
                          <span className="font-mono tabular-nums font-bold text-orange-700 dark:text-orange-400">
                            {(computedRoute.distanceMeters / 1000).toFixed(2)} km
                          </span>
                          <span aria-hidden="true" className="text-slate-400">·</span>
                          <span className="font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                            {Math.max(1, Math.round(computedRoute.durationMillis / 60000))} mins
                          </span>
                        </div>
                        {targetGhatCoords && (
                          <a
                            href={buildGoogleMapsDirectionsHref(targetGhatCoords)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-bold text-orange-700 dark:text-orange-400 hover:underline"
                          >
                            <span>Turn-by-Turn in Google Maps</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    ) : null}
                  </div>
                )}
              </APIProvider>
            )}
          </div>

          {/* Authentic Sacred Ghat Visuals */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Sacred Ghat Steps & Safety Corridors
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Reference visuals of Pushkar and Kotilingala bathing steps and barricaded approaches.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="group rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={pushkarGhatPhoto}
                    alt="Pushkar Ghat Rajahmundry"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-lg bg-black/70 text-white text-[10px] font-bold">
                    Pushkar Ghat · Heritage Center
                  </div>
                  <button
                    type="button"
                    onClick={() => setActivePhotoModal('pushkar')}
                    className="absolute bottom-2.5 right-2.5 p-2 rounded-lg bg-white/95 text-slate-900 hover:bg-white text-xs shadow-md cursor-pointer"
                    title="Enlarge Photo"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="p-3.5 space-y-1">
                  <h4 className="font-bold text-xs text-slate-900 dark:text-white">
                    Pushkar Main Heritage Steps & Dipping Pool
                  </h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                    Wide granite steps with safety nets extending into the Godavari river current.
                  </p>
                </div>
              </div>

              <div className="group rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={kotilingalaGhatPhoto}
                    alt="Kotilingala Ghat Aerial View"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-lg bg-black/70 text-white text-[10px] font-bold">
                    Kotilingala Ghat · Sacred Complex
                  </div>
                  <button
                    type="button"
                    onClick={() => setActivePhotoModal('kotilingala')}
                    className="absolute bottom-2.5 right-2.5 p-2 rounded-lg bg-white/95 text-slate-900 hover:bg-white text-xs shadow-md cursor-pointer"
                    title="Enlarge Photo"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="p-3.5 space-y-1">
                  <h4 className="font-bold text-xs text-slate-900 dark:text-white">
                    Kotilingala Shiva Shrine & Apron Terrace
                  </h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                    Aerial view of the promenade, metered entry gates, and riverbank holding pens.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right 4 Cols: Transit Corridors & Turn-by-Turn Steps */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Preset Transit Corridors
              </span>
              <span className="text-[11px] font-bold text-orange-600 font-mono">
                {transitRoutes.length} Routes
              </span>
            </div>

            <div className="space-y-2">
              {transitRoutes.map((route) => {
                const isSelected = activeRoute?.id === route.id && activeOrigin?.source === 'corridor';
                return (
                  <button
                    key={route.id}
                    type="button"
                    onClick={() => handleSelectRoute(route)}
                    className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-orange-50 dark:bg-orange-950/40 border-orange-400 dark:border-orange-600 shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-950/50 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-bold text-xs text-slate-900 dark:text-white leading-tight">
                        {route.title}
                      </span>
                      <span
                        className={`text-[10px] font-bold shrink-0 ${
                          route.crowdFriction === 'clear'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {route.crowdFriction === 'clear' ? 'Clear' : 'Busy'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      <Footprints className="w-3 h-3 text-slate-400" />
                      <span>{route.walkingDistanceKm} km</span>
                      <span>·</span>
                      <Clock className="w-3 h-3 text-slate-400" />
                      <span>{route.walkingTimeMins} mins</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Steps or Preset Guidance */}
          {(computedRoute?.steps.length || activeRoute) && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
              <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                  {computedRoute?.steps.length ? 'Live Google Maps Steps' : 'Barricaded Corridor Guidance'}
                </span>
                <h4 className="font-bold text-sm text-slate-900 dark:text-white mt-0.5">
                  {activeOrigin ? activeOrigin.label : activeRoute.fromName}
                </h4>
                <div className="text-xs text-orange-600 font-semibold mt-1">
                  Destination: {targetGhat?.name || activeRoute.toGhatName}
                </div>
              </div>

              <ol className="space-y-2 text-xs max-h-72 overflow-y-auto pr-1">
                {(computedRoute?.steps.length
                  ? computedRoute.steps.slice(0, 8)
                  : activeRoute.directionsSteps
                ).map((step, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-slate-700 dark:text-slate-300 leading-snug"
                  >
                    <span className="w-5 h-5 rounded-full bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300 font-mono font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{step.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()}</span>
                  </li>
                ))}
              </ol>

              {targetGhatCoords && (
                <a
                  href={buildGoogleMapsDirectionsHref(targetGhatCoords)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[44px] py-2.5 px-4 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-md shadow-orange-600/30"
                >
                  <Navigation className="w-4 h-4" />
                  <span>Start Navigation in Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Lightbox Modal */}
      {activePhotoModal && (
        <div
          onClick={() => setActivePhotoModal(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-4xl w-full bg-slate-900 rounded-2xl overflow-hidden shadow-2xl border border-slate-700"
          >
            <div className="p-3 bg-slate-950 flex items-center justify-between text-white border-b border-slate-800">
              <span className="font-bold text-xs">
                {activePhotoModal === 'pushkar'
                  ? 'Pushkar Ghat Rajahmundry · Sacred Granite Dipping Pool'
                  : 'Kotilingala Ghat Complex Aerial Perspective'}
              </span>
              <button
                type="button"
                onClick={() => setActivePhotoModal(null)}
                className="text-slate-400 hover:text-white p-1 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <img
              src={activePhotoModal === 'pushkar' ? pushkarGhatPhoto : kotilingalaGhatPhoto}
              alt="Ghat View"
              className="w-full max-h-[75vh] object-contain bg-black"
            />
          </div>
        </div>
      )}
    </div>
  );
};
