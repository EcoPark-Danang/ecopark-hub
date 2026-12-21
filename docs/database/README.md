# Database and Data Documents

Cơ sở dữ liệu của dự án **Ecopark Hub** sử dụng **PostgreSQL 16+** kết hợp với **Prisma ORM 7.x**, được quản lý và cấu hình trực tiếp bên trong ứng dụng backend NestJS tại [`apps/api/prisma`](../../apps/api/prisma).

## Tài liệu Thiết kế Dữ liệu

- [Data Dictionary (Từ điển dữ liệu 33 bảng)](data-dictionary.md): Bảng đặc tả chi tiết 33 thực thể, các trường dữ liệu, kiểu dữ liệu, ràng buộc, mô tả tiếng Việt và phân quyền 5 role (`admin`, `officer`, `viewer`, `data_entry`, `business`).
- [Entity Relationship Diagram (ERD)](erd.md): Sơ đồ quan hệ thực thể bằng Mermaid, **được sinh tự động** từ `apps/api/prisma/schema.prisma` bằng `prisma-erd-generator`. Không chỉnh sửa thủ công.

> **Delta số bảng:** đặc tả gốc mô tả 30 bảng và ghi `report_periods` là "bỏ qua". Kế hoạch giữ `report_periods` và bổ sung `officer_zone_assignments`, `report_status_history`, nâng tổng số lên **33 bảng**.

## Cấu trúc Triển khai Schema

- **Vị trí Schema**: `apps/api/prisma/schema.prisma`
- **Cấu hình Prisma**: `apps/api/prisma.config.ts` (schema, datasource URL, migrations, seed)
- **Migrations**: `apps/api/prisma/migrations/`
- **Seed Script**: `apps/api/prisma/seed.ts` (khởi tạo danh mục `report_cycle_types`, `option_lists` và tài khoản admin ban đầu).
- **Danh mục KCN**: 7 KCN nằm trong data migration `20261217090000_industrial_zone_rows`, không nằm trong seed, nên chạy lại seed không ghi đè thay đổi của admin.
- **Generated Client**: `apps/api/src/generated/prisma` (không commit; nằm trong `src` để không vi phạm `rootDir: "src"`).
- **NestJS Integration**: `apps/api/src/prisma/prisma.service.ts` và `apps/api/src/prisma/prisma.module.ts`.
- **Health checks**: `GET /api/health` (liveness, không cần DB) và `GET /api/health/ready` (readiness, chạy `SELECT 1`). Test DB thực tế chạy riêng bằng `pnpm --filter @ecopark-hub/api test:database`.

## Phiên bản Prisma

- Pin **`prisma@7.x`** và **`@prisma/client@7.x`** trong `pnpm-workspace.yaml` catalog (ví dụ `7.10.0`).
- Không dùng tag `latest`: tại thời điểm viết, `npm install prisma` có thể trả về Prisma 8 RC với CLI không còn `generate`/`migrate` theo cách cũ.
- Prisma 7 dùng driver adapter `@prisma/adapter-pg` + `pg`; client được generate bằng generator `prisma-client`.
- Các partial unique index cho `users.email` và `businesses.tax_code` được khai báo trong migration SQL vì Prisma schema không biểu diễn được điều kiện `WHERE deleted_at IS NULL`; khi thay đổi các model này phải giữ lại constraint migration-only.

## Sinh ERD tự động

`apps/api/prisma/schema.prisma` khai báo generator:

```prisma
generator erd {
  provider = "prisma-erd-generator"
  output   = "../../../docs/database/erd.md"
}
```

- Đường dẫn `output` tính từ `apps/api/prisma/schema.prisma` → `docs/database/erd.md`.
- `prisma-erd-generator` 3.2.1 hỗ trợ peer `@prisma/client` 7.x và xuất trực tiếp Mermaid markdown, **không cần** `@mermaid-js/mermaid-cli` hay Chromium. Chỉ cài `@mermaid-js/mermaid-cli` nếu muốn xuất `.svg`/`.png`.
- Chạy generate:

```bash
pnpm --filter @ecopark-hub/api exec prisma generate
```

- `prisma generate` sinh cả client và ERD. Sau khi đổi schema, commit `docs/database/erd.md` cùng migration.
- CI kiểm tra drift:

```bash
pnpm --filter @ecopark-hub/api exec prisma generate
git diff --exit-code -- docs/database/erd.md
```

## Migration và Seed

```bash
pnpm --filter @ecopark-hub/api exec prisma migrate dev --name <name>
pnpm --filter @ecopark-hub/api exec prisma db seed
```

Sau khi pull code có migration mới:

```bash
pnpm install
pnpm --filter @ecopark-hub/api prisma:migrate:deploy
pnpm --filter @ecopark-hub/api exec prisma db seed     # chỉ cần với database mới
```

- Không dựa vào `id` của KCN trong code vì id khác nhau giữa các database; dùng `code`.
- Local dùng `migrate dev`; CI/production dùng `migrate deploy`.
- Không dùng `prisma db push` cho production.
- Seed phải idempotent; admin đầu tiên đọc từ `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`, không hardcode mật khẩu.

## Kiểm thử

- `apps/api/test/app.e2e-spec.ts` giữ DB-free.
- Test tích hợp DB cần PostgreSQL service trong CI, chạy `prisma migrate deploy` trước test.
- Không dùng SQLite vì khác biệt enum, `citext`, partial index và JSONB.
