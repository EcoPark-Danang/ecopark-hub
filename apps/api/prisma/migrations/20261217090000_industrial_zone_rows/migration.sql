-- Data migration: the industrial zones managed by the system. Every
-- environment receives them from `prisma migrate deploy`; the seed script no
-- longer writes zones, so a rerun cannot undo changes made by an admin.

-- HK and LC may already exist from the earlier seed script. Refresh them only
-- while they still hold the old seeded values.
UPDATE "industrial_zones"
SET "name" = 'KCN Hòa Khánh',
    "address" = 'Phường Liên Chiểu và Phường Hải Vân, TP. Đà Nẵng',
    "updated_at" = CURRENT_TIMESTAMP
WHERE "code" = 'HK'
  AND "name" = 'Khu công nghiệp Hòa Khánh'
  AND "address" = 'Quận Liên Chiểu, Đà Nẵng';

UPDATE "industrial_zones"
SET "name" = 'KCN Liên Chiểu',
    "address" = 'Phường Hải Vân, TP. Đà Nẵng',
    "updated_at" = CURRENT_TIMESTAMP
WHERE "code" = 'LC'
  AND "name" = 'Khu công nghiệp Liên Chiểu'
  AND "address" = 'Quận Liên Chiểu, Đà Nẵng';

INSERT INTO "industrial_zones" ("code", "name", "address", "is_active", "created_at", "updated_at")
VALUES
  ('HK', 'KCN Hòa Khánh', 'Phường Liên Chiểu và Phường Hải Vân, TP. Đà Nẵng', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('HKMR', 'KCN Hòa Khánh mở rộng', 'Phường Liên Chiểu và Phường Hải Vân, TP. Đà Nẵng', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('LC', 'KCN Liên Chiểu', 'Phường Hải Vân, TP. Đà Nẵng', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('HC', 'KCN Hòa Cầm', 'Phường Cẩm Lệ, TP. Đà Nẵng', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('DN', 'KCN Đà Nẵng (KCN An Đồn)', 'Phường An Hải, TP. Đà Nẵng', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('DVTS', 'KCN Dịch vụ Thủy sản Đà Nẵng', 'Phường Sơn Trà, TP. Đà Nẵng', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('DNDN', 'KCN Điện Nam - Điện Ngọc', 'Phường Điện Bàn Đông, TP. Đà Nẵng', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("code") DO NOTHING;
