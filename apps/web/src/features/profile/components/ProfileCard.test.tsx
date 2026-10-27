import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ProfileCard } from './ProfileCard';

describe('ProfileCard', () => {
  it('shows the profile scope and a fallback for a missing phone', () => {
    render(
      <ProfileCard
        profile={{
          id: 1,
          email: 'admin@ecopark.local',
          fullName: 'Nguyễn Quản Trị',
          role: 'admin',
          businessId: null,
          zoneIds: [],
          isActive: true,
          phone: null,
          businessName: null,
          zoneName: null,
        }}
      />,
    );

    expect(screen.getByText('Nguyễn Quản Trị')).toBeInTheDocument();
    expect(screen.getByText('Quản trị viên hệ thống')).toBeInTheDocument();
    expect(screen.getByText('Chưa cập nhật')).toBeInTheDocument();
  });
});
