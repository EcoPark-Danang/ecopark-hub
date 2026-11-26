# DATA DICTIONARY — ERD (ENGLISH SCHEMA)

Hệ thống quản lý khảo sát / báo cáo định kỳ môi trường – Khu công nghiệp (KCN).
Tài liệu mô tả **33 bảng dữ liệu**, đặt tên bảng/cột bằng tiếng Anh (`snake_case`) để thuận tiện cho việc code (Prisma/PostgreSQL, NestJS, Next.js), kèm mô tả ý nghĩa chi tiết bằng tiếng Việt.

> **Delta so với đặc tả gốc:** đặc tả mô tả 30 bảng và ghi `report_periods` là "bỏ qua". Tài liệu này giữ `report_periods` và bổ sung `officer_zone_assignments`, `report_status_history`, nâng tổng số lên **33 bảng**. ERD chi tiết được sinh tự động tại [`erd.md`](./erd.md).

---

## 0. Quy Ước Chung

Áp dụng cho toàn bộ 33 bảng, trừ khi một bảng ghi rõ ngoại lệ:

- **Khóa chính:** `id serial` (Prisma `Int @id @default(autoincrement())`).
- **Audit timestamps:** các bảng master/nghiệp vụ có `created_at timestamptz(3) NOT NULL DEFAULT now()` và `updated_at timestamptz(3) NOT NULL DEFAULT now()`; Prisma dùng `@updatedAt` cho `updated_at`. `report_files` là bảng metadata upload bất biến nên chỉ có `created_at`.
- **Soft delete:** `deleted_at timestamptz(3) NULL` trên các bảng master/nghiệp vụ cần lưu vết (`industrial_zones`, `businesses`, `users`, `reports`...). Các bảng con lưu vết theo bảng cha.
- **Unique + soft delete:** unique index của `users.email`, `businesses.tax_code` là **partial unique** (`WHERE deleted_at IS NULL`), không dùng `UNIQUE` thường.
- **Khóa ngoại:** mặc định `ON DELETE RESTRICT`; chỉ dùng `CASCADE` cho bảng con phụ thuộc hoàn toàn vào `reports` (các bảng 1-1/1-N). `SET NULL` cho `reviewed_by`, `uploaded_by`, `changed_by`.
- **Index:** mọi FK có index; thêm index cho cột lọc thường dùng (`reports.status`, `reports.period_id`, `reports.business_id`, `report_status_history.report_id`).
- **Kiểu số:** tiền tệ `numeric(18,2)`; đo lường `numeric(18,4)`; không dùng `float` cho dữ liệu cần tính toán chính xác.
- **Enum vs `option_lists`:** enum Prisma cho tập đóng (`UserRole`, `OperatingStatus`, `ReportStatus`, `ReportCycleCode`, `WasteCategory`); `option_lists` cho danh mục admin có thể sửa.
- **Thời gian:** dùng `timestamptz` (UTC) ở DB; hiển thị theo múi giờ Việt Nam ở tầng UI.
- **Tên bảng:** giữ đúng `snake_case` theo đặc tả; Prisma map bằng `@@map()`/`@map()`.

---

## 1. Mô Hình Phân Quyền (5 Roles)

Bảng `users` dùng chung cho cả 5 vai trò, phân biệt qua cột `role`.
Cấu trúc: **1 admin — N data_entry — N officer — N viewer — N business** (mỗi business tương ứng đúng 1 tài khoản user, ràng buộc `UNIQUE` trên `business_id`).

### Bảng phân quyền chi tiết

| Vai trò (`role`) | Số lượng                                  | Phạm vi dữ liệu được xem / thao tác                                                                                                                                                            | `business_id`                   |
| :--------------- | :---------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------ |
| **`admin`**      | 1 (duy nhất, theo quy ước vận hành)       | Toàn quyền hệ thống: quản lý người dùng, cấu hình danh mục (`option_lists`, `report_cycle_types`), cấu hình kỳ báo cáo, xem toàn bộ dữ liệu của tất cả KCN/doanh nghiệp.                       | `NULL`                          |
| **`data_entry`** | Nhiều (nhân viên nhập liệu nội bộ)        | Nhập và chỉnh sửa dữ liệu doanh nghiệp **chưa được gửi lời mời**; xem danh sách/chi tiết doanh nghiệp và dashboard; không gửi/thu hồi lời mời, không quản lý người dùng hay cấu hình hệ thống. | `NULL`                          |
| **`officer`**    | Nhiều (chuyên viên quản lý thuộc BQL KCN) | Xem và duyệt báo cáo của các KCN được phân công qua `officer_zone_assignments`; xem thống kê/dashboard tổng hợp toàn KCN; không có quyền cấu hình hệ thống như admin.                          | `NULL`                          |
| **`viewer`**     | Nhóm quản lý                              | Chỉ xem dashboard, bộ lọc, thông tin phế phẩm.                                                                                                                                                 | `NULL`                          |
| **`business`**   | Nhiều (đúng 1 tài khoản / 1 doanh nghiệp) | Chỉ xem và nhập liệu báo cáo của chính doanh nghiệp mình (`business_id` tương ứng); không xem được dữ liệu doanh nghiệp khác.                                                                  | `FK → businesses.id` (`UNIQUE`) |

> **Lưu ý**: Ràng buộc "chỉ 1 admin" là quy ước vận hành (nghiệp vụ), không ép constraint cứng ở DB để thuận tiện mở rộng khi cần.

### Ma trận Quyền Truy cập Màn hình

| Màn hình \ Role                  | Admin | Data Entry | Officer | Viewer | Business |
| :------------------------------- | :---: | :--------: | :-----: | :----: | :------: |
| **Auth** (Đăng nhập / Đăng xuất) |   ✓   |     ✓      |    ✓    |   ✓    |    ✓     |
| **Dashboard**                    |   ✓   |     ✓      |    ✓    |   ✓    |          |
| **Bộ lọc**                       |   ✓   |     ✓      |    ✓    |   ✓    |          |
| **Hồ sơ DN**                     |   ✓   |     ✓      |    ✓    |   ✓    |    ✓     |
| **Nộp Báo cáo**                  |       |            |         |        |    ✓     |
| **Duyệt Báo cáo**                |   ✓   |            |    ✓    |        |          |
| **DM Phế phẩm**                  |   ✓   |     ✓      |    ✓    |   ✓    |    ✓     |

> Ma trận chi tiết theo từng hành động nghiệp vụ (tạo/sửa doanh nghiệp, gửi lời mời, quản lý người dùng) được quy định tại [quyết định invitation-account-activation](../decisions/2026-10-27-invitation-account-activation.md).

---

## 2. Nhóm 1 — Reference / Master Data (Danh Mục)

