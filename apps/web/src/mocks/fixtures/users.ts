import type { Role } from '@/types/role';
import type { SessionUser } from '@/types/session';

export type MockUser = SessionUser & {
  password: string;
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
    businessId: null,
    zoneIds: [],
    isActive: true,
    password: 'Admin@12345',
    phone: '0901234567',
    businessName: null,
    zoneName: null,
  },
  {
    id: 2,
    email: 'officer@ecopark.local',
    fullName: 'Nguyễn Văn Kiểm',
    role: 'officer',
    businessId: null,
    zoneIds: [1],
    isActive: true,
    password: 'Officer@12345',
    phone: '0902345678',
    businessName: null,
    zoneName: 'Khu công nghiệp Hòa Khánh',
  },
  {
    id: 3,
    email: 'viewer@ecopark.local',
    fullName: 'Trần Thị Xem',
    role: 'viewer',
    businessId: null,
    zoneIds: [1, 2],
    isActive: true,
    password: 'Viewer@12345',
    phone: '0903456789',
    businessName: null,
    zoneName: null,
  },
  {
    id: 4,
    email: 'business@ecopark.local',
    fullName: 'Công ty Minh Phát',
    role: 'business',
    businessId: 1,
    zoneIds: [1],
    isActive: true,
    password: 'Business@12345',
    phone: '0904567890',
    businessName: 'Công ty TNHH Minh Phát',
    zoneName: 'Khu công nghiệp Hòa Khánh',
  },
];

export function findMockUserByEmail(email: string): MockUser | undefined {
  return mockUsers.find(
    (user) => user.email.toLowerCase() === email.toLowerCase(),
  );
}

export function findMockUserByToken(token: string): MockUser | undefined {
  const match = /^mock-(?:access|refresh)-(\d+)$/.exec(token);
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
    businessId: user.businessId,
    zoneIds: user.zoneIds,
    isActive: user.isActive,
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
  return {
    accessToken: `mock-access-${user.id}`,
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
