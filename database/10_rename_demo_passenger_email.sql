-- Rename the seeded passenger account without changing its bookings or password.
-- Safe to re-run. Fresh installs already use voyageur@email.com in part 05.
USE airport_manager;

UPDATE users
SET email = 'voyageur@email.com'
WHERE email = 'wissal@email.com';