### 2.1. `industrial_zones`

Danh mục các Khu công nghiệp (KCN) thuộc phạm vi quản lý.

| Tên cột (EN) | Kiểu dữ liệu   | Ràng buộc     | Mô tả (VN)                             |
| :----------- | :------------- | :------------ | :------------------------------------- |
| `id`         | `serial`       | PK            | Khóa chính tự tăng                     |
| `code`       | `varchar(30)`  | UNIQUE        | Mã ký hiệu KCN (VD: `HK`, `LC`)        |
| `name`       | `varchar(300)` | NOT NULL      | Tên KCN (VD: Hòa Khánh, Liên Chiểu...) |
| `address`    | `varchar(300)` | NULL          | Địa chỉ KCN                            |
| `note`       | `text`         | NULL          | Ghi chú thêm                           |
| `is_active`  | `boolean`      | DEFAULT true  | Trạng thái hoạt động                   |
| `created_at` | `timestamp`    | DEFAULT now() | Thời điểm tạo                          |
| `updated_at` | `timestamp`    | DEFAULT now() | Thời điểm cập nhật                     |

### 2.2. `businesses`

Danh mục doanh nghiệp đang hoạt động trong các KCN.

| Tên cột (EN)           | Kiểu dữ liệu   | Ràng buộc                    | Mô tả (VN)                                          |
| :--------------------- | :------------- | :--------------------------- | :-------------------------------------------------- |
| `id`                   | `serial`       | PK                           | Khóa chính tự tăng                                  |
| `zone_id`              | `int`          | FK → `industrial_zones.id`   | Doanh nghiệp thuộc KCN nào                          |
| `name`                 | `varchar(300)` | NOT NULL                     | Tên doanh nghiệp                                    |
| `tax_code`             | `varchar(20)`  | NOT NULL                     | Mã số thuế; partial unique khi `deleted_at IS NULL` |
| `address`              | `varchar(500)` | NULL                         | Địa chỉ trụ sở / nhà xưởng                          |
| `phone`                | `varchar(30)`  | NULL                         | Số điện thoại liên hệ                               |
| `email`                | `varchar(255)` | NULL                         | Email doanh nghiệp                                  |
| `operating_status`     | `enum`         | NOT NULL                     | `active` / `temporarily_closed` / `closed`          |
| `is_fdi`               | `boolean`      | DEFAULT false                | Doanh nghiệp FDI hay trong nước                     |
| `report_cycle_type_id` | `int`          | FK → `report_cycle_types.id` | Doanh nghiệp báo cáo theo chu kỳ nào                |
| `created_at`           | `timestamp`    | DEFAULT now()                | Thời điểm tạo                                       |
| `updated_at`           | `timestamp`    | DEFAULT now()                | Thời điểm cập nhật                                  |
| `deleted_at`           | `timestamp`    | NULL                         | Thời điểm soft delete                               |

Quy tắc quản trị: `tax_code` và `zone_id` không được thay đổi trong luồng cập
nhật doanh nghiệp hiện tại. Chỉ `admin` được soft delete; doanh nghiệp đã liên
kết tài khoản hoặc đã có báo cáo không được xóa.

### 2.3. `users`

Tài khoản đăng nhập hệ thống — dùng chung cho cả 5 vai trò.

| Tên cột (EN)    | Kiểu dữ liệu   | Ràng buộc                          | Mô tả (VN)                                                                            |
| :-------------- | :------------- | :--------------------------------- | :------------------------------------------------------------------------------------ |
| `id`            | `serial`       | PK                                 | Khóa chính tự tăng                                                                    |
| `email`         | `varchar(255)` | NOT NULL                           | Email đăng nhập; partial unique, không phân biệt hoa thường, khi `deleted_at IS NULL` |
| `password_hash` | `varchar(255)` | NOT NULL                           | Mật khẩu đã băm (Argon2 / BCrypt)                                                     |
| `full_name`     | `varchar(200)` | NOT NULL                           | Họ tên người dùng                                                                     |
| `role`          | `enum`         | NOT NULL                           | `admin` \| `officer` \| `viewer` \| `data_entry` \| `business`                        |
| `business_id`   | `int`          | FK → `businesses.id`, UNIQUE, NULL | Chỉ có giá trị khi `role = business`; `NULL` với admin/officer/viewer/data_entry      |
| `phone`         | `varchar(30)`  | NULL                               | Số điện thoại                                                                         |
| `is_active`     | `boolean`      | DEFAULT true                       | Trạng thái kích hoạt                                                                  |
| `last_login_at` | `timestamp`    | NULL                               | Lần đăng nhập gần nhất                                                                |
| `created_at`    | `timestamp`    | DEFAULT now()                      | Thời điểm tạo                                                                         |
| `updated_at`    | `timestamp`    | DEFAULT now()                      | Thời điểm cập nhật                                                                    |
| `deleted_at`    | `timestamp`    | NULL                               | Thời điểm soft delete                                                                 |

### 2.4. `report_cycle_types`

Danh mục loại chu kỳ báo cáo định kỳ.

| Tên cột (EN)  | Kiểu dữ liệu   | Ràng buộc        | Mô tả (VN)                                                                                                  |
| :------------ | :------------- | :--------------- | :---------------------------------------------------------------------------------------------------------- |
| `id`          | `serial`       | PK               | Khóa chính tự tăng                                                                                          |
| `code`        | `enum`         | UNIQUE, NOT NULL | `monthly` \| `bimonthly` \| `quarterly` \| `every_4_months` \| `semi_annual` \| `annual` \| `supplementary` |
| `name`        | `varchar(100)` | NOT NULL         | Tên hiển thị (VD: Hàng tháng, Hàng quý...)                                                                  |
| `month_count` | `smallint`     | NULL, CHECK      | Số tháng tương ứng (1/2/3/4/6/12); `NULL` cho kỳ bổ sung (`supplementary`)                                  |

Ràng buộc `CHECK`: `month_count IS NULL OR month_count IN (1, 2, 3, 4, 6, 12)`. API công khai ánh xạ `semi_annual` ⇄ `biannual`.

### 2.5. `report_periods`

Một kỳ báo cáo cụ thể theo thời gian thực (VD: 'Tháng 3/2026', 'Quý 1/2026').

