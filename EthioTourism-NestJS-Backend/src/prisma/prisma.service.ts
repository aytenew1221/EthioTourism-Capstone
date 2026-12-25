import { Injectable, OnModuleInit } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

// JSON-backed repository retaining the existing controller-facing delegate API.
// Data is persisted atomically to backend/data/store.json; no database server is used.
const MODELS = [
  'organizationUnit','user','destination','booking','payment','paymentRecipient','notification','favorite','organization','auditLog','staffProfile','staffEmploymentEvidence','vehicle','driverProfile','transportService','transportBooking','transportPayment','tripAssignment','vehicleMaintenance','transportPriceRule','staffPermission','adminPermission','organizationRelationship','organizationRepresentative','organizationEvidence','organizationReview','recipientReview','bookingStatusHistory','paymentVerificationHistory','refundRequest','bookingTransportLeg','backupRecord','accommodation','roomType','roomAvailability','accommodationBooking','bookingFeedback','accommodationPayment'
];
type Row = Record<string, any>;

@Injectable()
export class PrismaService implements OnModuleInit {
  private state: Record<string, Row[]> = Object.fromEntries(MODELS.map(m => [m, []]));
  private writeQueue: Promise<any> = Promise.resolve();
  private readonly file = path.resolve(process.env.JSON_STORE_PATH || path.join(process.cwd(), 'data', 'store.json'));
  [key: string]: any;

