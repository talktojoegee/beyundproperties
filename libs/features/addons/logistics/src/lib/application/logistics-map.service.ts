import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@saas/database';
import type {
  GeocodeLogisticsInput,
  ListLogisticsMapMarkersInput,
} from '@saas/validation';
import {
  HaversineRoutingProvider,
  type GeocodingProviderInterface,
  type GeocodingResult,
  type MapMarkerDto,
  type MapProviderInterface,
  haversineDistanceKm,
} from '../domain/map-providers';
import { LogisticsService } from './logistics.service';

class OsmMapProvider implements MapProviderInterface {
  readonly id = 'osm';
  readonly label = 'OpenStreetMap';
}

/** Nominatim (OSM) geocoding — polite User-Agent required. */
class NominatimGeocodingProvider implements GeocodingProviderInterface {
  readonly id = 'nominatim';
  private readonly logger = new Logger(NominatimGeocodingProvider.name);

  async geocode(query: string, countryHint = 'ng'): Promise<GeocodingResult[]> {
    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.searchParams.set('q', query);
    url.searchParams.set('format', 'json');
    url.searchParams.set('limit', '5');
    url.searchParams.set('addressdetails', '1');
    if (countryHint) {
      url.searchParams.set('countrycodes', countryHint.toLowerCase());
    }

    try {
      const response = await fetch(url.toString(), {
        headers: {
          'User-Agent': 'workspace-engine-logistics/1.0 (local-dev)',
          Accept: 'application/json',
        },
      });
      if (!response.ok) {
        this.logger.warn(`Nominatim HTTP ${response.status}`);
        return [];
      }
      const rows = (await response.json()) as Array<{
        lat: string;
        lon: string;
        display_name: string;
        address?: {
          city?: string;
          town?: string;
          village?: string;
          state?: string;
          country?: string;
        };
      }>;
      return rows.map((row) => ({
        lat: Number(row.lat),
        lng: Number(row.lon),
        displayName: row.display_name,
        city:
          row.address?.city ??
          row.address?.town ??
          row.address?.village ??
          null,
        state: row.address?.state ?? null,
        country: row.address?.country ?? null,
      }));
    } catch (err) {
      this.logger.warn(
        `Nominatim geocode failed: ${err instanceof Error ? err.message : String(err)}`,
      );
      return [];
    }
  }
}

@Injectable()
export class LogisticsMapService {
  private readonly mapProvider = new OsmMapProvider();
  private readonly geocoder = new NominatimGeocodingProvider();
  private readonly routing = new HaversineRoutingProvider();

  constructor(
    private readonly prisma: PrismaService,
    private readonly logistics: LogisticsService,
  ) {}

  getProviders() {
    return {
      map: { id: this.mapProvider.id, label: this.mapProvider.label },
      geocoding: { id: this.geocoder.id },
      routing: { id: this.routing.id },
    };
  }

  async getMapConfig(tenantId: string) {
    const settings = await this.logistics.ensureSettingsPublic(tenantId);
    return {
      mapProvider: settings.mapProvider,
      enableLiveRiderTracking: settings.enableLiveRiderTracking,
      defaultCenter: {
        lat: Number(settings.defaultMapLat),
        lng: Number(settings.defaultMapLng),
      },
      defaultZoom: settings.defaultMapZoom,
      providers: this.getProviders(),
    };
  }

  async geocode(input: GeocodeLogisticsInput) {
    return this.geocoder.geocode(input.query, input.countryCode ?? 'ng');
  }

  async distanceKm(
    from: { lat: number; lng: number },
    to: { lat: number; lng: number },
  ) {
    const km = await this.routing.distanceKm(from, to);
    return { distanceKm: km, provider: this.routing.id };
  }

