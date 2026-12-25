import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { createHash, randomUUID } from 'node:crypto';
import { copyFile, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

@Injectable()
export class BackupService {
  constructor(private readonly prisma: PrismaService) {}
  private directory() { return path.resolve(process.env.BACKUP_STORAGE_DIR || path.join(process.cwd(),'data','backups')); }
  async listBackups() { return this.prisma.backupRecord.findMany({ orderBy:{startedAt:'desc'}, take:100 }); }
  async createBackup(userId: string) {
    const source = path.resolve(process.env.JSON_STORE_PATH || path.join(process.cwd(),'data','store.json'));
    const dir = this.directory(); await mkdir(dir,{recursive:true});
    const id=randomUUID(); const fileName=`ethio-tourism-${new Date().toISOString().replace(/[:.]/g,'-')}-${id}.json`;
    const filePath=path.join(dir,fileName); const startedAt=new Date().toISOString();
    const record=await this.prisma.backupRecord.create({data:{id,createdByUserId:userId,status:'running',storageKey:fileName,encrypted:false,startedAt}});
    try {
      const contents=await readFile(source); await writeFile(filePath,contents);
      const checksum=createHash('sha256').update(contents).digest('hex'); const info=await stat(filePath);
      await this.prisma.backupRecord.update({where:{id},data:{status:'completed',sizeBytes:info.size,checksumSha256:checksum,completedAt:new Date().toISOString()}});
      return { ...record,status:'completed',fileName,sizeBytes:info.size,checksumSha256:checksum };
    } catch (error) {
      await this.prisma.backupRecord.update({where:{id},data:{status:'failed',errorCode:'JSON_BACKUP_FAILED',completedAt:new Date().toISOString()}});
      throw error;
    }
  }
  async getDownload(id: string) {
    const record=await this.prisma.backupRecord.findUnique({where:{id}});
    if(!record || record.status!=='completed' || !record.storageKey || path.basename(record.storageKey)!==record.storageKey || !record.storageKey.endsWith('.json')) throw new NotFoundException('A completed JSON backup was not found.');
    const filePath=path.join(this.directory(),record.storageKey); const info=await stat(filePath);
    if(!info.isFile() || info.size<=0) throw new NotFoundException('The backup file is missing.');
    return {filePath,fileName:record.storageKey};
  }
}
