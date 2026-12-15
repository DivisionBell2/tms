import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { join } from "node:path";
import { PrismaService } from "../prisma/prisma.service";
import type { FileGetMetaRequestDto, FileMetaDto, FileUploadRequestDto, FileDeleteRequestDto, FileDeleteManyRequestDto } from "@tms/contracts";
import { mkdir, rm, unlink, writeFile } from "node:fs/promises";
import { resolveStorageDir } from "../storage-path";

const STORAGE_DIR = resolveStorageDir();

@Injectable()
export class FilesService {
    private readonly logger = new Logger(FilesService.name);

    constructor(private readonly prisma: PrismaService) { }

    private toMeta(row: {
        id: string;
        ownerId: string;
        filename: string
        mime: string;
        size: number;
        createdAt: Date;
    }): FileMetaDto {
        return {
            id: row.id,
            ownerId: row.ownerId,
            filename: row.filename,
            mime: row.mime,
            size: row.size,
            createdAt: row.createdAt.toISOString()
        }
    }

    async upload(dto: FileUploadRequestDto): Promise<FileMetaDto> {
        await mkdir(STORAGE_DIR, { recursive: true });
        const buffer = Buffer.from(dto.dataBase64, 'base64');
        const row = await this.prisma.file.create({
            data: {
                ownerId: dto.ownerId,
                filename: dto.filename,
                mime: dto.mime,
                size: buffer.length,
                path: ''
            }
        });
        const filename = row.id;
        const fullPath = join(STORAGE_DIR, filename);
        await writeFile(fullPath, buffer);
        const updated = await this.prisma.file.update({
            where: { id: row.id },
            data: { path: filename }
        });

        return this.toMeta(updated);
    }

    async getMeta(dto: FileGetMetaRequestDto): Promise<FileMetaDto> {
        const row = await this.prisma.file.findUnique({ where: { id: dto.fileId } });

        if (!row) throw new NotFoundException('File not found');

        return this.toMeta(row);
    }

    async getAbsolutePath(fileId: string): Promise<string> {
        const row = await this.prisma.file.findUnique({ where: { id: fileId } });

        if (!row) throw new NotFoundException('File not found');

        return join(STORAGE_DIR, row.path);
    }

    async delete(dto: FileDeleteRequestDto): Promise<{ ok: boolean }> {
        const row = await this.prisma.file.findUnique({ where: { id: dto.fileId } });

        if (!row || row.ownerId !== dto.ownerId) throw new NotFoundException();

        try {
            await unlink(join(STORAGE_DIR, row.path));
        } catch (e) {
            new NotFoundException(e);
        }

        await this.prisma.file.delete({ where: { id: dto.fileId } });
        return { ok: true }
    }

    async deleteMany(dto: FileDeleteManyRequestDto): Promise<{ deleted: number }> {
        if (dto.fileIds.length === 0) return { deleted: 0 };

        const rows = await this.prisma.file.findMany({ where: { id: { in: dto.fileIds } } });

        const missing = dto.fileIds.length - rows.length;

        if (missing > 0) {
            this.logger.warn(`Файлы не найдены: ${missing}`);
        }

        await Promise.all(rows.filter((row) => row.path).map((row) => rm(join(STORAGE_DIR, row.path), { force: true })));

        await this.prisma.file.deleteMany({ where: { id: { in: rows.map((row) => row.id) }} });

        return { deleted: rows.length };
    }
}