import { BadRequestException, Controller, Post, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { AdminGuard } from '../auth/auth.guard.js';
import { env } from '../env.js';

@Controller('admin/uploads')
@UseGuards(AdminGuard)
export class UploadsController {
  @Post()
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024, files: 1 } }))
  async upload(@UploadedFile() file?: Express.Multer.File) {
    const extension = file && imageExtension(file.buffer);
    if (!extension) throw new BadRequestException('Envoyez une image JPG, PNG ou WebP.');
    const name = `${randomUUID()}.${extension}`;
    await mkdir(env.uploadDir, { recursive: true });
    await writeFile(join(env.uploadDir, name), file.buffer);
    return { url: `/api/uploads/${name}` };
  }
}

/** Le type vient du contenu du fichier, jamais de son nom. */
function imageExtension(data: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (data.toString('latin1', 0, 4) === 'RIFF' && data.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}
