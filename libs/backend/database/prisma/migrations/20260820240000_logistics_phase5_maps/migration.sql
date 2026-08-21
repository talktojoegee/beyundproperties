-- Phase 5: maps / geo settings

ALTER TABLE "logistics_settings"
  ADD COLUMN "map_provider" VARCHAR(32) NOT NULL DEFAULT 'osm',
  ADD COLUMN "enable_live_rider_tracking" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "default_map_lat" DECIMAL(10,8) NOT NULL DEFAULT 9.0820,
  ADD COLUMN "default_map_lng" DECIMAL(11,8) NOT NULL DEFAULT 8.6753,
  ADD COLUMN "default_map_zoom" INTEGER NOT NULL DEFAULT 6;
