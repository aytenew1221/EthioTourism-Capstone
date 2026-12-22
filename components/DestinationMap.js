"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const DEFAULT_CENTER = [9.145, 40.4897];

const TILE_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";

const markerIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

function isValidPlace(place) {
  return (
    place &&
    place.id != null &&
    Array.isArray(place.coordinates) &&
    place.coordinates.length === 2 &&
    Number.isFinite(place.coordinates[0]) &&
    Number.isFinite(place.coordinates[1]) &&
    place.coordinates[0] >= -90 &&
    place.coordinates[0] <= 90 &&
    place.coordinates[1] >= -180 &&
    place.coordinates[1] <= 180
  );
}

function createPopupContent(place) {
  const container = document.createElement("div");
  const title = document.createElement("strong");

  title.textContent = place.name || "Ethiopian destination";
  container.appendChild(title);

  if (place.region) {
    const region = document.createElement("p");
    region.textContent = place.region;
    container.appendChild(region);
  }

  return container;
}

export default function DestinationMap({ places = [] }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerLayerRef = useRef(null);

  // Create the Leaflet map once per mounted component.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const map = L.map(container, {
      center: DEFAULT_CENTER,
      zoom: 5,
      scrollWheelZoom: false,
      zoomAnimation: false,
      fadeAnimation: false,
      markerZoomAnimation: false,
    });

    mapRef.current = map;

    L.tileLayer(TILE_URL, {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    markerLayerRef.current = L.layerGroup().addTo(map);

    let frameId;

    const refreshSize = () => {
      if (!container.isConnected || mapRef.current !== map) return;

      if (frameId !== undefined) {
        cancelAnimationFrame(frameId);
      }

      frameId = requestAnimationFrame(() => {
        frameId = undefined;

        if (container.isConnected && mapRef.current === map) {
          map.invalidateSize({
            animate: false,
            pan: false,
          });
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
      if (frameId !== undefined) {
        cancelAnimationFrame(frameId);
      }

      observer?.disconnect();
      window.removeEventListener("resize", refreshSize);

      // Stop pending map movement before removing the map.
      map.stop();
      map.off();
      map.remove();

      if (mapRef.current === map) {
        mapRef.current = null;
        markerLayerRef.current = null;
      }
    };
  }, []);

  // Update markers without destroying and recreating the map.
  useEffect(() => {
    const map = mapRef.current;
    const markerLayer = markerLayerRef.current;

    if (!map || !markerLayer) return;

    markerLayer.clearLayers();

    const validPlaces = Array.isArray(places)
      ? places.filter(isValidPlace)
      : [];

    const markers = validPlaces.map((place) =>
      L.marker(place.coordinates, { icon: markerIcon })
        .bindPopup(createPopupContent(place))
        .addTo(markerLayer),
    );

    if (markers.length === 1) {
      map.setView(markers[0].getLatLng(), 9, { animate: false });
    } else if (markers.length > 1) {
      const bounds = L.latLngBounds(
        markers.map((marker) => marker.getLatLng()),
      );

      if (bounds.isValid()) {
        map.fitBounds(bounds, {
          padding: [30, 30],
          maxZoom: 10,
          animate: false,
        });
      }
    } else {
      map.setView(DEFAULT_CENTER, 5, { animate: false });
    }
  }, [places]);

  return (
    <div
      className="map-frame"
      style={{
        width: "100%",
        height: "480px",
        minHeight: "320px",
        overflow: "hidden",
        borderRadius: "12px",
      }}
    >
      <div
        ref={containerRef}
        aria-label="Interactive map of Ethiopian destinations"
        role="application"
        style={{ width: "100%", height: "100%" }}
      />
    </div>
  );
}
