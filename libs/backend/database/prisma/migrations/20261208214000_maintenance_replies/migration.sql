INSERT INTO "maintenance_messages" ("id", "tenant_id", "request_id", "author", "body", "created_at")
SELECT
    gen_random_uuid(),
    request."tenant_id",
    request."id",
    'staff',
    'A plumber is booked for tomorrow morning, between 9 and 11. Please leave the kitchen accessible. We will write again once the mixer is replaced.',
    LEAST(
        COALESCE(
            (SELECT MAX(message."created_at") FROM "maintenance_messages" message WHERE message."request_id" = request."id"),
            request."created_at"
        ) + INTERVAL '8 minutes',
        CURRENT_TIMESTAMP
    )
FROM "maintenance_requests" request
WHERE request."title" = 'Kitchen tap is dripping'
  AND NOT EXISTS (
      SELECT 1 FROM "maintenance_messages" message
      WHERE message."request_id" = request."id" AND message."author" = 'staff'
  );

INSERT INTO "maintenance_messages" ("id", "tenant_id", "request_id", "author", "body", "created_at")
SELECT
    gen_random_uuid(),
    request."tenant_id",
    request."id",
    'staff',
    'The switch is isolated. An electrician will replace it tomorrow. Please keep using the other lamp until then.',
    LEAST(
        COALESCE(
            (SELECT MAX(message."created_at") FROM "maintenance_messages" message WHERE message."request_id" = request."id"),
            request."created_at"
        ) + INTERVAL '8 minutes',
        CURRENT_TIMESTAMP
    )
FROM "maintenance_requests" request
WHERE request."title" = 'Bedroom light switch'
  AND NOT EXISTS (
      SELECT 1 FROM "maintenance_messages" message
      WHERE message."request_id" = request."id" AND message."author" = 'staff'
  );
