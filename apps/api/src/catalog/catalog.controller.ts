import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../auth/auth.guard.js';
import { IdsQueryDto, ProductDto, ProductQueryDto } from './catalog.dto.js';
import { CatalogService } from './catalog.service.js';

@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('categories') categories() {
    return this.catalog.listCategories();
  }

  @Get('products') search(@Query() query: ProductQueryDto) {
    return this.catalog.search(query);
  }

  @Get('products/best') best() {
    return this.catalog.best();
  }

  /** Prix et stocks à jour des articles du panier. */
  @Get('products/by-ids') byIds(@Query() { ids }: IdsQueryDto) {
    return this.catalog.byIds(ids);
  }

  @Get('products/:slug') bySlug(@Param('slug') slug: string) {
    return this.catalog.bySlug(slug);
  }
}

@Controller('admin/products')
@UseGuards(AdminGuard)
export class AdminCatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get() list() {
    return this.catalog.listAll();
  }

  @Get(':id') one(@Param('id', ParseUUIDPipe) id: string) {
    return this.catalog.byId(id);
  }

  @Post() create(@Body() dto: ProductDto) {
    return this.catalog.create(dto);
  }

  @Put(':id') update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ProductDto) {
    return this.catalog.update(id, dto);
  }

  @Delete(':id') @HttpCode(204) remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.catalog.remove(id);
  }
}
