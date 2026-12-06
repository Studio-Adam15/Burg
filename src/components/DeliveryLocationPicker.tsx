import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  CheckCircle2,
  Crosshair,
  ExternalLink,
  Loader2,
  MapPin,
  Search,
} from 'lucide-react';
import { DeliveryDetails } from '../types/burgerizz';
import { buildGoogleMapsPinUrl, isValidCoordinatePair } from '../utils/cartLogic';

// Amman center coordinates (default map starting point before customer pins)
const AMMAN_CENTER = { lat: 31.9539, lng: 35.9106 };

export interface DeliveryLocationValue {
  deliveryAddress: string;
  deliveryDetails: DeliveryDetails;
  latitude: number | null;
  longitude: number | null;
  locationConfirmed: boolean;
}

interface DeliveryLocationPickerProps {
  value: DeliveryLocationValue;
  onChange: (next: DeliveryLocationValue) => void;
  mapsAvailable: boolean;
  addressError?: string;
  locationError?: string;
}

function serializeLatLngVal(
  pt: google.maps.LatLng | google.maps.LatLngLiteral | null | undefined
): string {
  if (!pt) return '';
  const lat = typeof pt.lat === 'function' ? pt.lat() : pt.lat;
  const lng = typeof pt.lng === 'function' ? pt.lng() : pt.lng;
  return `${lat},${lng}`;
}

function serializeAutocompleteOptions(
  opts: Partial<google.maps.places.AutocompleteRequest>
): string {
  let biasKey = '';
  const b = opts.locationBias;
  if (b && typeof b === 'object' && 'radius' in b && b.center) {
    biasKey = `c:${serializeLatLngVal(b.center)}:${b.radius}`;
  }
  return [
    opts.language ?? '',
    opts.region ?? '',
    opts.includedRegionCodes?.join(',') ?? '',
    biasKey,
  ].join('|');
}