  async listMarkers(tenantId: string, query: ListLogisticsMapMarkersInput) {
    const settings = await this.logistics.ensureSettingsPublic(tenantId);
    const center = {
      lat: Number(settings.defaultMapLat),
      lng: Number(settings.defaultMapLng),
    };

    if (query.shipmentId) {
      const shipment = await this.prisma.logisticsShipment.findFirst({
        where: { id: query.shipmentId, tenantId },
        include: { currentHub: true },
      });
      if (!shipment) {
        return {
          center,
          zoom: settings.defaultMapZoom,
          markers: [] as MapMarkerDto[],
        };
      }
      const markers: MapMarkerDto[] = [];
      if (shipment.senderLat != null && shipment.senderLng != null) {
        markers.push({
          id: `${shipment.id}-pickup`,
          kind: 'pickup',
          label: `Pickup · ${shipment.senderName}`,
          lat: Number(shipment.senderLat),
          lng: Number(shipment.senderLng),
          meta: { trackingNumber: shipment.trackingNumber },
        });
      }
      if (shipment.recipientLat != null && shipment.recipientLng != null) {
        markers.push({
          id: `${shipment.id}-delivery`,
          kind: 'delivery',
          label: `Delivery · ${shipment.recipientName}`,
          lat: Number(shipment.recipientLat),
          lng: Number(shipment.recipientLng),
          meta: { trackingNumber: shipment.trackingNumber },
        });
      }
      if (
        shipment.currentHub?.latitude != null &&
        shipment.currentHub?.longitude != null
      ) {
        markers.push({
          id: shipment.currentHub.id,
          kind: 'hub',
          label: `Hub · ${shipment.currentHub.name}`,
          lat: Number(shipment.currentHub.latitude),
          lng: Number(shipment.currentHub.longitude),
        });
      }
      return {
        center: markers[0]
          ? { lat: markers[0].lat, lng: markers[0].lng }
          : center,
        zoom: markers.length ? 12 : settings.defaultMapZoom,
        markers,
        distanceKm:
          shipment.senderLat != null &&
          shipment.senderLng != null &&
          shipment.recipientLat != null &&
          shipment.recipientLng != null
            ? Math.round(
                haversineDistanceKm(
                  {
                    lat: Number(shipment.senderLat),
                    lng: Number(shipment.senderLng),
                  },
                  {
                    lat: Number(shipment.recipientLat),
                    lng: Number(shipment.recipientLng),
                  },
                ) * 100,
              ) / 100
            : null,
      };
    }

    const [shipments, hubs] = await Promise.all([
      this.prisma.logisticsShipment.findMany({
        where: {
          tenantId,
          status: {
            notIn: ['draft', 'cancelled', 'delivered', 'returned', 'lost'],
          },
          OR: [
            { senderLat: { not: null }, senderLng: { not: null } },
            { recipientLat: { not: null }, recipientLng: { not: null } },
          ],
        },
        take: 200,
        orderBy: { updatedAt: 'desc' },
      }),
      this.prisma.logisticsHub.findMany({
        where: {
          tenantId,
          status: 'active',
          latitude: { not: null },
          longitude: { not: null },
        },
        take: 100,
      }),
    ]);

    const markers: MapMarkerDto[] = [];
    for (const hub of hubs) {
      markers.push({
        id: hub.id,
        kind: 'hub',
        label: hub.name,
        lat: Number(hub.latitude),
        lng: Number(hub.longitude),
        meta: { code: hub.code },
      });
    }
    for (const shipment of shipments) {
      const lat =
        shipment.recipientLat != null
          ? Number(shipment.recipientLat)
          : shipment.senderLat != null
            ? Number(shipment.senderLat)
            : null;
      const lng =
        shipment.recipientLng != null
          ? Number(shipment.recipientLng)
          : shipment.senderLng != null
            ? Number(shipment.senderLng)
            : null;
      if (lat == null || lng == null) continue;
      markers.push({
        id: shipment.id,
        kind: 'shipment',
        label: shipment.trackingNumber,
        lat,
        lng,
        meta: {
          status: shipment.status,
          recipient: shipment.recipientName,
        },
      });
    }

    return {
      center: markers[0]
        ? { lat: markers[0].lat, lng: markers[0].lng }
        : center,
      zoom: markers.length > 1 ? 7 : settings.defaultMapZoom,
      markers,
      distanceKm: null as number | null,
    };
  }
}
