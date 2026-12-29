import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../auth/auth.guard.js';
import { PostDto } from './posts.dto.js';
import { PostsService } from './posts.service.js';

@Controller('posts')
export class PostsController {
  constructor(private readonly posts: PostsService) {}

  @Get() list() {
    return this.posts.published();
  }

  @Get(':slug') one(@Param('slug') slug: string) {
    return this.posts.bySlug(slug);
  }
}

@Controller('admin/posts')
@UseGuards(AdminGuard)
export class AdminPostsController {
  constructor(private readonly posts: PostsService) {}

  @Get() list() {
    return this.posts.listAll();
  }

  @Get(':id') one(@Param('id', ParseUUIDPipe) id: string) {
    return this.posts.byId(id);
  }

  @Post() create(@Body() dto: PostDto) {
    return this.posts.create(dto);
  }

  @Put(':id') update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: PostDto) {
    return this.posts.update(id, dto);
  }

  @Delete(':id') @HttpCode(204) remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.posts.remove(id);
  }
}
