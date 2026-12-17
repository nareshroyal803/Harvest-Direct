import {
  AdvancedMarker,
  APILoadingStatus,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  type MapMouseEvent,
} from '@vis.gl/react-google-maps';
import { useEffect, useState } from 'react';
import type { ConfirmedOrder } from '../types';

const DEFAULT_FARM_REGION = { lat: 12.9716, lng: 77.5946 };

interface CameraAutoPannerProps {
  hasTarget: boolean;
  targetLat: number;
  targetLng: number;
}

function CameraAutoPanner({ hasTarget, targetLat, targetLng }: CameraAutoPannerProps) {
  const map = useMap();

  useEffect(() => {
    if (!map || !hasTarget) return;
    map.panTo({ lat: targetLat, lng: targetLng });
    const currentZoom = map.getZoom();
    if (typeof currentZoom === 'number' && currentZoom < 14) {
      map.setZoom(15);
    }
  }, [map, hasTarget, targetLat, targetLng]);

  return null;
}

interface OrderMarkerProps {
  order: ConfirmedOrder;
  isSelected?: boolean;
  onSelect?: () => void;
}

function OrderMarkerWithPopup({ order, isSelected, onSelect }: OrderMarkerProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [open, setOpen] = useState(Boolean(isSelected));

  useEffect(() => {
    if (isSelected) {
      setOpen(true);
    }
  }, [isSelected]);

  if (!order.hasLiveLocation || typeof order.driverLat !== 'number' || typeof order.driverLng !== 'number') {
    return null;
  }

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: order.driverLat, lng: order.driverLng }}
        title={`${order.orderId} · ${order.assignedDriverName || 'Delivery Partner'}`}
        onClick={() => {
          setOpen(prev => !prev);
          onSelect?.();
        }}
      >
        <Pin background="#2D6A4F" borderColor="#1B4332" glyphColor="#FFFFFF" scale={1.15} />
      </AdvancedMarker>

      {open && marker && (
        <InfoWindow anchor={marker} maxWidth={240} onCloseClick={() => setOpen(false)}>
          <div className="p-1 text-on-surface font-body">
            <div className="font-mono text-xs font-semibold text-primary">{order.orderId}</div>
            <div className="text-sm font-semibold mt-0.5">
              {order.assignedDriverName || 'Delivery Partner'}
            </div>
            <div className="text-xs text-on-surface-variant mt-0.5">
              Delivering to {order.name}
            </div>
            <div className="text-[11px] font-mono text-on-surface-variant mt-1">
              {order.driverLat.toFixed(5)}, {order.driverLng.toFixed(5)}
              {order.locationUpdatedAt ? ` · ${order.locationUpdatedAt}` : ''}
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

interface DeliveryTrackerMapProps {
  order: ConfirmedOrder;
  allowPinPick?: boolean;
  onPickLocation?: (lat: number, lng: number) => void;
  heightClassName?: string;
}

export function DeliveryTrackerMap({
  order,
  allowPinPick = false,
  onPickLocation,
  heightClassName = 'h-72',
}: DeliveryTrackerMapProps) {
  const loadingStatus = useApiLoadingStatus();
  const hasKey = Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY);
  const hasLiveCoords =
    order.hasLiveLocation === true &&
    typeof order.driverLat === 'number' &&
    typeof order.driverLng === 'number' &&
    (order.driverLat !== 0 || order.driverLng !== 0);

  const targetLat = hasLiveCoords ? order.driverLat! : DEFAULT_FARM_REGION.lat;
  const targetLng = hasLiveCoords ? order.driverLng! : DEFAULT_FARM_REGION.lng;

  useEffect(() => {
    if (loadingStatus === APILoadingStatus.AUTH_FAILURE) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
  }, [loadingStatus]);

  function handleMapClick(ev: MapMouseEvent) {
    if (!allowPinPick || !onPickLocation) return;
    const latLng = ev.detail?.latLng;
    if (latLng && typeof latLng.lat === 'number' && typeof latLng.lng === 'number') {
      onPickLocation(latLng.lat, latLng.lng);
    }
  }

  if (!hasKey) {
    return (
      <div className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-low p-gutter-md font-body text-body-sm text-on-surface-variant">
        Google Maps API key is not configured yet.
      </div>
    );
  }

  if (loadingStatus === APILoadingStatus.FAILED || loadingStatus === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="w-full rounded-DEFAULT border border-outline-variant bg-accent-container p-gutter-md font-body text-body-sm text-on-accent-container">
        Unable to load the live Google Map right now. Check your network or Google Maps API quota.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-body-sm">
        <div className="flex items-center gap-2">
          <span
            className={`inline-block w-2.5 h-2.5 rounded-full ${
              hasLiveCoords ? 'bg-primary animate-pulse' : 'bg-outline'
            }`}
            aria-hidden="true"
          />
          <span className="font-label text-label-sm text-on-surface">
            {hasLiveCoords
              ? `Live GPS: ${order.assignedDriverName || 'Delivery Partner'}`
              : allowPinPick
                ? 'Tap "Share Live GPS" or click anywhere on the map to set your position'
                : 'Waiting for delivery partner to share live GPS location'}
          </span>
        </div>
        {hasLiveCoords && (
          <span className="font-mono text-label-sm text-on-surface-variant tabular-nums">
            {targetLat.toFixed(5)}, {targetLng.toFixed(5)}
            {order.locationUpdatedAt ? ` · Updated ${order.locationUpdatedAt}` : ''}
          </span>
        )}
      </div>

      <div
        className={`w-full ${heightClassName} rounded-DEFAULT overflow-hidden border border-outline-variant bg-surface-container-low`}
      >
        <GoogleMap
          mapId="DEMO_MAP_ID"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          defaultCenter={{ lat: targetLat, lng: targetLng }}
          defaultZoom={hasLiveCoords ? 15 : 12}
          gestureHandling="greedy"
          streetViewControl={false}
          mapTypeControl={false}
          onClick={handleMapClick}
          className="w-full h-full"
        >
          <CameraAutoPanner hasTarget={hasLiveCoords} targetLat={targetLat} targetLng={targetLng} />
          {hasLiveCoords && <OrderMarkerWithPopup order={order} isSelected />}
        </GoogleMap>
      </div>
    </div>
  );
}

interface DeliveryFleetMapProps {
  orders: ConfirmedOrder[];
  selectedOrderDocId: string | null;
  onSelectOrder: (orderDocId: string) => void;
}

export function DeliveryFleetMap({
  orders,
  selectedOrderDocId,
  onSelectOrder,
}: DeliveryFleetMapProps) {
  const loadingStatus = useApiLoadingStatus();
  const hasKey = Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY);

  useEffect(() => {
    if (loadingStatus === APILoadingStatus.AUTH_FAILURE) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
  }, [loadingStatus]);

  const activeOrdersWithCoords = orders.filter(
    o =>
      o.hasLiveLocation === true &&
      typeof o.driverLat === 'number' &&
      typeof o.driverLng === 'number' &&
      (o.driverLat !== 0 || o.driverLng !== 0),
  );

  const focusedOrder =
    activeOrdersWithCoords.find(o => (o.id || o.orderId) === selectedOrderDocId) ??
    activeOrdersWithCoords[0] ??
    null;

  const focusLat = focusedOrder?.driverLat ?? DEFAULT_FARM_REGION.lat;
  const focusLng = focusedOrder?.driverLng ?? DEFAULT_FARM_REGION.lng;

  if (!hasKey) {
    return (
      <div className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-low p-gutter-md font-body text-body-sm text-on-surface-variant">
        Google Maps API key is not configured yet.
      </div>
    );
  }

  if (loadingStatus === APILoadingStatus.FAILED || loadingStatus === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="w-full rounded-DEFAULT border border-outline-variant bg-accent-container p-gutter-md font-body text-body-sm text-on-accent-container">
        Unable to load the live Google Map right now. Check your network or Google Maps API quota.
      </div>
    );
  }

  return (
    <div className="w-full h-80 rounded-DEFAULT overflow-hidden border border-outline-variant bg-surface-container-low">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        defaultCenter={{ lat: focusLat, lng: focusLng }}
        defaultZoom={focusedOrder ? 14 : 12}
        gestureHandling="greedy"
        streetViewControl={false}
        mapTypeControl={false}
        className="w-full h-full"
      >
        <CameraAutoPanner
          hasTarget={Boolean(focusedOrder)}
          targetLat={focusLat}
          targetLng={focusLng}
        />
        {activeOrdersWithCoords.map(order => {
          const docKey = order.id || order.orderId;
          return (
            <OrderMarkerWithPopup
              key={docKey}
              order={order}
              isSelected={docKey === selectedOrderDocId}
              onSelect={() => onSelectOrder(docKey)}
            />
          );
        })}
      </GoogleMap>
    </div>
  );
}
