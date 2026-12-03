-- Upgrade an existing demo database for alert history, closing and expiration.
-- Safe to re-run; it does not delete or rewrite existing notifications.
SET NAMES utf8mb4;
USE airport_manager;

CREATE TABLE IF NOT EXISTS broadcast_alerts (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(120) NOT NULL,
  body VARCHAR(255) NOT NULL,
  created_by_id INT UNSIGNED NULL,
  created_at DATETIME NOT NULL,
  expires_at DATETIME NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  recipient_count INT UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  KEY idx_broadcast_alerts_active_created (is_active, created_at),
  CONSTRAINT fk_broadcast_alerts_creator FOREIGN KEY (created_by_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @has_broadcast_alert_id = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'notifications' AND COLUMN_NAME = 'broadcast_alert_id'
);
SET @broadcast_alert_upgrade = IF(
  @has_broadcast_alert_id = 0,
  'ALTER TABLE notifications ADD COLUMN broadcast_alert_id INT UNSIGNED NULL, ADD KEY idx_notifications_broadcast (broadcast_alert_id), ADD CONSTRAINT fk_notifications_broadcast_alert FOREIGN KEY (broadcast_alert_id) REFERENCES broadcast_alerts (id) ON DELETE SET NULL',
  'SELECT 1'
);
PREPARE broadcast_alert_stmt FROM @broadcast_alert_upgrade;
EXECUTE broadcast_alert_stmt;
DEALLOCATE PREPARE broadcast_alert_stmt;