| Tên cột (EN)          | Kiểu dữ liệu     | Ràng buộc                                 | Mô tả (VN)                                                                                                                                                                         |
| :-------------------- | :--------------- | :---------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                  | `serial`         | PK                                        | Khóa chính tự tăng                                                                                                                                                                 |
| `cycle_type_id`       | `int`            | FK → `report_cycle_types.id`              | Kỳ này thuộc loại chu kỳ nào                                                                                                                                                       |
| `name`                | `varchar(100)`   | NOT NULL                                  | Tên hiển thị của kỳ                                                                                                                                                                |
| `start_date`          | `date`           | NOT NULL                                  | Ngày bắt đầu kỳ                                                                                                                                                                    |
| `end_date`            | `date`           | NOT NULL                                  | Ngày kết thúc kỳ                                                                                                                                                                   |
| `submission_deadline` | `timestamptz(3)` | NULL                                      | Hạn nộp; API luôn lưu giá trị cụ thể (mặc định 23:59:59.999 giờ VN của `end_date`). `NULL` chỉ có ở dữ liệu cũ và nghĩa là kỳ ở trạng thái `configuration_required` (chưa thể nộp) |
| `archived_at`         | `timestamptz(3)` | NULL                                      | Thời điểm lưu trữ kỳ; `NULL` nếu chưa lưu trữ                                                                                                                                      |
| `archived_by_id`      | `int`            | FK → `users.id`, NULL, ON DELETE SET NULL | Người lưu trữ kỳ                                                                                                                                                                   |

### 2.6. `option_lists`

Danh mục lựa chọn dùng chung (generic lookup table) cho các câu hỏi chọn 1 / chọn nhiều trong form báo cáo.

| Tên cột (EN)   | Kiểu dữ liệu     | Ràng buộc               | Mô tả (VN)                                                  |
| :------------- | :--------------- | :---------------------- | :---------------------------------------------------------- |
| `id`           | `serial`         | PK                      | Khóa chính tự tăng                                          |
| `option_group` | `varchar(60)`    | NOT NULL                | Mã nhóm câu hỏi (VD: `emission_source`, `exchange_type`...) |
| `value`        | `varchar(255)`   | NOT NULL                | Nhãn/Giá trị lựa chọn (VD: 'Cao', 'Trung bình', 'Thấp')     |
| `sort_order`   | `int`            | DEFAULT 0               | Thứ tự hiển thị trên form                                   |
| `is_active`    | `boolean`        | DEFAULT true            | Cho phép admin ẩn lựa chọn mà không xóa dữ liệu lịch sử     |
| `created_at`   | `timestamptz(3)` | NOT NULL, DEFAULT now() | Thời điểm tạo                                               |
| `updated_at`   | `timestamptz(3)` | NOT NULL, DEFAULT now() | Thời điểm cập nhật                                          |

- Ràng buộc: `UNIQUE(option_group, value)`.
- Không xóa cứng lựa chọn đã được dùng trong báo cáo; dùng `is_active = false`.
- FK từ các bảng con dùng `ON DELETE RESTRICT`.
- Chỉ dùng cho câu hỏi chọn 1 (`exchange_type`, `document_type`…). Câu hỏi chọn nhiều
  không dùng bảng này; xem quy ước cột `text[]` bên dưới.

#### Quy ước cột lựa chọn nhiều (`text[]`)

Các câu hỏi checkbox chọn nhiều lưu thành một cột `text[]` trên bảng 1–1 của bước,
thay cho bảng con 1-N + `option_lists`:

- Lưu **mã** (ví dụ `{legal,data}`), không lưu nhãn tiếng Việt. Danh sách mã đặt
  trong `@ecopark-hub/api-contract`, validate bằng Zod ở API.
- Ô "Khác" có nội dung lưu thành một phần tử `other:<nội dung>`; tick "Khác" không
  nhập gì lưu `other`. Mỗi mảng có tối đa một phần tử `other…`; chỉ tách ở dấu `:`
  đầu tiên. API trả `codes` (chứa `other`) và `other` (text) riêng.
- Mặc định `'{}'`. Đếm DN chọn "Khác" cần
  `EXISTS (SELECT 1 FROM unnest(col) x WHERE x = 'other' OR x LIKE 'other:%')`.

| Bảng.cột                             | Câu hỏi                                 |
| :----------------------------------- | :-------------------------------------- |
| `wastewater_reuse.reuse_purpose`     | Mục đích tái sử dụng nước thải (bước 3) |
| `wastewater_reuse.barrier_codes`     | Trở ngại tái sử dụng nước thải (bước 3) |
| `solid_waste.exchange_barrier_codes` | Rào cản trao đổi phụ phẩm (bước 5)      |
| `solid_waste.network_feature_codes`  | Tính năng nền tảng mong muốn (bước 5)   |
| `air_emissions.source_codes`         | Nguồn phát sinh khí thải (bước 6)       |
| `air_emissions.measure_codes`        | Giải pháp giảm thiểu khí thải (bước 6)  |

### 2.7. `officer_zone_assignments` (bổ sung)

Phân công officer theo KCN, phục vụ giới hạn phạm vi duyệt báo cáo.

| Tên cột (EN) | Kiểu dữ liệu     | Ràng buộc                            | Mô tả (VN)             |
| :----------- | :--------------- | :----------------------------------- | :--------------------- |
| `id`         | `serial`         | PK                                   | Khóa chính tự tăng     |
| `officer_id` | `int`            | FK → `users.id`, NOT NULL            | Officer được phân công |
| `zone_id`    | `int`            | FK → `industrial_zones.id`, NOT NULL | KCN được phân công     |
| `created_at` | `timestamptz(3)` | NOT NULL, DEFAULT now()              | Thời điểm phân công    |

- Ràng buộc: `UNIQUE(officer_id, zone_id)`.
- Chỉ user có `role = officer` mới được gán; kiểm tra ở service/guard.
- Baseline phân công theo KCN; nếu cần phân công từng doanh nghiệp, bổ sung bảng `officer_business_assignments` sau.

---

## 3. Nhóm 2 — Core (Lõi Báo Cáo & Audit)

### 3.1. `reports`

Bảng trung tâm — đại diện cho 1 lần doanh nghiệp nộp báo cáo trong 1 kỳ cụ thể.

