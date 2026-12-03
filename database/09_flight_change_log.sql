-- Add durable admin audit history for flight status and gate updates.
-- Safe to re-run and does not alter existing flight or passenger records.
USE airport_manager;

CREATE TABLE IF NOT EXISTS flight_change_log (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  flight_id INT UNSIGNED NOT NULL,
  changed_by_id INT UNSIGNED NULL,
  field_name VARCHAR(32) NOT NULL,
  old_value VARCHAR(120) NULL,
  new_value VARCHAR(120) NULL,
  changed_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  KEY idx_flight_change_log_changed_at (changed_at),
  KEY idx_flight_change_log_flight_changed (flight_id, changed_at),
  CONSTRAINT fk_flight_change_log_flight FOREIGN KEY (flight_id) REFERENCES flights (id) ON DELETE CASCADE,
  CONSTRAINT fk_flight_change_log_user FOREIGN KEY (changed_by_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
