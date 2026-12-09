import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';

import { AuthController } from '../src/modules/auth/auth.controller.js';
import { BusinessesController } from '../src/modules/businesses/businesses.controller.js';
import { PortalController } from '../src/modules/portal/portal.controller.js';
import { ProfileController } from '../src/modules/profile/profile.controller.js';
import { BusinessReportHistoryController } from '../src/modules/reports/business-report-history.controller.js';
import { ReportsController } from '../src/modules/reports/reports.controller.js';
import { UsersController } from '../src/modules/users/users.controller.js';
import { ROLES_KEY } from '../src/shared/auth/roles.decorator.js';
import { RolesGuard } from '../src/shared/auth/roles.guard.js';

function rolesFor(controller: object, method: string): string[] | undefined {
  const handler = (controller as Record<string, unknown>)[method] as
    object | undefined;
  return (
    (handler ? Reflect.getMetadata(ROLES_KEY, handler) : undefined) ??
    Reflect.getMetadata(ROLES_KEY, controller.constructor)
  );
}

describe('authorization matrix', () => {
  it('keeps endpoint role policies explicit and centralized', () => {
    const matrix = [
      [
        BusinessesController.prototype,
        'findAll',
        ['admin', 'data_entry', 'officer', 'viewer'],
      ],
      [
        BusinessesController.prototype,
        'getById',
        ['admin', 'data_entry', 'officer', 'viewer', 'business'],
      ],
      [
        BusinessesController.prototype,
        'getOverview',
        ['admin', 'officer', 'viewer'],
      ],
      [BusinessesController.prototype, 'create', ['admin', 'data_entry']],
      [BusinessesController.prototype, 'update', ['admin', 'data_entry']],
      [BusinessesController.prototype, 'remove', ['admin']],
      [BusinessesController.prototype, 'invite', ['admin']],
      [
        BusinessReportHistoryController.prototype,
        'listHistory',
        ['admin', 'officer', 'viewer'],
      ],
      [
        ReportsController.prototype,
        'getDetail',
        ['admin', 'data_entry', 'officer', 'viewer', 'business'],
      ],
      [
        ReportsController.prototype,
        'getSetup',
        ['business', 'admin', 'data_entry', 'officer'],
      ],
      [
        ReportsController.prototype,
        'listHistory',
        ['business', 'admin', 'data_entry', 'officer'],
      ],
      [
        ReportsController.prototype,
        'createDraft',
        ['business', 'admin', 'data_entry', 'officer'],
      ],
      [
        ReportsController.prototype,
        'saveStepDraft',
        ['business', 'admin', 'data_entry', 'officer'],
      ],
      [
        ReportsController.prototype,
        'completeStep',
        ['business', 'admin', 'data_entry', 'officer'],
      ],
      [
        ReportsController.prototype,
        'submitReport',
        ['business', 'admin', 'data_entry', 'officer'],
      ],
      [ReportsController.prototype, 'listReviewQueue', ['admin', 'officer']],
      [ReportsController.prototype, 'reviewReport', ['admin', 'officer']],
      [ReportsController.prototype, 'reopenReport', ['admin']],
      [UsersController.prototype, 'findAll', ['admin']],
      [UsersController.prototype, 'create', ['admin']],
      [UsersController.prototype, 'resendInvitation', ['admin']],
      [UsersController.prototype, 'disable', ['admin']],
      [PortalController.prototype, 'getBusiness', ['business']],
      [PortalController.prototype, 'confirmOnboarding', ['business']],
      [ProfileController.prototype, 'getProfile', undefined],
      [
        ProfileController.prototype,
        'updateProfile',
        ['admin', 'officer', 'data_entry', 'business'],
      ],
      [
        ProfileController.prototype,
        'changePassword',
        ['admin', 'officer', 'data_entry', 'business'],
      ],
      [AuthController.prototype, 'me', undefined],
    ] as const;

    for (const [controller, method, expected] of matrix) {
      expect(rolesFor(controller, method), `${method} roles`).toEqual(expected);
    }
  });

  it('keeps officer access unrestricted by zone for business reads', () => {
    expect(rolesFor(BusinessesController.prototype, 'findAll')).toContain(
      'officer',
    );
  });

  it('allows listed roles and rejects unlisted roles', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(['admin']),
    };
    const guard = new RolesGuard(reflector as never);
    const contextFor = (role: string) =>
      ({
        getHandler: () => ({}),
        getClass: () => ({}),
        switchToHttp: () => ({ getRequest: () => ({ user: { role } }) }),
      }) as never;

    expect(guard.canActivate(contextFor('admin'))).toBe(true);
    expect(() => guard.canActivate(contextFor('viewer'))).toThrow('Forbidden');
  });
});
