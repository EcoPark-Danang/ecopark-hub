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
          status: 'active',
          businessId: null,
          zoneIds: [],
          onboardingRequired: false,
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