| Tên cột (EN)        | Kiểu dữ liệu   | Ràng buộc                          | Mô tả (VN)                                                         |
| :------------------ | :------------- | :--------------------------------- | :----------------------------------------------------------------- |
| `id`                | `serial`       | PK                                 | Khóa chính tự tăng                                                 |
| `business_id`       | `int`          | FK → `businesses.id`, NOT NULL     | Báo cáo của doanh nghiệp nào                                       |
| `period_id`         | `int`          | FK → `report_periods.id`, NOT NULL | Thuộc kỳ báo cáo nào (`UNIQUE(business_id, period_id)`)            |
| `reporter_name`     | `varchar(200)` | NULL                               | Họ và tên người cung cấp thông tin                                 |
| `reporter_title`    | `varchar(100)` | NULL                               | Chức vụ người cung cấp thông tin                                   |
| `reporter_phone`    | `varchar(30)`  | NULL                               | Số điện thoại người cung cấp thông tin                             |
| `submitted_by`      | `int`          | FK → `users.id`, NULL              | Tài khoản nộp báo cáo                                              |
| `status`            | `enum`         | DEFAULT 'draft'                    | `draft` \| `under_review` \| `approved` \| `rejected` \| `overdue` |
| `version`           | `int`          | DEFAULT 1                          | Optimistic concurrency version                                     |
| `business_snapshot` | `jsonb`        | NULL                               | Immutable business identity captured at submission                 |
| `period_snapshot`   | `jsonb`        | NULL                               | Immutable reporting-period identity captured at submission         |
| `submitted_at`      | `timestamp`    | NULL                               | Thời điểm nộp báo cáo                                              |
| `reviewed_by`       | `int`          | FK → `users.id`, NULL              | Officer/admin duyệt báo cáo gần nhất                               |
| `reviewed_at`       | `timestamp`    | NULL                               | Thời điểm duyệt gần nhất                                           |
| `review_note`       | `text`         | NULL                               | Ghi chú/lý do duyệt hoặc từ chối                                   |
| `created_at`        | `timestamp`    | DEFAULT now()                      | Thời điểm khởi tạo                                                 |
| `updated_at`        | `timestamp`    | DEFAULT now()                      | Thời điểm cập nhật                                                 |

- Ràng buộc: `UNIQUE(business_id, period_id)` — mỗi doanh nghiệp chỉ có 1 report/kỳ; nộp lại cập nhật cùng bản ghi.
- Mọi thay đổi `status` ghi vào `report_status_history` (bảng 3.7) trong cùng transaction.
- Tiến trình từng bước của báo cáo 6 bước nằm ở `report_step_progress` (bảng 3.8).

### 3.2. `production_info` (1–1 với `reports`)

Thông tin lao động, lĩnh vực sản xuất, nguyên vật liệu chính và công suất nhà máy.

| Tên cột (EN)            | Kiểu dữ liệu    | Ràng buộc                   | Mô tả (VN)                         |
| :---------------------- | :-------------- | :-------------------------- | :--------------------------------- |
| `report_id`             | `int`           | PK, FK → `reports.id` (1-1) | Khóa chính đồng thời là khóa ngoại |
| `total_employees`       | `int`           | NULL                        | Tổng số nhân viên / người lao động |
| `full_time_workers`     | `int`           | NULL                        | Số công nhân chính thức            |
| `seasonal_workers`      | `int`           | NULL                        | Số công nhân thời vụ               |
| `other_workers`         | `int`           | NULL                        | Lao động khác                      |
| `business_sector`       | `varchar(500)`  | NULL                        | Lĩnh vực sản xuất chính            |
| `materials_description` | `varchar(255)`  | NULL                        | Vật liệu chính, nguyên văn DN nhập |
| `plant_capacity`        | `numeric(18,4)` | NULL                        | Công suất nhà máy                  |
| `plant_capacity_unit`   | `varchar(100)`  | NULL                        | Đơn vị công suất                   |

### 3.3. `resource_cost` (1–1 với `reports`)

Thông tin tài nguyên (nước, điện, năng lượng tái tạo, lò hơi) và chi phí ước tính.

| Tên cột (EN)                   | Kiểu dữ liệu    | Ràng buộc                   | Mô tả (VN)                                           |
| :----------------------------- | :-------------- | :-------------------------- | :--------------------------------------------------- |
| `report_id`                    | `int`           | PK, FK → `reports.id` (1-1) | Khóa chính đồng thời là khóa ngoại                   |
| `clean_water_m3`               | `numeric(18,4)` | NULL                        | Lượng nước sạch tiêu thụ (m³/tháng)                  |
| `water_source`                 | `varchar(255)`  | NULL                        | Nguồn nước (cấp nước máy / giếng khoan / sông hồ...) |
| `electricity_kwh`              | `numeric(18,4)` | NULL                        | Lượng điện tiêu thụ (kWh/tháng)                      |
| `renewable_energy_kw`          | `numeric(18,4)` | NULL                        | Điện tái tạo đang sử dụng (UI bước 1 nhập kWh/tháng) |
| `boiler_capacity_ton_per_hour` | `numeric(18,4)` | NULL                        | Công suất lò hơi (tấn/giờ)                           |
| `energy_cost_electricity_vnd`  | `numeric(18,2)` | NULL                        | Chi phí điện ước tính (VNĐ/tháng)                    |
| `energy_cost_fuel_vnd`         | `numeric(18,2)` | NULL                        | Chi phí nhiên liệu ước tính (VNĐ/tháng)              |
| `recycling_revenue_vnd`        | `numeric(18,2)` | NULL                        | Doanh thu từ tái chế/phụ phẩm (VNĐ/tháng)            |
| `environmental_damage_cost`    | `text`          | NULL                        | Thiệt hại môi trường nếu có (text tự do)             |

### 3.4. `environmental_compliance` (1–1 với `reports`)

Hồ sơ pháp lý môi trường và thực trạng quan trắc định kỳ.

| Tên cột (EN)                   | Kiểu dữ liệu | Ràng buộc                   | Mô tả (VN)                                                 |
| :----------------------------- | :----------- | :-------------------------- | :--------------------------------------------------------- |
| `report_id`                    | `int`        | PK, FK → `reports.id` (1-1) | Khóa chính đồng thời là khóa ngoại                         |
| `has_eia`                      | `boolean`    | NULL                        | Có ĐTM / Kế hoạch BVMT hay không                           |
| `has_env_permit`               | `boolean`    | NULL                        | Có giấy phép môi trường hay không                          |
| `has_iso14001`                 | `boolean`    | NULL                        | Có hệ thống ISO 14001 hay không                            |
| `has_cp_recp`                  | `boolean`    | NULL                        | Có hệ thống sản xuất sạch hơn (CP/RECP)                    |
| `has_periodic_monitoring`      | `boolean`    | NULL                        | Có thực hiện quan trắc định kỳ hay không                   |
| `monitoring_interval_months`   | `int`        | NULL                        | Số tháng giữa hai lần quan trắc (3/4/6/12 hoặc DN tự nhập) |
| `monitoring_parameters`        | `text`       | NULL                        | Các thông số quan trắc (cách nhau bởi dấu phẩy)            |
| `monitoring_connected_to_zone` | `boolean`    | NULL                        | Kết quả quan trắc có kết nối dữ liệu KCN                   |

### 3.5. `eco_readiness` (1–1 với `reports`)

Mức độ sẵn sàng chuyển đổi theo mô hình KCN sinh thái.

