# API Module Template

Use this template when adding a feature module. The example feature is
`widgets`; replace it with your feature name everywhere.

## 1. Create the folders

```text
modules/widgets/
├── dto/
├── widgets.controller.ts
├── widgets.service.ts
├── widgets.repository.ts
├── widgets.mapper.ts
├── widgets.module.ts
├── widgets.controller.spec.ts
├── widgets.service.spec.ts
└── index.ts
```

## 2. Define DTOs with Zod

`modules/widgets/dto/create-widget.dto.ts`:

```ts
import { z } from 'zod';

export const createWidgetSchema = z.object({
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().max(1000).optional(),
});

export type CreateWidgetDto = z.infer<typeof createWidgetSchema>;
```

`modules/widgets/dto/widget-query.dto.ts`:

```ts
import { offsetPaginationQuerySchema } from '@shared/pagination/pagination-query.dto.js';
import { z } from 'zod';

export const widgetQuerySchema = offsetPaginationQuerySchema.extend({
  search: z.string().trim().optional(),
});

export type WidgetQuery = z.infer<typeof widgetQuerySchema>;
```

`modules/widgets/dto/widget-response.dto.ts`:

```ts
export type WidgetResponseDto = {
  id: number;
  name: string;
  description: string | null;
};
```

## 3. Write the repository

`modules/widgets/widgets.repository.ts`:

```ts
import type { Prisma } from '@generated/prisma/client.js';
import { PrismaService } from '@infrastructure/prisma/prisma.service.js';
import { Injectable } from '@nestjs/common';

const widgetSelect = {
  id: true,
  name: true,
  description: true,
} satisfies Prisma.WidgetSelect;

@Injectable()
export class WidgetsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findMany(args: Prisma.WidgetFindManyArgs) {
    return this.prisma.widget.findMany({ ...args, select: widgetSelect });
  }

  count(args: Prisma.WidgetCountArgs) {
    return this.prisma.widget.count(args);
  }

  findById(id: number) {
    return this.prisma.widget.findUnique({
      where: { id },
      select: widgetSelect,
    });
  }
}
```

## 4. Write the service

`modules/widgets/widgets.service.ts`:

```ts
import type { CreateWidgetDto } from './dto/create-widget.dto.js';
import type { WidgetQuery } from './dto/widget-query.dto.js';
import { WidgetMapper } from './widgets.mapper.js';
import { WidgetsRepository } from './widgets.repository.js';
import { Injectable } from '@nestjs/common';
import { buildOffsetPaginationMeta } from '@shared/pagination/pagination.helpers.js';

@Injectable()
export class WidgetsService {
  constructor(
    private readonly repository: WidgetsRepository,
    private readonly mapper: WidgetMapper,
  ) {}

  async findAll(query: WidgetQuery) {
    const where = query.search
      ? { name: { contains: query.search, mode: 'insensitive' as const } }
      : undefined;
    const [widgets, total] = await Promise.all([
      this.repository.findMany({
        where,
        orderBy: { id: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.repository.count({ where }),
    ]);

    return {
      items: widgets.map((widget) => this.mapper.toResponse(widget)),
      pagination: buildOffsetPaginationMeta(total, query),
    };
  }

  async findById(id: number) {
    const widget = await this.repository.findById(id);
    return widget ? this.mapper.toResponse(widget) : null;
  }

  create(_dto: CreateWidgetDto): never {
    throw new Error('Implement the create flow when the feature is ready.');
  }
}
```

## 5. Write the mapper

`modules/widgets/widgets.mapper.ts`:

```ts
import type { WidgetResponseDto } from './dto/widget-response.dto.js';
import { Injectable } from '@nestjs/common';

type WidgetRecord = {
  id: number;
  name: string;
  description: string | null;
};

@Injectable()
export class WidgetMapper {
  toResponse(record: WidgetRecord): WidgetResponseDto {
    return {
      id: record.id,
      name: record.name,
      description: record.description,
    };
  }
}
```

## 6. Write the controller

`modules/widgets/widgets.controller.ts`:

```ts
import { widgetQuerySchema } from './dto/widget-query.dto.js';
import type { WidgetQuery } from './dto/widget-query.dto.js';
import { WidgetsService } from './widgets.service.js';
import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { envelope } from '@shared/dto/api-response.js';

@ApiTags('widgets')
@Controller('widgets')
export class WidgetsController {
  constructor(private readonly widgets: WidgetsService) {}

  @Get()
  @ApiOperation({ summary: 'List widgets' })
  @ApiOkResponse({ description: 'Paginated widgets.' })
  async findAll(@Query({ schema: widgetQuerySchema }) query: WidgetQuery) {
    const result = await this.widgets.findAll(query);

    return envelope(result.items, { pagination: result.pagination });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a widget' })
  async findById(@Param('id') id: string) {
    return envelope(await this.widgets.findById(Number(id)));
  }
}
```

## 7. Write the module

`modules/widgets/widgets.module.ts`:

```ts
import { WidgetsController } from './widgets.controller.js';
import { WidgetMapper } from './widgets.mapper.js';
import { WidgetsRepository } from './widgets.repository.js';
import { WidgetsService } from './widgets.service.js';
import { Module } from '@nestjs/common';

@Module({
  controllers: [WidgetsController],
  providers: [WidgetsService, WidgetsRepository, WidgetMapper],
  exports: [WidgetsService],
})
export class WidgetsModule {}
```

## 8. Publish the module API

`modules/widgets/index.ts`:

```ts
export { WidgetsModule } from './widgets.module.js';
export { WidgetsService } from './widgets.service.js';
export type { WidgetResponseDto } from './dto/widget-response.dto.js';
```

Import from another module only through this file:

```ts
import { WidgetsService } from '@modules/widgets/index.js';
```

## 9. Register the module

Add it to `apps/api/src/app.module.ts`:

```ts
import { WidgetsModule } from '@modules/widgets/index.js';

@Module({
  imports: [WidgetsModule],
})
export class AppModule {}
```

## 10. Add tests

- Unit test the service with a mocked repository.
- Unit test the mapper with a representative record.
- Add an e2e test for the endpoint and its envelope.
- For paginated endpoints, follow [pagination.md](pagination.md) and test the
  first, middle, last, and empty pages.
