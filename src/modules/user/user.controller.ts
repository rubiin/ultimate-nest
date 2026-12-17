import type { File } from "@common/@types/index.js";
import { PaginationResponse } from "@common/@types/index.js";
import { Roles } from "@common/@types/index.js";
import {
  ApiFile,
  ApiPaginatedResponse,
  GenericController,
  LoggedInUser,
  Public,
  SwaggerResponse,
  UUIDParam,
} from "@common/decorators/index.js";
import { CursorPaginationDto } from "@common/dtos/index.js";
import { fileValidatorPipe } from "@common/misc/index.js";
import { User } from "@entities";
import { UserPolicy } from "@lib/authorization/index.js";
import { Can } from "@nestjs/authorization";
import { Body, Delete, Get, Put as Patch, Post, Query, UploadedFile } from "@nestjs/common";
import { Resilience } from "@nestjs/resilience";
import { Observable } from "rxjs";

import { CreateUserDto, EditUserDto, ReferUserDto, UserRegistrationDto } from "./dtos/index.js";
import { UserService } from "./user.service.js";

const USER_NOT_FOUND = "User does not exist.";
const EMAIL_ALREADY_REGISTERED = "User already registered with email.";

@GenericController("users")
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post("refer")
  @Can.Anyone()
  @SwaggerResponse({
    badRequest: EMAIL_ALREADY_REGISTERED,
    operation: "User Refer",
  })
  referUser(@Body() dto: ReferUserDto, @LoggedInUser() user: User) {
    return this.userService.referUser(dto, user);
  }

  @ApiPaginatedResponse(User)
  @Get()
  @Can(UserPolicy, "read")
  findAll(@Query() PaginationDto: CursorPaginationDto): Observable<PaginationResponse<User>> {
    return this.userService.findAll(PaginationDto);
  }

  @Public()
  @Can.Anyone()
  @Post("register")
  @SwaggerResponse({
    badRequest: EMAIL_ALREADY_REGISTERED,
    operation: "Create user",
  })
  // No `@Retry()`: this writes a user and an OTP, so a second attempt inside one
  // request would duplicate rows. The timeout and breaker still apply, which is
  // what matters here - a stalled upload must not hold the request open.
  @Resilience("cloudinary")
  @ApiFile({ fieldName: "avatar", required: true }) // fix this
  publicRegistration(
    @Body() dto: UserRegistrationDto,
    @UploadedFile(fileValidatorPipe({}))
    image: File,
  ): Observable<User> {
    return this.userService.create({
      ...dto,
      files: image,
      roles: [Roles.AUTHOR],
    });
  }

  @Get(":idx")
  @SwaggerResponse({
    notFound: USER_NOT_FOUND,
    operation: "User fetch",
    params: ["idx"],
  })
  @Can(UserPolicy, "read")
  findOne(@UUIDParam("idx") index: string): Observable<User> {
    return this.userService.findOne(index);
  }

  @Post()
  @SwaggerResponse({
    badRequest: EMAIL_ALREADY_REGISTERED,
    operation: "User create",
  })
  @Can(UserPolicy, "create")
  @Resilience("cloudinary")
  @ApiFile({ fieldName: "avatar", required: true })
  create(
    @Body() dto: CreateUserDto,
    @UploadedFile(fileValidatorPipe({}))
    image: File,
  ): Observable<User> {
    return this.userService.create({ ...dto, files: image });
  }

  @Patch(":idx")
  @SwaggerResponse({
    notFound: USER_NOT_FOUND,
    operation: "User edit",
    params: ["idx"],
  })
  @Can.Anyone()
  @Resilience("cloudinary")
  update(
    @UUIDParam("idx") index: string,
    @Body()
    dto: EditUserDto,
    @LoggedInUser() user: User,
    @UploadedFile(fileValidatorPipe({ required: false }))
    image?: File,
  ): Observable<User> {
    return this.userService.update(index, dto, user, image);
  }

  @Delete(":idx")
  @SwaggerResponse({
    notFound: USER_NOT_FOUND,
    operation: "User delete",
    params: ["idx"],
  })
  @Can(UserPolicy, "delete")
  remove(@UUIDParam("idx") index: string): Observable<User> {
    return this.userService.remove(index);
  }
}