| Tên cột (EN)              | Kiểu dữ liệu   | Ràng buộc                   | Mô tả (VN)                                      |
| :------------------------ | :------------- | :-------------------------- | :---------------------------------------------- |
| `report_id`               | `int`          | PK, FK → `reports.id` (1-1) | Khóa chính đồng thời là khóa ngoại              |
| `has_eco_zone_awareness`  | `boolean`      | NULL                        | Có biết về mô hình KCN sinh thái                |
| `interest_level`          | `varchar(100)` | NULL                        | Mức độ quan tâm (`Cao` / `Trung bình` / `Thấp`) |
| `willing_to_join`         | `boolean`      | NULL                        | Sẵn sàng tham gia mô hình KCN sinh thái         |
| `reason_not_willing`      | `text`         | NULL                        | Lý do không sẵn sàng tham gia                   |
| `needs_financial_support` | `boolean`      | NULL                        | Cần hỗ trợ tài chính                            |
| `needs_tech_support`      | `boolean`      | NULL                        | Cần hỗ trợ công nghệ                            |
| `needs_policy_support`    | `boolean`      | NULL                        | Cần hỗ trợ chính sách                           |

### 3.6. `wastewater_reuse` (1–1 với `reports`)

Tiềm năng tái sử dụng nước thải sau xử lý. Chỉ có dòng khi `wastewater.has_reuse_demand = true`.

| Tên cột (EN)                      | Kiểu dữ liệu    | Ràng buộc                   | Mô tả (VN)                                                         |
| :-------------------------------- | :-------------- | :-------------------------- | :----------------------------------------------------------------- |
| `report_id`                       | `int`           | PK, FK → `reports.id` (1-1) | Khóa chính đồng thời là khóa ngoại                                 |
| `desired_reuse_volume_m3_per_day` | `numeric(18,4)` | NULL                        | Lượng nước thải mong muốn tái sử dụng (m³/ngày)                    |
| `reuse_purpose`                   | `text[]`        | DEFAULT '{}'                | Mã mục đích tái sử dụng (quy ước `text[]` ở 2.6)                   |
| `reuse_quality_type`              | `varchar(100)`  | NULL                        | Tiêu chí chất lượng nước (theo chất lượng / quy định ngành / khác) |
| `reuse_quality_tss_max`           | `numeric(18,4)` | NULL                        | Ngưỡng TSS tối đa mong muốn (mg/l)                                 |
| `reuse_quality_bod_max`           | `numeric(18,4)` | NULL                        | Ngưỡng BOD tối đa mong muốn (mg/l)                                 |
| `reuse_quality_cod_max`           | `numeric(18,4)` | NULL                        | Ngưỡng COD tối đa mong muốn (mg/l)                                 |
| `reuse_quality_other_params`      | `text`          | NULL                        | Mô tả thông số khác                                                |
| `max_acceptable_cost_vnd_per_m3`  | `numeric(18,2)` | NULL                        | Chi phí tối đa chấp nhận trả (VNĐ/m³)                              |
| `pilot_readiness_level`           | `varchar(100)`  | NULL                        | Mức độ sẵn sàng tham gia thí điểm                                  |
| `barrier_codes`                   | `text[]`        | DEFAULT '{}'                | Mã trở ngại tái sử dụng (thay bảng `wastewater_reuse_barriers`)    |

### 3.7. `report_status_history` (bổ sung)

Lịch sử chuyển trạng thái của báo cáo, phục vụ audit và hiển thị timeline duyệt.

| Tên cột (EN)  | Kiểu dữ liệu     | Ràng buộc                   | Mô tả (VN)                              |
| :------------ | :--------------- | :-------------------------- | :-------------------------------------- |
| `id`          | `serial`         | PK                          | Khóa chính tự tăng                      |
| `report_id`   | `int`            | FK → `reports.id`, NOT NULL | Báo cáo được chuyển trạng thái          |
| `from_status` | `enum`           | NULL                        | Trạng thái trước (NULL khi tạo mới)     |
| `to_status`   | `enum`           | NOT NULL                    | Trạng thái sau                          |
| `changed_by`  | `int`            | FK → `users.id`, NULL       | Người thực hiện (NULL nếu job hệ thống) |
| `note`        | `text`           | NULL                        | Lý do/ghi chú                           |
| `created_at`  | `timestamptz(3)` | NOT NULL, DEFAULT now()     | Thời điểm thay đổi                      |

- Index: `(report_id, created_at)`.
- Chỉ ghi thêm (append-only); không cập nhật/xóa lịch sử.
- `changed_by` dùng `ON DELETE SET NULL` để giữ lịch sử khi user bị xóa mềm.

### 3.8. `report_step_progress` (bổ sung)

Trạng thái từng bước của báo cáo 6 bước; nguồn dữ liệu chuẩn cho thanh tiến trình,
lưu nháp và kiểm tra trước khi nộp.

| Tên cột (EN)      | Kiểu dữ liệu     | Ràng buộc                   | Mô tả (VN)                                                      |
| :---------------- | :--------------- | :-------------------------- | :-------------------------------------------------------------- |
| `id`              | `serial`         | PK                          | Khóa chính tự tăng                                              |
| `report_id`       | `int`            | FK → `reports.id`, NOT NULL | Thuộc báo cáo nào (`ON DELETE CASCADE`)                         |
| `step_key`        | `enum`           | NOT NULL                    | Mã bước (xem bên dưới)                                          |
| `status`          | `enum`           | NOT NULL                    | `draft` \| `completed`                                          |
| `draft_data`      | `jsonb`          | NULL                        | Dữ liệu nháp (cùng shape body API của bước); chỉ có khi `draft` |
| `completed_at`    | `timestamptz(3)` | NULL                        | Thời điểm hoàn thành gần nhất                                   |
| `completed_by_id` | `int`            | FK → `users.id`, NULL       | Người hoàn thành (`ON DELETE SET NULL`)                         |
| `created_at`      | `timestamptz(3)` | NOT NULL, DEFAULT now()     | Thời điểm tạo                                                   |
| `updated_at`      | `timestamptz(3)` | NOT NULL                    | Thời điểm cập nhật                                              |

- `step_key`: `general_production` | `environment_eco_industrial` | `wastewater_reuse`
  | `solid_waste` | `byproduct_exchange` | `emissions`.
- Ràng buộc: `UNIQUE(report_id, step_key)`; index `completed_by_id`.
- CHECK `report_step_progress_state_chk`: `draft` ⇒ có `draft_data`; `completed` ⇒
  `draft_data IS NULL` và có `completed_at`.
- Bước chưa làm thì không có dòng. Trạng thái chỉ đi một chiều: (chưa có) → `draft`
  → `completed`. Bước đã `completed` không cho lưu nháp nữa (API trả `CONFLICT`).
