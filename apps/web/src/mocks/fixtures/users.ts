import type { Role } from '@/types/role';
import type { SessionUser } from '@/types/session';

export type MockUser = SessionUser & {
  password: string;
  taxCode: string | null;
  phone: string | null;
  businessName: string | null;
  zoneName: string | null;
};

export const mockUsers: MockUser[] = [
  {
    id: 1,
    email: 'admin@ecopark.local',
    fullName: 'Quản trị viên',
    role: 'admin',
    status: 'active',
    businessId: null,
    zoneIds: [],
    onboardingRequired: false,
    password: 'Admin@12345',
    taxCode: null,
    phone: '0901234567',
    businessName: null,
    zoneName: null,
  },
  {
    id: 2,
    email: 'officer@ecopark.local',
    fullName: 'Nguyễn Văn Kiểm',
    role: 'officer',
    status: 'active',
    businessId: null,
    zoneIds: [1],
    onboardingRequired: false,
    password: 'Officer@12345',
    taxCode: null,
    phone: '0902345678',
    businessName: null,
    zoneName: 'Khu công nghiệp Hòa Khánh',
  },
  {
    id: 6,
    email: 'data-entry@ecopark.local',
    fullName: 'Nhân viên nhập liệu',
    role: 'data_entry',
    status: 'active',
    businessId: null,
    zoneIds: [1, 2],
    onboardingRequired: false,
    password: 'DataEntry@12345',
    taxCode: null,
    phone: '0906789012',
    businessName: null,
    zoneName: null,
  },
  {
    id: 3,
    email: 'viewer@ecopark.local',
    fullName: 'Trần Thị Xem',
    role: 'viewer',
    status: 'active',
    businessId: null,
    zoneIds: [1, 2],
    onboardingRequired: false,
    password: 'Viewer@12345',
    taxCode: null,
    phone: '0903456789',
    businessName: null,
    zoneName: null,
  },
  {
    id: 4,
    email: 'business@ecopark.local',
    fullName: 'Công ty Minh Phát',
    role: 'business',
    status: 'active',
    businessId: 1,
    zoneIds: [1],
    onboardingRequired: false,
    password: 'Business@12345',
    taxCode: '0401234567',
    phone: '0904567890',
    businessName: 'Công ty TNHH Minh Phát',
    zoneName: 'Khu công nghiệp Hòa Khánh',
  },
  {
    id: 7,
    email: 'business-b@ecopark.local',
    fullName: 'Công ty Tân Á',
    role: 'business',
    status: 'active',
    businessId: 2,
    zoneIds: [1],
    onboardingRequired: false,
    password: 'BusinessB@12345',
    taxCode: '0401892341',
    phone: '0904567891',
    businessName: 'Công ty Cổ phần Nhựa & Bao bì Tân Á',
    zoneName: 'Khu công nghiệp Hòa Khánh',
  },
  {
    id: 5,
    email: 'disabled@ecopark.local',
    fullName: 'Tài khoản đã vô hiệu hóa',
    role: 'viewer',
    status: 'disabled',
    businessId: null,
    zoneIds: [],
    onboardingRequired: false,
    password: 'Disabled@12345',
    taxCode: null,
    phone: '0905678901',
    businessName: null,
    zoneName: null,
  },
];

export function findMockUserByEmail(email: string): MockUser | undefined {
  return mockUsers.find(
    (user) => user.email.toLowerCase() === email.toLowerCase(),
  );
}

export function findMockUserByTaxCode(taxCode: string): MockUser | undefined {
  return mockUsers.find((user) => user.taxCode === taxCode);
}

export function findMockUserByToken(token: string): MockUser | undefined {
  const match = /^mock-(?:access|refresh)-(\d+)(?:\..*)?$/.exec(token);
  const id = match?.[1];

  if (!id) {
    return undefined;
  }

  return mockUsers.find((user) => user.id === Number(id));
}

export function toSessionUser(user: MockUser): SessionUser {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    status: user.status,
    businessId: user.businessId,
    zoneIds: user.zoneIds,
    onboardingRequired: user.onboardingRequired,
  };
}

export function toProfileUser(user: MockUser) {
  return {
    ...toSessionUser(user),
    phone: user.phone,
    businessName: user.businessName,
    zoneName: user.zoneName,
  };
}

export function createMockTokens(user: MockUser): {
  accessToken: string;
  refreshToken: string;
} {
  const claims = Buffer.from(
    JSON.stringify({
      exp: 4_102_444_800,
      role: user.role,
      onboardingRequired: user.onboardingRequired,
    }),
  ).toString('base64url');

  return {
    accessToken: `mock-access-${user.id}.${claims}.mock-signature`,
    refreshToken: `mock-refresh-${user.id}`,
  };
}

export function roleFixture(role: Role): MockUser {
  const user = mockUsers.find((candidate) => candidate.role === role);

  if (!user) {
    throw new Error(`Missing mock user for role ${role}`);
  }

  return user;
}
