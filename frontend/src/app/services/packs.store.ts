import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { AppExport, PackId, TabPack } from '../models/pack';
import { openDb, reqToPromise, txDone } from '../util/idb';
import { uid } from '../util/id';

const DB_NAME = 'tabtamer';
const DB_VERSION = 1;
const STORE = 'packs';

function now(): number {
  return Date.now();
}

const COLORS = [
  '#FF6B6B',
  '#4D96FF',
  '#6BCB77',
  '#FFD93D',
  '#9D4EDD',
  '#00C2A8',
  '#FF8FAB',
  '#F4A261',
];

@Injectable({ providedIn: 'root' })
export class PacksStore {
  private readonly packs$ = new BehaviorSubject<TabPack[]>([]);
  private dbPromise: Promise<IDBDatabase> | null = null;

  observe(): Observable<TabPack[]> {
    return this.packs$.asObservable();
  }

  snapshot(): TabPack[] {
    return this.packs$.value;
  }

  async init(): Promise<void> {
    await this.db();
    await this.refresh();
  }

  private db(): Promise<IDBDatabase> {
    if (!this.dbPromise) {
      this.dbPromise = openDb(DB_NAME, DB_VERSION, (db) => {
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: 'id' });
        }
      });
    }
    return this.dbPromise;
  }

  async refresh(): Promise<void> {
    const db = await this.db();
    const tx = db.transaction(STORE, 'readonly');
    const store = tx.objectStore(STORE);
    const all = await reqToPromise(store.getAll() as IDBRequest<TabPack[]>);
    await txDone(tx);
    all.sort((a, b) => b.updatedAt - a.updatedAt);
    this.packs$.next(all);
  }

  async createPack(name: string, opts?: { color?: string; tags?: string[] }): Promise<TabPack> {
    const pack: TabPack = {
      id: uid('pack_'),
      name: name.trim() || 'Untitled Pack',
      color: opts?.color ?? COLORS[Math.floor(Math.random() * COLORS.length)],
      tags: (opts?.tags ?? []).map((t) => t.trim()).filter(Boolean),
      createdAt: now(),
      updatedAt: now(),
      items: [],
    };
    await this.put(pack);
    await this.refresh();
    return pack;
  }

  async updatePack(id: PackId, patch: Partial<TabPack>): Promise<void> {
    const existing = await this.get(id);
    if (!existing) return;
    const updated: TabPack = {
      ...existing,
      ...patch,
      tags: patch.tags ? patch.tags.map((t) => t.trim()).filter(Boolean) : existing.tags,
      updatedAt: now(),
    };
    await this.put(updated);
    await this.refresh();
  }

  async deletePack(id: PackId): Promise<void> {
    const db = await this.db();
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(id);
    await txDone(tx);
    await this.refresh();
  }

  async addUrlToPack(id: PackId, url: string, meta?: { title?: string; note?: string }): Promise<void> {
    const cleaned = url.trim();
    if (!cleaned) return;
    const pack = await this.get(id);
    if (!pack) return;

    // De-dupe exact URL if already in the pack (keep first).
    if (pack.items.some((i) => i.url === cleaned)) {
      await this.updatePack(id, { updatedAt: now() } as any);
      return;
    }

    pack.items.unshift({
      id: uid('item_'),
      url: cleaned,
      title: meta?.title?.trim() || undefined,
      note: meta?.note?.trim() || undefined,
      createdAt: now(),
    });

    pack.updatedAt = now();
    await this.put(pack);
    await this.refresh();
  }

  async updateItem(packId: PackId, itemId: string, patch: { title?: string; note?: string }): Promise<void> {
    const pack = await this.get(packId);
    if (!pack) return;
    const idx = pack.items.findIndex((i) => i.id === itemId);
    if (idx < 0) return;
    pack.items[idx] = {
      ...pack.items[idx],
      title: patch.title?.trim() || undefined,
      note: patch.note?.trim() || undefined,
    };
    pack.updatedAt = now();
    await this.put(pack);
    await this.refresh();
  }

  async removeItem(packId: PackId, itemId: string): Promise<void> {
    const pack = await this.get(packId);
    if (!pack) return;
    pack.items = pack.items.filter((i) => i.id !== itemId);
    pack.updatedAt = now();
    await this.put(pack);
    await this.refresh();
  }

  async importExport(data: AppExport): Promise<{ imported: number }>{
    const db = await this.db();
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    for (const pack of data.packs) {
      store.put(pack);
    }
    await txDone(tx);
    await this.refresh();
    return { imported: data.packs.length };
  }

  async exportAll(): Promise<AppExport> {
    await this.refresh();
    return {
      version: 1,
      exportedAt: now(),
      packs: this.snapshot(),
    };
  }

  async get(id: PackId): Promise<TabPack | undefined> {
    const db = await this.db();
    const tx = db.transaction(STORE, 'readonly');
    const store = tx.objectStore(STORE);
    const pack = await reqToPromise(store.get(id) as IDBRequest<TabPack | undefined>);
    await txDone(tx);
    return pack;
  }

  private async put(pack: TabPack): Promise<void> {
    const db = await this.db();
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(pack);
    await txDone(tx);
  }
}