- Lưu nháp chỉ ghi `draft_data`, không ghi bảng dữ liệu của bước. Hoàn thành bước
  ghi bảng dữ liệu và xóa `draft_data` trong cùng transaction.
- Nộp báo cáo yêu cầu đủ 6 dòng `completed`.

---

## 4. Nhóm 3 — Child: Production (Bảng Con — Sản Xuất)

### 4.1. `fuel_usage`

Chi tiết các loại nhiên liệu sử dụng trong kỳ báo cáo (1-N với `reports`).

| Tên cột (EN) | Kiểu dữ liệu    | Ràng buộc                   | Mô tả (VN)                  |
| :----------- | :-------------- | :-------------------------- | :-------------------------- |
| `id`         | `serial`        | PK                          | Khóa chính tự tăng          |
| `report_id`  | `int`           | FK → `reports.id`, NOT NULL | Thuộc báo cáo nào           |
| `fuel_name`  | `varchar(100)`  | NOT NULL                    | Ô nhiên liệu (xem bên dưới) |
| `quantity`   | `numeric(18,4)` | NULL                        | Khối lượng tiêu thụ         |
| `unit`       | `varchar(50)`   | NULL                        | Đơn vị tính                 |

Mỗi ô nhiên liệu của UI bước 1 có khối lượng thì tạo một dòng; phần trước dấu `:`
đầu tiên của `fuel_name` xác định ô (cùng quy ước `other:<text>` của cột `text[]`):

| Ô UI      | `fuel_name`                                  | `unit`            |
| :-------- | :------------------------------------------- | :---------------- |
| Than      | `coal:<loại than>`, hoặc `coal` khi bỏ trống | `tấn/tháng`       |
| Sinh khối | `biomass`                                    | `tấn/tháng`       |
| LPG       | `lpg`                                        | `kg/tháng`        |
| Dầu DO/FO | `diesel`                                     | `lít/tháng`       |
| Khác      | `other:<tên nhiên liệu>`                     | Đơn vị DN tự nhập |

- Mỗi ô tối đa một dòng trong một báo cáo (kiểm tra ở API).

---

## 5. Nhóm 4 — Child: Wastewater (Bảng Con — Nước Thải)

### 5.1. `wastewater` (1–1 với `reports`)

Tổng quan phát sinh và xử lý nước thải.

| Tên cột (EN)        | Kiểu dữ liệu    | Ràng buộc                   | Mô tả (VN)                                       |
| :------------------ | :-------------- | :-------------------------- | :----------------------------------------------- |
| `report_id`         | `int`           | PK, FK → `reports.id` (1-1) | Khóa chính đồng thời là khóa ngoại               |
| `flow_rate`         | `numeric(18,4)` | NULL                        | Lưu lượng nước thải phát sinh (m³/ngày)          |
| `wwtp_capacity`     | `numeric(18,4)` | NULL                        | Tổng công suất HTXL nước thải nội bộ             |
| `operating_cost`    | `varchar(255)`  | NULL                        | Chi phí vận hành HTXL, kèm đơn vị tiền/thời gian |
| `connection_status` | `varchar(100)`  | NULL                        | Hiện trạng đấu nối thu gom tập trung             |
| `has_reuse_demand`  | `boolean`       | NULL                        | Có nhu cầu dùng nước thải đã xử lý               |

- `has_reuse_demand = false` thì không có dòng `wastewater_reuse` của report.

### 5.2. `wastewater_stage_allocation` (1-N với `reports`)

Phân bổ lưu lượng nước thải theo từng công đoạn sản xuất.

| Tên cột (EN) | Kiểu dữ liệu   | Ràng buộc                   | Mô tả (VN)                                |
| :----------- | :------------- | :-------------------------- | :---------------------------------------- |
| `id`         | `serial`       | PK                          | Khóa chính tự tăng                        |
| `report_id`  | `int`          | FK → `reports.id`, NOT NULL | Thuộc báo cáo nào                         |
| `stage_name` | `varchar(255)` | NOT NULL                    | Tên công đoạn sản xuất                    |
| `percentage` | `numeric(5,2)` | NOT NULL                    | Tỷ lệ % lưu lượng nước thải của công đoạn |

- Tổng `percentage` của một report phải bằng 100 (kiểm tra ở API).

### 5.2a. `wastewater_treatment_systems` (1-N với `reports`)

Phân bổ hệ thống / module xử lý nước thải tại chỗ và công suất từng hệ.

| Tên cột (EN)          | Kiểu dữ liệu    | Ràng buộc                   | Mô tả (VN)                 |
| :-------------------- | :-------------- | :-------------------------- | :------------------------- |
| `id`                  | `serial`        | PK                          | Khóa chính tự tăng         |
| `report_id`           | `int`           | FK → `reports.id`, NOT NULL | Thuộc báo cáo nào          |
| `system_name`         | `varchar(255)`  | NOT NULL                    | Tên hệ thống / module XLNT |
| `capacity_m3_per_day` | `numeric(18,4)` | NULL                        | Công suất (m³/ngày đêm)    |

### 5.3. `wastewater_parameters` (1-N với `reports`)

Nồng độ ô nhiễm theo từng thông số quan trắc (đầu vào & đầu ra).

| Tên cột (EN)     | Kiểu dữ liệu    | Ràng buộc                   | Mô tả (VN)                                           |
| :--------------- | :-------------- | :-------------------------- | :--------------------------------------------------- |
| `id`             | `serial`        | PK                          | Khóa chính tự tăng                                   |
| `report_id`      | `int`           | FK → `reports.id`, NOT NULL | Thuộc báo cáo nào                                    |
| `parameter_name` | `varchar(100)`  | NOT NULL                    | Tên thông số (pH, TSS, BOD, COD, N-NH4, T-N, T-P...) |
| `unit`           | `varchar(50)`   | NULL                        | Đơn vị đo                                            |
| `input_value`    | `numeric(18,4)` | NULL                        | Giá trị đầu vào HTXL                                 |
| `output_value`   | `numeric(18,4)` | NULL                        | Giá trị đầu ra HTXL                                  |
| `note`           | `varchar(500)`  | NULL                        | Quy chuẩn / ghi chú                                  |

Trở ngại tái sử dụng nước thải lưu ở `wastewater_reuse.barrier_codes` (bảng
`wastewater_reuse_barriers` đã bỏ).

---

## 6. Nhóm 5 — Child: Solid Waste (Bảng Con — Chất Thải Rắn)

### 6.1. `solid_waste` (1–1 với `reports`)

