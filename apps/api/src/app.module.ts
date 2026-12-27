import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthController } from './auth/auth.controller.js';
import { AdminCatalogController, CatalogController } from './catalog/catalog.controller.js';
import { CatalogService } from './catalog/catalog.service.js';
import { dataSourceOptions } from './data-source.js';
import { Category } from './entities/category.entity.js';
import { Order } from './entities/order.entity.js';
import { Product } from './entities/product.entity.js';
import { User } from './entities/user.entity.js';
import { env } from './env.js';
import { AdminOrdersController, OrdersController } from './orders/orders.controller.js';
import { OrdersService } from './orders/orders.service.js';
import { SeedService } from './seed/seed.service.js';
import { UploadsController } from './uploads/uploads.controller.js';

@Module({
  imports: [
    TypeOrmModule.forRoot({ ...dataSourceOptions, retryAttempts: 20, retryDelay: 1000 }),
    TypeOrmModule.forFeature([User, Category, Product, Order]),
    JwtModule.register({ secret: env.jwtSecret, signOptions: { expiresIn: '7d' } }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 60 }]),
  ],
  controllers: [AuthController, CatalogController, AdminCatalogController, OrdersController, AdminOrdersController, UploadsController],
  providers: [CatalogService, OrdersService, SeedService],
})
export class AppModule {}
