import {
  CreateEntityType,
  Crud,
  PaginationRequest,
  PaginationResponse,
  UpdateEntityType,
} from "@common/@types/index.js";
import { BaseEntity } from "@common/database/index.js";
import { ApiPaginatedResponse, LoggedInUser, SwaggerResponse } from "@common/decorators/index.js";
import { AppUtils } from "@common/helpers/index.js";
import { User } from "@entities";
import { Can } from "@nestjs/authorization";
import { ArgumentMetadata, Type } from "@nestjs/common";
import {
  Body,
  Delete,
  Get,
  Injectable,
  Param,
  Patch,
  Post,
  Query,
  UsePipes,
  ValidationPipe,
} from "@nestjs/common";
import { Observable } from "rxjs";

import { BaseService } from "./crud.service.js";

@Injectable()
export class AbstractValidationPipe extends ValidationPipe {
  constructor(
    private readonly targetTypes: {
      body?: Type<any>;
      query?: Type<any>;
      param?: Type<any>;
      custom?: Type<any>;
    },
  ) {
    super(AppUtils.validationPipeOptions());
  }

  async transform(value: any, metadata: ArgumentMetadata) {
    const targetType = this.targetTypes[metadata.type] as Type<any>;

    // An unregistered argument kind resolves to `undefined`, so the guard has to accept it.
    // Overwriting `metatype` with `undefined` skipped validation entirely.
    if (!targetType) return super.transform(value, metadata);

    return super.transform(value, { ...metadata, metatype: targetType });
  }
}

/**
 * Factory function that creates a controller class that implements the Crud interface
 * @param queryDto - The query dto type
 * @param createDto - The create dto type
 * @param updateDto - The update dto type
 * @returns A controller class that implements the Crud interface
 */
export function ControllerFactory<
  T extends BaseEntity,
  Q extends PaginationRequest,
  C extends CreateEntityType<T>,
  U extends UpdateEntityType<T>,
>(queryDto: Type<Q>, createDto: Type<C>, updateDto: Type<U>): Type<Crud<T, Q, C, U>> {
  const createPipe = new AbstractValidationPipe({
    body: createDto,
  });
  const updatePipe = new AbstractValidationPipe({
    body: updateDto,
  });

  const queryPipe = new AbstractValidationPipe({ query: queryDto });

  class CrudController<
    T extends BaseEntity,
    Q extends PaginationRequest,
    C extends CreateEntityType<T>,
    U extends UpdateEntityType<T>,
  > implements Crud<T, Q, C, U> {
    protected service!: BaseService<T, Q, C, U>;

    @Get(":idx")
    @Can.Anyone()
    @SwaggerResponse({
      notFound: "Item does not exist.",
      operation: "Find item",
      params: ["idx"],
    })
    findOne(@Param("idx") index: string): Observable<T> {
      return this.service.findOne(index);
    }

    @ApiPaginatedResponse(updateDto)
    @UsePipes(queryPipe)
    @Get()
    @Can.Anyone()
    findAll(@Query() query: Q): Observable<PaginationResponse<T>> {
      return this.service.findAll(query);
    }

    @SwaggerResponse({
      badRequest: "Item already exists.",
      body: createDto,
      operation: "Create item",
      response: updateDto,
    })
    @UsePipes(createPipe)
    @Post()
    @Can.Anyone()
    create(@Body() body: C, @LoggedInUser() user?: User): Observable<T> {
      return this.service.create(body, user);
    }

    @SwaggerResponse({
      notFound: "Item does not exist.",
      body: updateDto,
      operation: "Item update",
      params: ["idx"],
      response: updateDto,
    })
    @UsePipes(updatePipe)
    @Patch(":idx")
    @Can.Anyone()
    update(@Param("idx") index: string, @Body() body: U): Observable<T> {
      return this.service.update(index, body);
    }

    @SwaggerResponse({
      notFound: "Item does not exist.",
      operation: "Item delete",
      params: ["idx"],
      response: updateDto,
    })
    @Delete(":idx")
    @Can.Anyone()
    remove(@Param("idx") index: string): Observable<T> {
      return this.service.remove(index);
    }
  }

  return CrudController;
}