Tổng hợp về chất thải rắn (bước 4) và trao đổi phụ phẩm (bước 5) của doanh nghiệp.
Mỗi bước chỉ cập nhật các cột của bước mình, không ghi đè cả dòng.

| Tên cột (EN)               | Kiểu dữ liệu    | Ràng buộc                   | Mô tả (VN)                                                 |
| :------------------------- | :-------------- | :-------------------------- | :--------------------------------------------------------- |
| `report_id`                | `int`           | PK, FK → `reports.id` (1-1) | Khóa chính đồng thời là khóa ngoại                         |
| `ordinary_waste_tons`      | `numeric(18,4)` | NULL                        | Tổng khối lượng CTR thông thường (tấn)                     |
| `hazardous_waste_tons`     | `numeric(18,4)` | NULL                        | Tổng khối lượng CTNH (tấn)                                 |
| `other_waste_tons`         | `numeric(18,4)` | NULL                        | Tổng khối lượng CTR khác (tấn)                             |
| `storage_area`             | `numeric(18,2)` | NULL                        | Diện tích khu vực lưu giữ CTR (m²)                         |
| `has_exchanged_byproducts` | `boolean`       | NULL                        | Bước 5: đã từng trao đổi phụ phẩm/CTR với DN khác hay chưa |
| `exchange_barrier_codes`   | `text[]`        | DEFAULT '{}'                | Bước 5: mã rào cản trao đổi phụ phẩm                       |
| `barrier_proposal`         | `text`          | NULL                        | Bước 5: làm rõ ý kiến đề xuất & giải pháp tháo gỡ          |
| `network_feature_codes`    | `text[]`        | DEFAULT '{}'                | Bước 5: mã tính năng nền tảng mong muốn                    |
| `share_public_data`        | `boolean`       | NULL                        | Bước 5: sẵn sàng chia sẻ công khai dữ liệu Cung - Cầu      |

### 6.2. `solid_waste_details` (1-N với `reports`)

Liệt kê chi tiết từng loại CTR phát sinh theo 4 nhóm.

| Tên cột (EN)            | Kiểu dữ liệu    | Ràng buộc                   | Mô tả (VN)                                          |
| :---------------------- | :-------------- | :-------------------------- | :-------------------------------------------------- |
| `id`                    | `serial`        | PK                          | Khóa chính tự tăng                                  |
| `report_id`             | `int`           | FK → `reports.id`, NOT NULL | Thuộc báo cáo nào                                   |
| `waste_group`           | `varchar(100)`  | NOT NULL                    | Nhóm CTR: Hữu cơ / Tái chế / Phế phẩm / CTR khác    |
| `waste_type`            | `varchar(255)`  | NOT NULL                    | Loại hình CTR cụ thể (từ option_lists hoặc tự nhập) |
| `quantity_kg_per_month` | `numeric(18,4)` | NULL                        | Khối lượng phát sinh (kg/tháng)                     |
| `treatment_method`      | `varchar(500)`  | NULL                        | Biện pháp thu gom / xử lý                           |

### 6.3. `hazardous_waste_recyclables` (1-N với `reports`)

Danh sách chất thải nguy hại có tiềm năng tái chế.

| Tên cột (EN)       | Kiểu dữ liệu    | Ràng buộc                   | Mô tả (VN)                      |
| :----------------- | :-------------- | :-------------------------- | :------------------------------ |
| `id`               | `serial`        | PK                          | Khóa chính tự tăng              |
| `report_id`        | `int`           | FK → `reports.id`, NOT NULL | Thuộc báo cáo nào               |
| `waste_type`       | `varchar(255)`  | NOT NULL                    | Loại CTNH tái chế được          |
| `quantity`         | `numeric(18,4)` | NULL                        | Khối lượng phát sinh (kg/tháng) |
| `treatment_method` | `varchar(500)`  | NULL                        | Biện pháp xử lý / thu gom       |

### 6.4. `waste_collection` (1-N với `reports`)

Hiện trạng thu gom, vận chuyển chất thải. Ràng buộc `UNIQUE(report_id, waste_category)` (tối đa 2 dòng: CTR thông thường và CTNH).

| Tên cột (EN)       | Kiểu dữ liệu   | Ràng buộc                   | Mô tả (VN)                                 |
| :----------------- | :------------- | :-------------------------- | :----------------------------------------- |
| `id`               | `serial`       | PK                          | Khóa chính tự tăng                         |
| `report_id`        | `int`          | FK → `reports.id`, NOT NULL | Thuộc báo cáo nào                          |
| `waste_category`   | `enum`         | NOT NULL                    | `ordinary` \| `hazardous`                  |
| `is_collected`     | `boolean`      | NULL                        | Đã thực hiện thu gom & vận chuyển hay chưa |
| `collector_name`   | `varchar(300)` | NULL                        | Tên đơn vị thu gom                         |
| `frequency_count`  | `int`          | NULL                        | Không dùng ở báo cáo 6 bước                |
| `frequency_period` | `varchar(255)` | NULL                        | Tần suất thu gom do DN tự nhập             |

### 6.5. `waste_storage_equipment` (1-N với `reports`)

Số lượng thiết bị/thùng chứa chất thải theo từng loại thùng.

| Tên cột (EN)          | Kiểu dữ liệu   | Ràng buộc                   | Mô tả (VN)                                         |
| :-------------------- | :------------- | :-------------------------- | :------------------------------------------------- |
| `id`                  | `serial`       | PK                          | Khóa chính tự tăng                                 |
| `report_id`           | `int`          | FK → `reports.id`, NOT NULL | Thuộc báo cáo nào                                  |
| `bin_type`            | `varchar(100)` | NOT NULL                    | Loại thiết bị/thùng chứa (1100L, 660L, 240L, v.v.) |
| `ordinary_bin_count`  | `int`          | DEFAULT 0                   | Số lượng dùng cho CTR thông thường                 |
| `hazardous_bin_count` | `int`          | DEFAULT 0                   | Số lượng dùng cho CTNH                             |
| `note`                | `varchar(500)` | NULL                        | Ghi chú                                            |

### 6.6. `byproduct_exchanges` (1-N với `reports`)

Thông tin các lần trao đổi phụ phẩm, chất thải với doanh nghiệp khác.

| Tên cột (EN)              | Kiểu dữ liệu    | Ràng buộc                    | Mô tả (VN)                     |
| :------------------------ | :-------------- | :--------------------------- | :----------------------------- |
| `id`                      | `serial`        | PK                           | Khóa chính tự tăng             |
| `report_id`               | `int`           | FK → `reports.id`, NOT NULL  | Thuộc báo cáo nào              |
| `partner_business_name`   | `varchar(300)`  | NOT NULL                     | Tên doanh nghiệp đối tác       |
| `partner_production_type` | `varchar(300)`  | NULL                         | Loại hình sản xuất của đối tác |
| `quantity`                | `numeric(18,4)` | NULL                         | Khối lượng trao đổi (tấn)      |
| `frequency`               | `varchar(100)`  | NULL                         | Tần suất trao đổi              |
| `exchange_type_id`        | `int`           | FK → `option_lists.id`, NULL | Mua bán / Miễn phí / Khác      |

