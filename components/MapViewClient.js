"use client";

import { useEffect, useMemo } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const DEFAULT_CENTER = [9.145, 40.4897];

const destinationIcon = L.icon({
  iconUrl: "/images/leaflet/marker-icon.png",
  iconRetinaUrl: "/images/leaflet/marker-icon-2x.png",
  shadowUrl: "/images/leaflet/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

function isValidPlace(place) {
  return (
    place &&
    place.id != null &&
    Array.isArray(place.coordinates) &&
    place.coordinates.length === 2 &&
    place.coordinates.every(
      (value) => typeof value === "number" && Number.isFinite(value),
    ) &&
    place.coordinates[0] >= -90 &&
    place.coordinates[0] <= 90 &&
    place.coordinates[1] >= -180 &&
    place.coordinates[1] <= 180
  );
}

/**
 * Checks that the Leaflet map is still mounted and usable.
 * This prevents operations on a map that React has already removed.
 */
function isMapReady(map) {
  if (!map) return false;

  try {
    const container = map.getContainer();

    return Boolean(
      container &&
      container.isConnected &&
      map._loaded &&
      map.getPane("mapPane")?.isConnected,
    );
  } catch {
    return false;
  }
}

/**
 * Automatically positions the map around available destinations.
 */
function FitMarkers({ places }) {
  const map = useMap();

  const coordinatesKey = useMemo(
    () => places.map((place) => place.coordinates.join(",")).join("|"),
    [places],
  );

  useEffect(() => {
    let cancelled = false;
    let frameId;

    const fitMap = () => {
      if (cancelled || !isMapReady(map)) return;

      try {
        // Cancel any unfinished pan or zoom operation.
        map.stop();

        if (places.length === 0) {
          map.setView(DEFAULT_CENTER, 5, {
            animate: false,
          });
          return;
        }

        if (places.length === 1) {
          map.setView(places[0].coordinates, 9, {
            animate: false,
          });
          return;
        }

        const bounds = L.latLngBounds(places.map((place) => place.coordinates));

        if (bounds.isValid()) {
          map.fitBounds(bounds, {
            padding: [25, 25],
            maxZoom: 10,
            animate: false,
          });
        }
      } catch (error) {
        console.warn("Unable to position destination map:", error);
      }
    };

    frameId = requestAnimationFrame(fitMap);

    return () => {
      cancelled = true;

      if (frameId !== undefined) {
        cancelAnimationFrame(frameId);
      }
    };
  }, [map, places, coordinatesKey]);

  return null;
}

/**
 * Updates the map when its container changes size.
 */
function MapResizeHandler() {
  const map = useMap();

  useEffect(() => {
    let disposed = false;
    let frameId;

    const container = map.getContainer();

    if (!container) return undefined;

    const refreshSize = () => {
      if (disposed || !isMapReady(map)) return;

      if (frameId !== undefined) {
        cancelAnimationFrame(frameId);
      }

      frameId = requestAnimationFrame(() => {
        frameId = undefined;

        if (disposed || !isMapReady(map)) return;

        try {
          map.invalidateSize({
            animate: false,
            pan: false,
            debounceMoveend: true,
          });
        } catch (error) {
          console.warn("Unable to resize destination map:", error);
        }
      });
    };

    refreshSize();

    let observer;

    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(refreshSize);
      observer.observe(container);
    } else {
      window.addEventListener("resize", refreshSize);
    }

    return () => {
      disposed = true;

      if (frameId !== undefined) {
        cancelAnimationFrame(frameId);
      }

      observer?.disconnect();
      window.removeEventListener("resize", refreshSize);
    };
  }, [map]);

  return null;
}

export default function MapViewClient({ items = [] }) {
  const validPlaces = useMemo(() => {
    if (!Array.isArray(items)) return [];

    return items.filter(isValidPlace);
  }, [items]);

  return (
    <div
      className="map-frame"
      style={{
        width: "100%",
        height: "480px",
        minHeight: "320px",
        overflow: "hidden",
        borderRadius: "12px",
        position: "relative",
      }}
    >
      <MapContainer
        center={DEFAULT_CENTER}
        zoom={5}
        scrollWheelZoom={false}
        zoomAnimation={false}
        fadeAnimation={false}
        markerZoomAnimation={false}
        inertia={false}
        style={{
          width: "100%",
          height: "100%",
          minHeight: "320px",
        }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />

        <MapResizeHandler />

        <FitMarkers places={validPlaces} />

        {validPlaces.map((place) => (
          <Marker
            key={place.id}
            position={place.coordinates}
            icon={destinationIcon}
          >
            <Popup>
              <strong>{place.name || "Ethiopian destination"}</strong>

              {place.region && <div>{place.region}</div>}

              {place.tagline && <div>{place.tagline}</div>}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
