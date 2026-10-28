import { PrismaPg } from '@prisma/adapter-pg';
import 'dotenv/config';

import { PrismaClient } from '../src/generated/prisma/client.js';
import { PasswordService } from '../src/modules/auth/password.service.js';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is required to run the seed script.');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });
const passwords = new PasswordService();

const cycleTypes = [
  { code: 'monthly', name: 'Hàng tháng', monthCount: 1 },
  { code: 'quarterly', name: 'Hàng quý', monthCount: 3 },
  { code: 'every_4_months', name: '4 tháng/lần', monthCount: 4 },
  { code: 'semi_annual', name: '6 tháng/lần', monthCount: 6 },
  { code: 'annual', name: 'Hàng năm', monthCount: 12 },
] as const;

const zones = [
  {
    code: 'HK',
    name: 'Khu công nghiệp Hòa Khánh',
    address: 'Quận Liên Chiểu, Đà Nẵng',
  },
  {
    code: 'LC',
    name: 'Khu công nghiệp Liên Chiểu',
    address: 'Quận Liên Chiểu, Đà Nẵng',
  },
] as const;

const optionGroups: ReadonlyArray<{
  group: string;
  values: ReadonlyArray<string>;
}> = [
  {
    group: 'fuel_type',
    values: ['Than', 'Gas-LPG', 'Sinh khối', 'Dầu DO-FO', 'Khác'],
  },
  {
    group: 'waste_group',
    values: ['Hữu cơ', 'Tái chế', 'Phế phẩm', 'CTR khác'],
  },
  {
    group: 'interest_level',
    values: ['Cao', 'Trung bình', 'Thấp'],
  },
  {
    group: 'reuse_quality_type',
    values: ['Theo chất lượng', 'Theo quy định ngành', 'Khác'],
  },
  {
    group: 'connection_status',
    values: ['Đã đấu nối', 'Chưa đấu nối', 'Khác'],
  },
  {
    group: 'wastewater_reuse_barrier',
    values: ['Chi phí', 'Chất lượng nước', 'Công nghệ', 'Khác'],
  },
  {
    group: 'exchange_type',
    values: ['Mua bán', 'Miễn phí', 'Khác'],
  },
  {
    group: 'exchange_barrier',
    values: ['Kỹ thuật', 'Pháp lý', 'Chi phí', 'Thiếu thông tin', 'Khác'],
  },
  {
    group: 'network_feature',
    values: [
      'Tìm kiếm đối tác',
      'Đăng tin trao đổi',
      'Bản đồ KCN',
      'Đánh giá đối tác',
      'Hợp đồng mẫu',
    ],
  },
  {
    group: 'air_emission_source',
    values: ['Lò hơi', 'Đốt nhiên liệu', 'Sơn', 'Hóa chất', 'Khác'],
  },
  {
    group: 'emission_reduction_measure',
    values: [
      'Tiết kiệm năng lượng',
      'Tái sử dụng nhiệt',
      'Năng lượng tái tạo',
      'Thu hồi khí',
      'Khác',
    ],
  },
  {
    group: 'document_type',
    values: [
      'Báo cáo quan trắc',
      'ĐTM',
      'Giấy phép môi trường',
      'Báo cáo định kỳ',
      'Khác',
    ],
  },
];

async function seedReferenceData(): Promise<void> {
  for (const cycleType of cycleTypes) {
    await prisma.reportCycleType.upsert({
      where: { code: cycleType.code },
      update: {
        name: cycleType.name,
        monthCount: cycleType.monthCount,
      },
      create: {
        code: cycleType.code,
        name: cycleType.name,
        monthCount: cycleType.monthCount,
      },
    });
  }

  for (const zone of zones) {
    await prisma.industrialZone.upsert({
      where: { code: zone.code },
      update: {
        name: zone.name,
        address: zone.address,
        isActive: true,
        deletedAt: null,
      },
      create: {
        code: zone.code,
        name: zone.name,
        address: zone.address,
      },
    });
  }

  for (const { group, values } of optionGroups) {
    for (const [index, value] of values.entries()) {
      await prisma.optionList.upsert({
        where: {
          optionGroup_value: {
            optionGroup: group,
            value,
          },
        },
        update: {
          sortOrder: index + 1,
          isActive: true,
        },
        create: {
          optionGroup: group,
          value,
          sortOrder: index + 1,
        },
      });
    }
  }
}

async function seedAdmin(): Promise<void> {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  const fullName =
    process.env.SEED_ADMIN_NAME?.trim() || 'System Administrator';

  if (!email || !password) {
    console.warn(
      'Skipping admin seed: SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD are required.',
    );
    return;
  }

  const passwordHash = await passwords.hash(password);
  const existingAdmin = await prisma.user.findFirst({
    where: { email, deletedAt: null },
  });

  if (existingAdmin) {
    await prisma.user.update({
      where: { id: existingAdmin.id },
      data: {
        passwordHash,
        fullName,
        role: 'admin',
        status: 'active',
      },
    });
    return;
  }

  await prisma.user.create({
    data: {
      email,
      passwordHash,
      fullName,
      role: 'admin',
      status: 'active',
    },
  });
}

async function main(): Promise<void> {
  await seedReferenceData();
  await seedAdmin();
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