### 6.7. `secondary_material_needs` (1-N với `reports`)

Nhu cầu muốn nhận nguyên liệu/phế phẩm thứ cấp từ doanh nghiệp khác.

| Tên cột (EN)     | Kiểu dữ liệu   | Ràng buộc                   | Mô tả (VN)               |
| :--------------- | :------------- | :-------------------------- | :----------------------- |
| `id`             | `serial`       | PK                          | Khóa chính tự tăng       |
| `report_id`      | `int`          | FK → `reports.id`, NOT NULL | Thuộc báo cáo nào        |
| `byproduct_type` | `varchar(255)` | NOT NULL                    | Loại phế phẩm muốn nhận  |
| `purpose`        | `text`         | NULL                        | Mục đích sử dụng dự kiến |

Rào cản trao đổi phụ phẩm và tính năng nền tảng mong muốn lưu ở
`solid_waste.exchange_barrier_codes` / `network_feature_codes` (bảng
`exchange_barriers`, `desired_network_features` đã bỏ).

---

## 7. Nhóm 6 — Child: Air Emissions (Bảng Con — Khí Thải)

### 7.1. `air_emissions` (1–1 với `reports`)

Tổng quan về khí thải của doanh nghiệp trong kỳ báo cáo.

| Tên cột (EN)                           | Kiểu dữ liệu    | Ràng buộc                   | Mô tả (VN)                                     |
| :------------------------------------- | :-------------- | :-------------------------- | :--------------------------------------------- |
| `report_id`                            | `int`           | PK, FK → `reports.id` (1-1) | Khóa chính đồng thời là khóa ngoại             |
| `has_emission`                         | `boolean`       | NULL                        | Có phát sinh khí thải hay không                |
| `flow_rate`                            | `numeric(18,4)` | NULL                        | Lưu lượng khí thải (Nm³/h)                     |
| `has_treatment_system`                 | `boolean`       | NULL                        | Có hệ thống xử lý khí thải                     |
| `treatment_technology`                 | `varchar(300)`  | NULL                        | Công nghệ/thiết bị xử lý đang áp dụng          |
| `treatment_efficiency_percent`         | `numeric(5,2)`  | NULL                        | Hiệu suất xử lý khí thải (%)                   |
| `operating_cost_million_vnd_per_month` | `numeric(18,2)` | NULL                        | Chi phí vận hành (triệu đồng/tháng)            |
| `has_ghg_calculation`                  | `boolean`       | NULL                        | Đã tính toán tổng phát thải GHG                |
| `co2_emission`                         | `numeric(18,4)` | NULL                        | Tổng phát thải GHG tương đương (tấn CO₂e/năm)  |
| `reduction_potential_percent`          | `numeric(5,2)`  | NULL                        | Tiềm năng giảm phát thải ước tính (%)          |
| `source_codes`                         | `text[]`        | DEFAULT '{}'                | Mã nguồn phát sinh khí thải                    |
| `measure_codes`                        | `text[]`        | DEFAULT '{}'                | Mã giải pháp giảm thiểu (`none` đứng một mình) |

### 7.2. `air_emission_parameters` (1-N với `reports`)

Giá trị đo được của từng thông số khí thải.

| Tên cột (EN)     | Kiểu dữ liệu    | Ràng buộc                   | Mô tả (VN)                                  |
| :--------------- | :-------------- | :-------------------------- | :------------------------------------------ |
| `id`             | `serial`        | PK                          | Khóa chính tự tăng                          |
| `report_id`      | `int`           | FK → `reports.id`, NOT NULL | Thuộc báo cáo nào                           |
| `parameter_name` | `varchar(100)`  | NOT NULL                    | Tên thông số (SO₂, NOx, CO, Bụi, VOC, Khác) |
| `value`          | `numeric(18,4)` | NULL                        | Giá trị đo được                             |

Nguồn phát sinh và giải pháp giảm thiểu lưu ở `air_emissions.source_codes` /
`measure_codes` (bảng `air_emission_sources`, `emission_reduction_measures` đã bỏ).

---

## 8. Nhóm 7 — Child: Uploaded Files (Tài Liệu Đính Kèm)

### 8.1. `report_files`

Tài liệu quan trắc, báo cáo đính kèm được upload lên và lưu trữ trên AWS S3 / Cloud Storage.

| Tên cột (EN)       | Kiểu dữ liệu     | Ràng buộc                    | Mô tả (VN)                                     |
| :----------------- | :--------------- | :--------------------------- | :--------------------------------------------- |
| `id`               | `serial`         | PK                           | Khóa chính tự tăng                             |
| `report_id`        | `int`            | FK → `reports.id`, NOT NULL  | Thuộc báo cáo nào                              |
| `uploaded_by`      | `int`            | FK → `users.id`, NULL        | Người upload                                   |
| `document_type_id` | `int`            | FK → `option_lists.id`, NULL | Loại tài liệu (quan trắc, ĐTM, giấy phép...)   |
| `file_name`        | `varchar(500)`   | NOT NULL                     | Tên file gốc để hiển thị / tải về              |
| `storage_key`      | `varchar(1000)`  | NOT NULL                     | Key/đường dẫn trên S3 (`reports/101/uuid.pdf`) |
| `bucket`           | `varchar(255)`   | NOT NULL                     | Tên bucket S3                                  |
| `mime_type`        | `varchar(100)`   | NOT NULL                     | MIME type (VD: `application/pdf`)              |
| `size_bytes`       | `bigint`         | NOT NULL                     | Kích thước file (byte)                         |
| `checksum`         | `varchar(128)`   | NULL                         | SHA-256 để kiểm tra toàn vẹn                   |
| `created_at`       | `timestamptz(3)` | NOT NULL, DEFAULT now()      | Thời điểm upload                               |

- Không lưu URL public trực tiếp; API ký URL tạm thời khi tải xuống.
- Kiểm tra `mime_type`, `size_bytes` và `checksum` ở service trước khi ghi DB.
- `document_type_id` trỏ `option_lists` để admin cấu hình loại tài liệu.
- Không xóa cứng file đã gắn với báo cáo; dùng soft delete/retention policy.
- `report_files` không có `updated_at` hoặc `deleted_at` ở baseline này; metadata upload được xem là bất biến và retention/xóa vật lý do storage workflow quản lý.