function useAutocompleteSuggestions(
  inputString: string,
  requestOptions: Partial<google.maps.places.AutocompleteRequest> = {}
) {
  const placesLib = useMapsLibrary('places');

  const sessionTokenRef =
    useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const requestOptionsRef = useRef(requestOptions);

  useEffect(() => {
    requestOptionsRef.current = requestOptions;
  });

  const [suggestions, setSuggestions] = useState<
    google.maps.places.AutocompleteSuggestion[]
  >([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const trimmed = inputString.trim();
  const optionsKey = serializeAutocompleteOptions(requestOptions);

  useEffect(() => {
    if (!placesLib) return;

    if (trimmed.length < 3) {
      lastFetchedKeyRef.current = null;
      setSuggestions((prev) => (prev.length > 0 ? [] : prev));
      setError(null);
      setIsLoading(false);
      return;
    }

    const requestKey = `${trimmed}::${optionsKey}::${retryCount}`;
    if (lastFetchedKeyRef.current === requestKey) return;

    let cancelled = false;
    let completed = false;

    const timerId = window.setTimeout(() => {
      if (cancelled) return;
      lastFetchedKeyRef.current = requestKey;

      const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new AutocompleteSessionToken();
      }

      const request: google.maps.places.AutocompleteRequest = {
        ...requestOptionsRef.current,
        input: trimmed,
        sessionToken: sessionTokenRef.current,
      };

      setIsLoading(true);
      setError(null);

      AutocompleteSuggestion.fetchAutocompleteSuggestions(request)
        .then((res) => {
          if (cancelled) return;
          completed = true;
          setSuggestions(res.suggestions);
          setIsLoading(false);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          completed = true;
          setSuggestions([]);
          setIsLoading(false);
          const msg = err instanceof Error ? err.message : String(err);
          if (/RESOURCE_EXHAUSTED|OVER_QUERY_LIMIT|QuotaExceeded/i.test(msg)) {
            window.dispatchEvent(new Event('gmp-quota-exceeded'));
          }
          setError(err instanceof Error ? err : new Error(msg));
        });
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
      if (!completed) {
        if (lastFetchedKeyRef.current === requestKey) {
          lastFetchedKeyRef.current = null;
        }
        setIsLoading(false);
      }
    };
  }, [placesLib, trimmed, optionsKey, retryCount]);

  const retry = useCallback(() => {
    lastFetchedKeyRef.current = null;
    setError(null);
    setRetryCount((c) => c + 1);
  }, []);

  const resetSession = useCallback(() => {
    sessionTokenRef.current = null;
    lastFetchedKeyRef.current = null;
    setError(null);
    setSuggestions([]);
    setIsLoading(false);
  }, []);

  return { suggestions, isLoading, error, retry, resetSession };
}

const MapFocusController: React.FC<{
  focusTarget: { lat: number; lng: number; zoom: number } | null;
}> = ({ focusTarget }) => {
  const map = useMap();

  useEffect(() => {
    if (!map || !focusTarget) return;
    map.panTo({ lat: focusTarget.lat, lng: focusTarget.lng });
    map.setZoom(focusTarget.zoom);
  }, [map, focusTarget]);

  return null;
};

const PlacesSearchBox: React.FC<{
  onSelectPlace: (address: string, lat: number, lng: number) => void;
}> = ({ onSelectPlace }) => {
  const places = useMapsLibrary('places');
  const [queryText, setQueryText] = useState('');
  const { suggestions, isLoading, error, retry, resetSession } =
    useAutocompleteSuggestions(queryText, {
      includedRegionCodes: ['jo'],
      locationBias: { center: AMMAN_CENTER, radius: 25000 },
    });

  const handleSuggestionClick = async (
    suggestion: google.maps.places.AutocompleteSuggestion
  ) => {
    if (!places || !suggestion.placePrediction) return;
    const place = suggestion.placePrediction.toPlace();
    try {
      await place.fetchFields({
        fields: ['formattedAddress', 'displayName', 'location'],
      });
      const loc = place.location;
      if (loc) {
        const lat = loc.lat();
        const lng = loc.lng();
        const label =
          place.formattedAddress ||
          suggestion.placePrediction.text.text ||
          'Selected Amman Location';
        onSelectPlace(label, lat, lng);
      }
      setQueryText('');
      resetSession();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/RESOURCE_EXHAUSTED|OVER_QUERY_LIMIT|QuotaExceeded/i.test(msg)) {
        window.dispatchEvent(new Event('gmp-quota-exceeded'));
      }
      console.error('Place detail fetch halted:', err);
    }
  };

  return (
    <div className="relative space-y-1.5">
      <label
        htmlFor="delivery-place-search"
        className="block text-[11px] uppercase tracking-wider text-[#A1A1AA]"
      >
        Search Street, Area, or Landmark
      </label>
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          id="delivery-place-search"
          type="search"
          value={queryText}
          onChange={(e) => setQueryText(e.target.value)}
          placeholder="Search Amman street, Um Uthaina, Khalda..."
          className="w-full pl-9 pr-8 py-2 bg-[#0B0B0C] border border-white/15 text-xs text-white placeholder:text-white/35"
        />
        {isLoading && (
          <Loader2 className="w-3.5 h-3.5 text-[#D6282F] animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="text-[11px] text-[#D6282F] flex items-center justify-between gap-2 bg-[#B51E24]/10 border border-[#B51E24]/30 px-2.5 py-1.5"
        >
          <span>Address search unavailable right now.</span>
          <button
            type="button"
            onClick={retry}
            className="underline text-white font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {suggestions.length > 0 && (
        <ul className="border border-white/20 bg-[#0B0B0C] divide-y divide-white/10 max-h-44 overflow-y-auto z-20">
          {suggestions.map((suggestion, idx) => {
            const pred = suggestion.placePrediction;
            if (!pred) return null;
            return (
              <li key={pred.placeId || `${pred.text.text}-${idx}`}>
                <button
                  type="button"
                  onClick={() => void handleSuggestionClick(suggestion)}
                  className="w-full text-left px-3 py-2 text-xs text-white hover:bg-[#B51E24]/25 transition-colors flex items-start gap-2"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#D6282F] shrink-0 mt-0.5" />
                  <span>{pred.text.text}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export const DeliveryLocationPicker: React.FC<DeliveryLocationPickerProps> = ({
  value,
  onChange,
  mapsAvailable,
  addressError,
  locationError,
}) => {
  const [locatingGps, setLocatingGps] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [focusTarget, setFocusTarget] = useState<{
    lat: number;
    lng: number;
    zoom: number;
  } | null>(null);

  const hasCoords = isValidCoordinatePair(value.latitude, value.longitude);
  const pinPosition = hasCoords
    ? { lat: value.latitude!, lng: value.longitude! }
    : AMMAN_CENTER;

  const setCoordinates = (
    lat: number,
    lng: number,
    opts?: { confirmed?: boolean; zoom?: number; suggestedAddress?: string }
  ) => {
    const roundedLat = Math.round(lat * 1000000) / 1000000;
    const roundedLng = Math.round(lng * 1000000) / 1000000;
    onChange({
      ...value,
      deliveryAddress:
        opts?.suggestedAddress && !value.deliveryAddress.trim()
          ? opts.suggestedAddress
          : opts?.suggestedAddress || value.deliveryAddress,
      latitude: roundedLat,
      longitude: roundedLng,
      locationConfirmed: opts?.confirmed ?? true,
    });
    setFocusTarget({
      lat: roundedLat,
      lng: roundedLng,
      zoom: opts?.zoom ?? 16,
    });
  };

  const handleUseCurrentLocation = () => {
    setGpsError('');
    if (!('geolocation' in navigator)) {
      setGpsError(
        'Geolocation is unavailable in this browser. Search or tap the map to pin your location.'
      );
      return;
    }

    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocatingGps(false);
        const { latitude, longitude } = pos.coords;
        setCoordinates(latitude, longitude, {
          confirmed: true,
          zoom: 17,
          suggestedAddress: value.deliveryAddress.trim()
            ? value.deliveryAddress
            : `Pinned GPS Location (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`,
        });
      },
      (err) => {
        setLocatingGps(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError(
            'Location access was denied. Use Option B below to search your address or tap the map pin.'
          );
        } else {
          setGpsError(
            'Unable to detect current GPS position. Please place your pin manually on the map below.'
          );
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const updateDetail = (key: keyof DeliveryDetails, val: string) => {
    onChange({
      ...value,
      deliveryDetails: {
        ...value.deliveryDetails,
        [key]: val,
      },
    });
  };

  return (
    <div className="bg-[#141416] border border-white/15 p-4 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h4 className="text-xs font-bold uppercase tracking-[0.18em] text-white flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#D6282F]" />
            Delivery Location *
          </h4>
          <p className="text-[11px] text-[#A1A1AA] mt-0.5">
            Share your current GPS location or select and confirm your pin on
            the map.
          </p>
        </div>
        {hasCoords && value.locationConfirmed && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold uppercase tracking-wider shrink-0">
            <CheckCircle2 className="w-3 h-3" />
            Pinned
          </span>
        )}
      </div>

      {/* OPTION A: GPS Current Location */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={locatingGps}
          className="w-full py-2.5 px-4 bg-[#B51E24] hover:bg-[#99181D] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-2 transition-colors"
        >
          {locatingGps ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Crosshair className="w-4 h-4" />
          )}
          {locatingGps ? 'Detecting GPS Location...' : 'Use My Current Location'}
        </button>

        {gpsError && (
          <p className="text-[11px] text-[#D6282F] bg-[#B51E24]/10 border border-[#B51E24]/35 p-2.5">
            {gpsError}
          </p>
        )}
      </div>

      {/* OPTION B: Address Search + Interactive Map Pin */}
      <div className="space-y-3 pt-2 border-t border-white/10">
        {mapsAvailable ? (
          <>
            <PlacesSearchBox
              onSelectPlace={(addr, lat, lng) => {
                setCoordinates(lat, lng, {
                  confirmed: true,
                  zoom: 16,
                  suggestedAddress: addr,
                });
              }}
            />

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-[#A1A1AA]">
                <span>Tap map or drag red pin to exact entrance</span>
                {!hasCoords && (
                  <button
                    type="button"
                    onClick={() =>
                      setCoordinates(AMMAN_CENTER.lat, AMMAN_CENTER.lng, {
                        confirmed: true,
                        zoom: 13,
                      })
                    }
                    className="text-[#D6282F] hover:text-white font-semibold underline"
                  >
                    Drop Pin in Amman
                  </button>
                )}
              </div>

              <div className="h-56 w-full border border-white/15 overflow-hidden bg-[#0B0B0C]">
                <GoogleMap
                  mapId="DEMO_MAP_ID"
                  internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                  defaultCenter={pinPosition}
                  defaultZoom={hasCoords ? 16 : 12}
                  gestureHandling="greedy"
                  disableDefaultUI={false}
                  streetViewControl={false}
                  mapTypeControl={false}
                  onClick={(ev) => {
                    const pos = ev.detail?.latLng;
                    if (pos) {
                      setCoordinates(pos.lat, pos.lng, {
                        confirmed: true,
                        zoom: 16,
                      });
                    }
                  }}
                >
                  <MapFocusController focusTarget={focusTarget} />
                  <AdvancedMarker
                    position={pinPosition}
                    draggable
                    title="Delivery Pin (Drag to adjust)"
                    onDragEnd={(ev) => {
                      const latLng = ev.latLng;
                      if (latLng) {
                        setCoordinates(latLng.lat(), latLng.lng(), {
                          confirmed: true,
                          zoom: 16,
                        });
                      }
                    }}
                  >
                    <Pin
                      background="#B51E24"
                      borderColor="#FFFFFF"
                      glyphColor="#FFFFFF"
                    />
                  </AdvancedMarker>
                </GoogleMap>
              </div>
            </div>
          </>
        ) : (
          <div className="bg-[#0B0B0C] border border-white/15 p-3 space-y-2.5 text-xs text-[#A1A1AA]">
            <p>
              Interactive map preview is offline. Use{' '}
              <span className="text-white font-semibold">
                Use My Current Location
              </span>{' '}
              above or pin Amman center coordinates and enter your street and
              building details below.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#A1A1AA] mb-1">
                  Latitude
                </label>
                <input
                  type="number"
                  step="0.000001"
                  value={value.latitude ?? ''}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    onChange({
                      ...value,
                      latitude: Number.isFinite(num) ? num : null,
                      locationConfirmed: false,
                    });
                  }}
                  placeholder="31.9539"
                  className="w-full px-2.5 py-1.5 bg-[#141416] border border-white/15 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#A1A1AA] mb-1">
                  Longitude
                </label>
                <input
                  type="number"
                  step="0.000001"
                  value={value.longitude ?? ''}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    onChange({
                      ...value,
                      longitude: Number.isFinite(num) ? num : null,
                      locationConfirmed: false,
                    });
                  }}
                  placeholder="35.9106"
                  className="w-full px-2.5 py-1.5 bg-[#141416] border border-white/15 text-xs text-white"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                setCoordinates(
                  value.latitude ?? AMMAN_CENTER.lat,
                  value.longitude ?? AMMAN_CENTER.lng,
                  { confirmed: true, zoom: 14 }
                )
              }
              className="w-full py-2 bg-[#141416] hover:bg-[#1B1B1F] border border-white/20 text-white text-[11px] font-bold uppercase tracking-wider"
            >
              {hasCoords ? 'Confirm Pinned Coordinates' : 'Set Amman Pin & Confirm'}
            </button>
          </div>
        )}

        {/* Selected Coordinates & Explicit Confirm Status */}
        <div className="bg-[#0B0B0C] border border-white/10 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px]">
          <div className="space-y-0.5">
            <span className="uppercase tracking-wider text-[#A1A1AA] block">
              Selected Pin Coordinates
            </span>
            {hasCoords ? (
              <span className="font-mono text-white">
                {value.latitude!.toFixed(5)}, {value.longitude!.toFixed(5)}
              </span>
            ) : (
              <span className="text-[#A1A1AA]">
                No pin dropped yet — tap the map or use GPS
              </span>
            )}
          </div>
          {hasCoords && (
            <div className="flex items-center gap-2 shrink-0">
              <a
                href={buildGoogleMapsPinUrl(value.latitude!, value.longitude!)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#141416] border border-white/15 text-white hover:border-[#B51E24]"
              >
                Map Link <ExternalLink className="w-3 h-3" />
              </a>
              <button
                type="button"
                onClick={() =>
                  onChange({ ...value, locationConfirmed: !value.locationConfirmed })
                }
                className={`px-2.5 py-1.5 font-bold uppercase tracking-wider border ${
                  value.locationConfirmed
                    ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                    : 'bg-[#B51E24] border-[#B51E24] text-white'
                }`}
              >
                {value.locationConfirmed ? 'Confirmed' : 'Confirm Pin'}
              </button>
            </div>
          )}
        </div>

        {locationError && (
          <p className="text-xs text-[#D6282F]">{locationError}</p>
        )}

        {/* Required Manual Address Summary */}
        <div>
          <label
            htmlFor="checkout-address"
            className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1"
          >
            Delivery Address / Area Summary *
          </label>
          <input
            id="checkout-address"
            type="text"
            value={value.deliveryAddress}
            onChange={(e) =>
              onChange({ ...value, deliveryAddress: e.target.value })
            }
            placeholder="e.g. Um Uthaina, Shatt Al-Arab Street, Near Circle"
            className="w-full px-3 py-2 bg-[#0B0B0C] border border-white/15 text-xs text-white placeholder:text-white/30"
          />
          {addressError && (
            <p className="text-xs text-[#D6282F] mt-1">{addressError}</p>
          )}
        </div>

        {/* Structured Building / Street / Floor / Apartment Details */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label
              htmlFor="checkout-street"
              className="block text-[10px] uppercase tracking-wider text-[#A1A1AA] mb-1"
            >
              Street Name
            </label>
            <input
              id="checkout-street"
              type="text"
              value={value.deliveryDetails.street || ''}
              onChange={(e) => updateDetail('street', e.target.value)}
              placeholder="Street name"
              className="w-full px-2.5 py-2 bg-[#0B0B0C] border border-white/15 text-xs text-white placeholder:text-white/30"
            />
          </div>
          <div>
            <label
              htmlFor="checkout-building"
              className="block text-[10px] uppercase tracking-wider text-[#A1A1AA] mb-1"
            >
              Building # / Name
            </label>
            <input
              id="checkout-building"
              type="text"
              value={value.deliveryDetails.building || ''}
              onChange={(e) => updateDetail('building', e.target.value)}
              placeholder="e.g. Complex 24"
              className="w-full px-2.5 py-2 bg-[#0B0B0C] border border-white/15 text-xs text-white placeholder:text-white/30"
            />
          </div>
          <div>
            <label
              htmlFor="checkout-floor"
              className="block text-[10px] uppercase tracking-wider text-[#A1A1AA] mb-1"
            >
              Floor
            </label>
            <input
              id="checkout-floor"
              type="text"
              value={value.deliveryDetails.floor || ''}
              onChange={(e) => updateDetail('floor', e.target.value)}
              placeholder="e.g. 2nd"
              className="w-full px-2.5 py-2 bg-[#0B0B0C] border border-white/15 text-xs text-white placeholder:text-white/30"
            />
          </div>
          <div>
            <label
              htmlFor="checkout-apartment"
              className="block text-[10px] uppercase tracking-wider text-[#A1A1AA] mb-1"
            >
              Apartment / Office
            </label>
            <input
              id="checkout-apartment"
              type="text"
              value={value.deliveryDetails.apartment || ''}
              onChange={(e) => updateDetail('apartment', e.target.value)}
              placeholder="e.g. Apt 4"
              className="w-full px-2.5 py-2 bg-[#0B0B0C] border border-white/15 text-xs text-white placeholder:text-white/30"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
