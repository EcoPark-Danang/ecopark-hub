import { Inject, Injectable } from '@nestjs/common';

import type { BusinessDetail } from '@ecopark-hub/api-contract';

import type { Business, Prisma } from '@generated/prisma/client.js';
import {
  type AuditEventInput,
  AuditLogService,
} from '@infrastructure/audit/audit-log.service.js';
import { PrismaService } from '@infrastructure/prisma/prisma.service.js';
import { AccountTokensRepository } from '@modules/account-tokens/index.js';
import {
  type CycleChange,
  type CycleRejection,
  findCycleLockedYear,
  findCycleLockedYears,
  isAssignableCycleType,
  lockBusinessRow,
  resolveCycleChange,
} from '@shared/report-periods/cycle-change.js';

import {
  BUSINESS_AUDIT_ACTIONS,
  type BusinessInvitationFilter,
  type BusinessStatsStatus,
} from './businesses.constants.js';
import type { BusinessMutationRecord } from './dto/business-response.dto.js';
import type { BusinessesQueryDto } from './dto/businesses-query.dto.js';
import type { CreateBusinessDto } from './dto/create-business.dto.js';
import type { UpdateBusinessDto } from './dto/update-business.dto.js';

type BusinessBaseQuery = Pick<BusinessesQueryDto, 'search' | 'zoneId'>;

export type BusinessDetailActor = { id: number; role: string };

export type BusinessDetailRecord = BusinessDetail;

export type BusinessOverviewRecord = Prisma.BusinessGetPayload<{
  select: typeof businessOverviewSelect;
}> & { reportCycleLockedYear: number | null };

export type BusinessUpdateOutcome =
  | {
      status: 'updated';
      business: BusinessMutationRecord;
      reportCycleLockedYear: number | null;
    }
  | { status: 'not_found' }
  | { status: 'forbidden' }
  | CycleRejection;
export type BusinessCreateOutcome =
  | { status: 'created'; business: Business }
  | Extract<CycleRejection, { status: 'supplementary_cycle' }>;
export type BusinessDeleteOutcome =
  | { status: 'deleted'; id: number; deletedAt: Date }
  | { status: 'not_found' }
  | { status: 'blocked'; reason: 'linked_user' | 'has_reports' };

export type BusinessInvitationOutcome =
  | {
      status: 'sent';
      businessId: number;
      businessName: string;
      businessEmail: string;
      userId: number;
      userEmail: string;
      rawToken: string;
      expiresAt: Date;
    }
  | { status: 'not_found' }
  | { status: 'missing_email' }
  | { status: 'email_locked' };

