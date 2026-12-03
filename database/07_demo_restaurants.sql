-- Extra demo restaurants for the indoor map (safe to run more than once).
-- These names and locations are illustrative, not verified airport tenant data.
SET NAMES utf8mb4;
USE airport_manager;

INSERT INTO locations (slug, name, location_type, terminal_id, floor_level, x, y, description, node_id) VALUES
  ('demo-cafe-jetee-a', 'DEMO - Cafe de la jetee A', 'shop', 1, 2, 300, 600,
   'Demo location. Replace with verified airport information.', 82),
  ('demo-cafe-jetee-b', 'DEMO - Cafe de la jetee B', 'shop', 1, 2, 700, 600,
   'Demo location. Replace with verified airport information.', 91),
  ('demo-snack-hall-ouest', 'DEMO - Comptoir gourmand ouest', 'shop', 1, 1, 300, 1030,
   'Demo location. Replace with verified airport information.', 43),
  ('demo-snack-hall-est', 'DEMO - Comptoir gourmand est', 'shop', 1, 1, 700, 1030,
   'Demo location. Replace with verified airport information.', 44)
ON DUPLICATE KEY UPDATE
  name = VALUES(name), location_type = VALUES(location_type), terminal_id = VALUES(terminal_id),
  floor_level = VALUES(floor_level), x = VALUES(x), y = VALUES(y), description = VALUES(description), node_id = VALUES(node_id);

INSERT INTO shops (location_id, category, opens_at, closes_at)
SELECT id, 'restaurant', '06:00:00', '22:00:00'
FROM locations
WHERE slug IN ('demo-cafe-jetee-a', 'demo-cafe-jetee-b', 'demo-snack-hall-ouest', 'demo-snack-hall-est')
ON DUPLICATE KEY UPDATE category = VALUES(category), opens_at = VALUES(opens_at), closes_at = VALUES(closes_at);

SELECT l.name, l.floor_level, l.x, l.y, s.category, s.opens_at, s.closes_at
FROM locations l JOIN shops s ON s.location_id = l.id
WHERE l.slug LIKE 'demo-%' AND s.category = 'restaurant'
ORDER BY l.floor_level DESC, l.name;
