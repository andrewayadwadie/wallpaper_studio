-- Seed: create default admin user for development/testing
-- Default credentials: admin@example.com / Admin1234!
-- Password hash below is bcrypt with cost factor 10 for "Admin1234!"
-- ⚠️  CHANGE CREDENTIALS IMMEDIATELY after first login in any non-local environment

INSERT INTO users (id, email, "passwordHash", role, "failedLoginAttempts", "createdAt", "updatedAt")
VALUES (
  gen_random_uuid(),
  'admin@example.com',
  '$2b$10$rOuNRflHGMzO.rXFh4EQueUdMSVcbHxnx0T7dIx.7FTXiMa2.uxiy',
  'ADMIN',
  0,
  NOW(),
  NOW()
)
ON CONFLICT (email) DO NOTHING;

-- To generate a new hash for a different password, run:
-- node -e "const b=require('bcrypt'); b.hash('YourPassword!', 10).then(console.log)"
