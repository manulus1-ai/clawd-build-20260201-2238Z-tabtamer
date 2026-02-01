import { CommonModule } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TabPack } from '../models/pack';
import { PacksStore } from '../services/packs.store';
import { encodeJson } from '../util/codec';

@Component({
  standalone: true,
  selector: 'app-library-page',
  imports: [CommonModule, RouterLink],
  templateUrl: './library-page.component.html',
  styleUrl: './library-page.component.css',
})
export class LibraryPageComponent {
  packs = signal<TabPack[]>([]);

  query = signal('');
  tag = signal<string | null>(null);

  showCreate = signal(false);
  newName = signal('');
  newTags = signal('');

  constructor(private readonly store: PacksStore) {
    this.store.observe().subscribe((ps) => this.packs.set(ps));
  }

  tags = computed(() => {
    const s = new Set<string>();
    for (const p of this.packs()) for (const t of p.tags) s.add(t);
    return [...s].sort((a, b) => a.localeCompare(b));
  });

  filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const tag = this.tag();
    return this.packs().filter((p) => {
      const hay = (p.name + ' ' + p.tags.join(' ')).toLowerCase();
      const okQ = !q || hay.includes(q);
      const okT = !tag || p.tags.includes(tag);
      return okQ && okT;
    });
  });

  openCreate(): void {
    this.newName.set('');
    this.newTags.set('');
    this.showCreate.set(true);
  }

  async createPack(): Promise<void> {
    const tags = this.newTags()
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    await this.store.createPack(this.newName(), { tags });
    this.showCreate.set(false);
  }

  async exportAll(): Promise<void> {
    const data = await this.store.exportAll();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tabtamer-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async importFromFile(ev: Event): Promise<void> {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const text = await file.text();
    const json = JSON.parse(text);
    if (!json || json.version !== 1 || !Array.isArray(json.packs)) {
      alert('Not a TabTamer export (expected version 1).');
      return;
    }
    await this.store.importExport(json);
    input.value = '';
  }

  sharePackLink(pack: TabPack): string {
    const data = encodeJson({ version: 1, pack });
    // hash router already; keep it simple.
    return `${window.location.origin}${window.location.pathname}#/import/${data}`;
  }

  async copyPackLink(pack: TabPack): Promise<void> {
    const link = this.sharePackLink(pack);
    await navigator.clipboard.writeText(link);
    alert('Pack link copied!');
  }
}
