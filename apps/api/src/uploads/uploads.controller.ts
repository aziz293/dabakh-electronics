import { BadRequestException, Controller, Post, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { AdminGuard } from '../auth/auth.guard.js';
import { env } from '../env.js';
import { preparePhoto } from './photo.js';

@Controller('admin/uploads')
@UseGuards(AdminGuard)
export class UploadsController {
  @Post()
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 20 * 1024 * 1024, files: 1 } }))
  async upload(@UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('Choisissez une photo.');
    const photo = await preparePhoto(file.buffer);
    const name = `${randomUUID()}.jpg`;
    await mkdir(env.uploadDir, { recursive: true });
    await writeFile(join(env.uploadDir, name), photo);
    return { url: `/api/uploads/${name}` };
  }
}