  constructor() {
    for (const model of MODELS) Object.defineProperty(this, model, { enumerable: true, get: () => this.delegate(model) });
  }
  async onModuleInit() {
    await mkdir(path.dirname(this.file), { recursive: true });
    try { const parsed = JSON.parse(await readFile(this.file, 'utf8')); for (const m of MODELS) if (Array.isArray(parsed[m])) this.state[m] = parsed[m]; }
    catch (e: any) { if (e.code !== 'ENOENT') throw e; await this.persist(); }
  }
  private persist() {
    const snapshot = JSON.stringify(this.state, (_k, v) => typeof v === 'bigint' ? v.toString() : v, 2);
    const temp = `${this.file}.${process.pid}.tmp`;
    this.writeQueue = this.writeQueue.then(async () => { await writeFile(temp, snapshot, 'utf8'); await rename(temp, this.file); });
    return this.writeQueue;
  }
  private matches(row: Row, where: any = {}): boolean {
    if (!where) return true;
    for (const [key, condition] of Object.entries(where)) {
      if (key === 'AND') { if (!(Array.isArray(condition) ? condition : [condition]).every(w => this.matches(row,w))) return false; continue; }
      if (key === 'OR') { if (!(condition as any[]).some(w => this.matches(row,w))) return false; continue; }
      if (key === 'NOT') { if ((Array.isArray(condition) ? condition : [condition]).some(w => this.matches(row,w))) return false; continue; }
      const actual = row[key];
      if (condition && typeof condition === 'object' && !(condition instanceof Date) && !Array.isArray(condition)) {
        for (const [op, expected] of Object.entries(condition as Row)) {
          if (op === 'equals' && actual !== expected) return false;
          if (op === 'in' && !(expected as any[]).includes(actual)) return false;
          if (op === 'notIn' && (expected as any[]).includes(actual)) return false;
          if (op === 'not' && actual === expected) return false;
          if (op === 'contains' && !String(actual ?? '').toLowerCase().includes(String(expected).toLowerCase())) return false;
          if (op === 'startsWith' && !String(actual ?? '').startsWith(String(expected))) return false;
          if (op === 'endsWith' && !String(actual ?? '').endsWith(String(expected))) return false;
          if (op === 'gt' && !(actual > (expected as any))) return false;
          if (op === 'gte' && !(actual >= (expected as any))) return false;
          if (op === 'lt' && !(actual < (expected as any))) return false;
          if (op === 'lte' && !(actual <= (expected as any))) return false;
        }
      } else if (actual instanceof Date || condition instanceof Date) { if (+new Date(actual) !== +new Date(condition as any)) return false; }
      else if (actual !== condition) return false;
    }
    return true;
  }
  private project(row: Row, select?: Row): Row { if (!select) return { ...row }; const out: Row = {}; for (const [k,v] of Object.entries(select)) if (v && k in row) out[k] = row[k]; return out; }
  private delegate(model: string) {
    const rows = () => this.state[model];
    const applyData = (old: Row, data: Row) => { const next = { ...old }; for (const [k,v] of Object.entries(data || {})) { if (v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date)) { if ('set' in v) next[k] = (v as any).set; else if ('increment' in v) next[k] = Number(next[k] || 0) + Number((v as any).increment); else if ('decrement' in v) next[k] = Number(next[k] || 0) - Number((v as any).decrement); else if ('push' in v) next[k] = [...(next[k] || []), ...(Array.isArray((v as any).push) ? (v as any).push : [(v as any).push])]; else next[k] = v; } else next[k] = v; } next.updatedAt = next.updatedAt || new Date().toISOString(); return next; };
    return {
      findMany: async (a: Row = {}) => { let result = rows().filter(r => this.matches(r,a.where)); if (a.orderBy) { const orders = Array.isArray(a.orderBy) ? a.orderBy : [a.orderBy]; result = [...result].sort((x,y) => { for (const o of orders) { const [k,d] = Object.entries(o)[0]; if (x[k] < y[k]) return d === 'desc' ? 1 : -1; if (x[k] > y[k]) return d === 'desc' ? -1 : 1; } return 0; }); } if (a.skip) result = result.slice(a.skip); if (a.take != null) result = result.slice(0,a.take); return result.map(r => this.project(r,a.select)); },
      findFirst: async (a: Row = {}) => { const r = rows().find(x => this.matches(x,a.where)); return r ? this.project(r,a.select) : null; },
      findUnique: async (a: Row = {}) => { const r = rows().find(x => this.matches(x,a.where)); return r ? this.project(r,a.select) : null; },
      count: async (a: Row = {}) => rows().filter(r => this.matches(r,a.where)).length,
      create: async (a: Row = {}) => { const d = { id: randomUUID(), createdAt: new Date().toISOString(), ...a.data }; rows().push(d); await this.persist(); return this.project(d,a.select); },
      createMany: async (a: Row = {}) => { const data = Array.isArray(a.data) ? a.data : [a.data]; for (const item of data) rows().push({ id: randomUUID(), createdAt: new Date().toISOString(), ...item }); await this.persist(); return { count: data.length }; },
      update: async (a: Row = {}) => { const i = rows().findIndex(r => this.matches(r,a.where)); if (i < 0) throw new Error(`${model} record not found`); rows()[i] = applyData(rows()[i],a.data); await this.persist(); return this.project(rows()[i],a.select); },
      updateMany: async (a: Row = {}) => { let count = 0; for (let i=0;i<rows().length;i++) if (this.matches(rows()[i],a.where)) { rows()[i]=applyData(rows()[i],a.data); count++; } await this.persist(); return { count }; },
      deleteMany: async (a: Row = {}) => { const before=rows().length; this.state[model]=rows().filter(r=>!this.matches(r,a.where)); await this.persist(); return { count: before-this.state[model].length }; },
      delete: async (a: Row = {}) => { const i=rows().findIndex(r=>this.matches(r,a.where)); if(i<0) throw new Error(`${model} record not found`); const [r]=rows().splice(i,1); await this.persist(); return r; },
      upsert: async (a: Row = {}) => { const i=rows().findIndex(r=>this.matches(r,a.where)); if(i<0) return (this.delegate(model) as any).create({data:a.create,select:a.select}); rows()[i]=applyData(rows()[i],a.update); await this.persist(); return this.project(rows()[i],a.select); },
      aggregate: async (a: Row = {}) => { const found=rows().filter(r=>this.matches(r,a.where)); const out: Row={_count:found.length}; for(const op of ['_sum','_avg','_min','_max']) if(a[op]) { out[op]={}; for(const k of Object.keys(a[op])) { const vals=found.map(r=>Number(r[k])).filter(Number.isFinite); out[op][k]=!vals.length?null:op==='_sum'?vals.reduce((x,y)=>x+y,0):op==='_avg'?vals.reduce((x,y)=>x+y,0)/vals.length:op==='_min'?Math.min(...vals):Math.max(...vals); } } return out; },
    };
  }
  async $transaction<T>(work: ((tx: any) => Promise<T>) | any[], _options?: { isolationLevel?: string }): Promise<T> { if (Array.isArray(work)) return Promise.all(work) as any; const result = await work(this); await this.persist(); return result; }
  async $connect() { return; }
  async $disconnect() { await this.persist(); }
}

