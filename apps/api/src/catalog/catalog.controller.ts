import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../auth/auth.guard.js';
import { AvailabilityDto, IdsQueryDto, ProductDto, ProductQueryDto } from './catalog.dto.js';
import { PdfHeaders, pdfFile } from '../pdf/response.js';
import { SPEC_TEMPLATES } from './spec-sheets.js';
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

  /** Prix et disponibilité à jour des articles du panier. */
  @Get('products/by-ids') byIds(@Query() { ids }: IdsQueryDto) {
    return this.catalog.byIds(ids);
  }

  @Get('spec-templates') templates() {
    return SPEC_TEMPLATES;
  }

  @Get('products/:slug/fiche.pdf') @PdfHeaders() async sheet(@Param('slug') slug: string) {
    const { name, data } = await this.catalog.sheetPdf(slug);
    return pdfFile(name, data);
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

  @Patch(':id/availability') setAvailable(@Param('id', ParseUUIDPipe) id: string, @Body() { available }: AvailabilityDto) {
    return this.catalog.setAvailable(id, available);
  }

  @Delete(':id') @HttpCode(204) remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.catalog.remove(id);
  }
}
