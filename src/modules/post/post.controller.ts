import { PaginationResponse } from "@common/@types/index.js";
import {
  ApiPaginatedResponse,
  GenericController,
  LoggedInUser,
  SwaggerResponse,
  UUIDParam,
} from "@common/decorators/index.js";
import { CursorPaginationDto } from "@common/dtos/index.js";
import { User } from "@entities";
import { Comment, Post as PostEntity } from "@entities";
import { CommentPolicy, PostPolicy } from "@lib/authorization/index.js";
import { Can } from "@nestjs/authorization";
import { Body, Delete, Get, Param, Patch, Post, Query } from "@nestjs/common";
import { Observable } from "rxjs";

import { CreateCommentDto, CreatePostDto, EditPostDto, SearchPostsDto } from "./dtos/index.js";
import { PostService } from "./post.service.js";

const POST_NOT_FOUND = "Post doesn't exist.";

@GenericController("posts")
export class PostController {
  constructor(private readonly postService: PostService) {}

  @Get()
  @Can.Anyone()
  @ApiPaginatedResponse(PostEntity)
  findAll(@Query() dto: CursorPaginationDto): Observable<PaginationResponse<PostEntity>> {
    return this.postService.findAll(dto);
  }

  @Get("search")
  @Can.Anyone()
  @ApiPaginatedResponse(PostEntity)
  search(@Query() dto: SearchPostsDto): Observable<PaginationResponse<PostEntity>> {
    return this.postService.search(dto);
  }

  @Get(":slug")
  @Can.Anyone()
  @SwaggerResponse({
    notFound: POST_NOT_FOUND,
    operation: "Post fetch",
    params: ["slug"],
  })
  getById(@Param("slug") slug: string): Observable<PostEntity> {
    return this.postService.findOne(slug);
  }

  @Get(":slug/comments")
  @Can.Anyone()
  @SwaggerResponse({
    notFound: POST_NOT_FOUND,
    operation: "Post comment fetch",
    params: ["slug"],
  })
  findComments(@Param("slug") slug: string): Observable<Comment[]> {
    return this.postService.findComments(slug);
  }

  @Post()
  @SwaggerResponse({ operation: "create post" })
  @Can(PostPolicy, "create")
  create(@Body() dto: CreatePostDto, @LoggedInUser() author: User) {
    return this.postService.create(dto, author);
  }

  @Patch(":slug")
  @SwaggerResponse({
    notFound: POST_NOT_FOUND,
    operation: "Post update",
    params: ["slug"],
  })
  @Can.Anyone()
  update(
    @Param("slug") slug: string,
    @Body() dto: EditPostDto,
    @LoggedInUser() user: User,
  ): Observable<PostEntity> {
    return this.postService.update(slug, dto, user);
  }

  @Delete(":slug")
  @SwaggerResponse({
    notFound: POST_NOT_FOUND,
    operation: "Post delete",
    params: ["slug"],
  })
  @Can.Anyone()
  remove(@Param("slug") slug: string, @LoggedInUser() user: User): Observable<PostEntity> {
    return this.postService.remove(slug, user);
  }

  @Post(":slug/comments")
  @SwaggerResponse({
    notFound: POST_NOT_FOUND,
    operation: "Post comment create",
    params: ["slug"],
  })
  @Can(CommentPolicy, "create")
  createComment(
    @LoggedInUser("id") user: number,
    @Param("slug")
    slug: string,
    @Body()
    commentData: CreateCommentDto,
  ): Observable<PostEntity> {
    return this.postService.addComment(user, slug, commentData);
  }

  @Patch(":slug/comments/:commentIdx")
  @SwaggerResponse({
    notFound: POST_NOT_FOUND,
    operation: "Post comment edit",
    params: ["slug", "commentIdx"],
  })
  @Can.Anyone()
  editComment(
    @Param("slug") slug: string,
    @UUIDParam("commentIdx")
    commentIndex: string,
    @Body()
    commentData: CreateCommentDto,
    @LoggedInUser() user: User,
  ) {
    return this.postService.editComment(slug, commentIndex, commentData, user);
  }

  @Delete(":slug/comments/:commentIdx")
  @SwaggerResponse({
    notFound: POST_NOT_FOUND,
    operation: "Post comment delete",
    params: ["slug", "commentIdx"],
  })
  @Can.Anyone()
  deleteComment(
    @Param("slug") slug: string,
    @UUIDParam("commentIdx") commentIndex: string,
    @LoggedInUser() user: User,
  ) {
    return this.postService.deleteComment(slug, commentIndex, user);
  }

  @Post(":slug/favorite")
  @Can.Anyone()
  @SwaggerResponse({
    notFound: POST_NOT_FOUND,
    operation: "Post favorite",
    params: ["slug"],
  })
  favorite(@LoggedInUser("id") userId: number, @UUIDParam("slug") slug: string) {
    return this.postService.favorite(userId, slug);
  }

  @Delete(":slug/favorite")
  @Can.Anyone()
  @SwaggerResponse({
    notFound: POST_NOT_FOUND,
    operation: "Post unfavorite",
    params: ["slug"],
  })
  unFavorite(@LoggedInUser("id") userId: number, @Param("slug") slug: string) {
    return this.postService.unFavorite(userId, slug);
  }
}