const businessMutationSelect = {
  id: true,
  name: true,
  taxCode: true,
  email: true,
  phone: true,
  address: true,
  zoneId: true,
  operatingStatus: true,
  isFdi: true,
  reportCycleTypeId: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.BusinessSelect;

const businessDetailSelect = {
  id: true,
  name: true,
  taxCode: true,
  email: true,
  phone: true,
  address: true,
  operatingStatus: true,
  isFdi: true,
  reportCycleTypeId: true,
  zone: { select: { id: true, name: true } },
} satisfies Prisma.BusinessSelect;

const businessPageInclude = {
  zone: true,
  user: {
    include: {
      accountTokens: {
        where: { purpose: 'activation', consumedAt: null, revokedAt: null },
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
    },
  },
} satisfies Prisma.BusinessInclude;

const businessOverviewSelect = {
  id: true,
  name: true,
  taxCode: true,
  email: true,
  phone: true,
  address: true,
  zone: { select: { id: true, name: true } },
  operatingStatus: true,
  isFdi: true,
  reportCycleTypeId: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: {
      status: true,
      createdAt: true,
      onboardedAt: true,
      accountTokens: {
        where: { purpose: 'activation', consumedAt: null, revokedAt: null },
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: { expiresAt: true },
      },
    },
  },
} satisfies Prisma.BusinessSelect;

@Injectable()
export class BusinessesRepository {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditLogService) private readonly audit: AuditLogService,
    @Inject(AccountTokensRepository)
    private readonly accountTokens: AccountTokensRepository,
  ) {}

  findByTaxCode(taxCode: string) {
    return this.prisma.business.findFirst({
      where: {
        taxCode: { equals: taxCode, mode: 'insensitive' },
        deletedAt: null,
      },
      select: { id: true },
    });
  }

  async findDetail(
    businessId: number,
    actor: BusinessDetailActor,
    now = new Date(Date.now()),
  ): Promise<BusinessDetailRecord | null> {
    const where: Prisma.BusinessWhereInput = {
      id: businessId,
      deletedAt: null,
    };
    if (actor.role === 'business') {
      where.user = { is: { id: actor.id } };
    }

    const business = await this.prisma.business.findFirst({
      where,
      select: businessDetailSelect,
    });
    if (!business) return null;

    return {
      ...business,
      reportCycleLockedYear: await findCycleLockedYear(
        this.prisma,
        businessId,
        now,
      ),
    };
  }

  async findOverview(
    businessId: number,
    actor: BusinessDetailActor,
    now = new Date(Date.now()),
  ): Promise<BusinessOverviewRecord | null> {
    if (actor.role === 'business') return null;

    const business = await this.prisma.business.findFirst({
      where: { id: businessId, deletedAt: null },
      select: businessOverviewSelect,
    });
    if (!business) return null;

    return {
      ...business,
      reportCycleLockedYear: await findCycleLockedYear(
        this.prisma,
        businessId,
        now,
      ),
    };
  }

  createWithAudit(
    input: CreateBusinessDto,
    actorId: number,
    event: AuditEventInput,
  ): Promise<BusinessCreateOutcome> {
    return this.prisma.$transaction(async (transaction) => {
      if (
        !(await isAssignableCycleType(transaction, input.reportCycleTypeId))
      ) {
        return { status: 'supplementary_cycle' };
      }
      const business = await transaction.business.create({
        data: {
          name: input.name,
          taxCode: input.taxCode,
          email: input.email,
          phone: input.phone,
          address: input.address,
          zoneId: input.zoneId,
          operatingStatus: input.operatingStatus,
          ...(input.isFdi === undefined ? {} : { isFdi: input.isFdi }),
          ...(input.reportCycleTypeId === undefined
            ? {}
            : { reportCycleTypeId: input.reportCycleTypeId }),
          createdById: actorId,
          updatedById: actorId,
        },
      });
      await this.audit.recordInTransaction(transaction, {
        ...event,
        entityId: business.id,
      });
      return { status: 'created', business };
    });
  }

  updateWithAudit(
    id: number,
    input: UpdateBusinessDto,
    actorId: number,
    options: { requireNoUser: boolean; now: Date },
    event: AuditEventInput,
  ): Promise<BusinessUpdateOutcome> {
    return this.prisma.$transaction(async (transaction) => {
      let cycleChange: CycleChange | null = null;
      if (input.reportCycleTypeId !== undefined) {
        await lockBusinessRow(transaction, id);
        const existing = await transaction.business.findFirst({
          where: { id, deletedAt: null },
          select: { reportCycleTypeId: true, user: { select: { id: true } } },
        });
        if (!existing) return { status: 'not_found' };
        if (options.requireNoUser && existing.user) {
          return { status: 'forbidden' };
        }
        const resolved = await resolveCycleChange(transaction, {
          businessId: id,
          current: existing.reportCycleTypeId,
          next: input.reportCycleTypeId,
          now: options.now,
        });
        if (resolved.status !== 'resolved') return resolved;
        cycleChange = resolved.change;
      }

      const where: Prisma.BusinessWhereInput = { id, deletedAt: null };
      if (options.requireNoUser) where.user = { is: null };
      const result = await transaction.business.updateMany({
        where,
        data: {
          updatedById: actorId,
          ...(input.name === undefined ? {} : { name: input.name }),
          ...(input.email === undefined ? {} : { email: input.email }),
          ...(input.phone === undefined ? {} : { phone: input.phone }),
          ...(input.address === undefined ? {} : { address: input.address }),
          ...(input.operatingStatus === undefined
            ? {}
            : { operatingStatus: input.operatingStatus }),
          ...(input.isFdi === undefined ? {} : { isFdi: input.isFdi }),
          ...(input.reportCycleTypeId === undefined
            ? {}
            : { reportCycleTypeId: input.reportCycleTypeId }),
        },
      });
      if (result.count === 0) {
        const existing = await transaction.business.findFirst({
          where: { id, deletedAt: null },
          select: { id: true },
        });
        return existing ? { status: 'forbidden' } : { status: 'not_found' };
      }
      const business = await transaction.business.findUniqueOrThrow({
        where: { id },
        select: businessMutationSelect,
      });
      await this.audit.recordInTransaction(transaction, {
        ...event,
        entityId: id,
        metadata: {
          ...(event.metadata ?? {}),
          changedFields: Object.keys(input),
        },
      });
      if (cycleChange) {
        await this.audit.recordInTransaction(transaction, {
          actorId: event.actorId,
          action: BUSINESS_AUDIT_ACTIONS.cycleChanged,
          entityType: 'business',
          entityId: id,
          metadata: cycleChange,
        });
      }
      const reportCycleLockedYear = await findCycleLockedYear(
        transaction,
        id,
        options.now,
      );
      return { status: 'updated', business, reportCycleLockedYear };
    });
  }

  softDeleteWithAudit(
    id: number,
    actorId: number,
    event: AuditEventInput,
  ): Promise<BusinessDeleteOutcome> {
    return this.prisma.$transaction(async (transaction) => {
      const deletedAt = new Date();
      const result = await transaction.business.updateMany({
        where: {
          id,
          deletedAt: null,
          user: { is: null },
          reports: { none: {} },
        },
        data: { deletedAt, updatedById: actorId },
      });
      if (result.count === 0) {
        const existing = await transaction.business.findFirst({
          where: { id, deletedAt: null },
          select: {
            user: { select: { id: true } },
            _count: { select: { reports: true } },
          },
        });
        if (!existing) return { status: 'not_found' };
        return existing.user
          ? { status: 'blocked', reason: 'linked_user' }
          : { status: 'blocked', reason: 'has_reports' };
      }
      await this.audit.recordInTransaction(transaction, {
        ...event,
        entityId: id,
      });
      return { status: 'deleted', id, deletedAt };
    });
  }

  inviteWithAudit(input: {
    businessId: number;
    actorId: number;
    rawToken: string;
    tokenHash: string;
    expiresAt: Date;
    event: AuditEventInput;
    /** Saved on the business and its not-yet-activated account first. */
    email?: string;
  }): Promise<BusinessInvitationOutcome> {
    return this.prisma.$transaction(async (transaction) => {
      const business = await transaction.business.findFirst({
        where: { id: input.businessId, deletedAt: null },
        include: { user: true },
      });

      if (!business) return { status: 'not_found' };
      // An activated account manages its own email through onboarding.
      if (input.email && business.user && business.user.status !== 'invited') {
        return { status: 'email_locked' };
      }
      const email = input.email ?? business.email;
      if (!email) return { status: 'missing_email' };

      const emailChanged =
        email.toLowerCase() !== business.email?.toLowerCase();
      if (emailChanged) {
        await transaction.business.update({
          where: { id: business.id },
          data: { email, updatedById: input.actorId },
        });
      }
      const user = business.user
        ? !emailChanged
          ? business.user
          : await transaction.user.update({
              where: { id: business.user.id },
              data: { email },
            })
        : await transaction.user.create({
            data: {
              email,
              fullName: business.name,
              role: 'business',
              status: 'invited',
              businessId: business.id,
            },
          });

      await this.accountTokens.issueInTransaction(
        transaction,
        user.id,
        'activation',
        input.tokenHash,
        input.expiresAt,
        input.actorId,
      );
      await this.audit.recordInTransaction(transaction, {
        ...input.event,
        entityId: business.id,
        metadata: { userId: user.id, emailChanged },
      });

      return {
        status: 'sent',
        businessId: business.id,
        businessName: business.name,
        businessEmail: email,
        userId: user.id,
        userEmail: user.email,
        rawToken: input.rawToken,
        expiresAt: input.expiresAt,
      };
    });
  }

  private buildBaseWhere(query: BusinessBaseQuery): Prisma.BusinessWhereInput {
    const where: Prisma.BusinessWhereInput = { deletedAt: null };
    if (query.zoneId) where.zoneId = query.zoneId;
    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { taxCode: { contains: query.search } },
        { email: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    return where;
  }

  private buildStatusWhere(
    status: BusinessInvitationFilter | undefined,
    now: Date,
  ): Prisma.BusinessWhereInput | null {
    switch (status) {
      case undefined:
      case 'all':
        return null;
      case 'uninvited':
        return { user: { is: null } };
      case 'pending':
        return { user: { is: { status: 'invited' } } };
      case 'invited':
        return {
          user: {
            is: {
              status: 'invited',
              accountTokens: {
                some: {
                  purpose: 'activation',
                  consumedAt: null,
                  revokedAt: null,
                  expiresAt: { gt: now },
                },
              },
            },
          },
        };
      case 'expired':
        return {
          user: {
            is: {
              status: 'invited',
              accountTokens: {
                none: {
                  purpose: 'activation',
                  consumedAt: null,
                  revokedAt: null,
                  expiresAt: { gt: now },
                },
              },
            },
          },
        };
      case 'activated':
        return { user: { is: { status: 'active' } } };
      case 'active':
        return { user: { is: { status: 'active', onboardedAt: null } } };
      case 'onboarded':
        return {
          user: { is: { status: 'active', onboardedAt: { not: null } } },
        };
      case 'disabled':
        return { user: { is: { status: 'disabled' } } };
    }
  }

  private buildWhere(
    query: BusinessesQueryDto,
    now: Date,
  ): Prisma.BusinessWhereInput {
    const base = this.buildBaseWhere(query);
    const status = this.buildStatusWhere(query.status, now);
    return status ? { AND: [base, status] } : base;
  }

  findPage(query: BusinessesQueryDto, now: Date, skip: number, take: number) {
    return this.prisma.business.findMany({
      where: this.buildWhere(query, now),
      skip,
      take,
      include: businessPageInclude,
      orderBy: { createdAt: 'desc' },
    });
  }

  /** `reportCycleLockedYear` of a page of businesses, in one query. */
  findCycleLockedYears(businessIds: readonly number[], now: Date) {
    return findCycleLockedYears(this.prisma, businessIds, now);
  }

  countFiltered(query: BusinessesQueryDto, now: Date) {
    return this.prisma.business.count({ where: this.buildWhere(query, now) });
  }

  countBase(query: BusinessBaseQuery) {
    return this.prisma.business.count({ where: this.buildBaseWhere(query) });
  }

  countByStatus(
    query: BusinessBaseQuery,
    status: BusinessStatsStatus,
    now: Date,
  ) {
    const statusWhere = this.buildStatusWhere(status, now);
    return this.prisma.business.count({
      where: statusWhere
        ? { AND: [this.buildBaseWhere(query), statusWhere] }
        : this.buildBaseWhere(query),
    });
  }
}
