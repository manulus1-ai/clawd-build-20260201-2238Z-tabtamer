import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { TabPack } from '../models/pack';
import { PacksStore } from '../services/packs.store';
import { encodeJson } from '../util/codec';

@Component({
  standalone: true,
  selector: 'app-pack-page',
  imports: [CommonModule, RouterLink],
  templateUrl: './pack-page.component.html',
  styleUrl: './pack-page.component.css',
})
export class PackPageComponent implements OnInit {
  pack = signal<TabPack | null>(null);
  notFound = signal(false);

  quickUrl = signal('');
  editName = signal(false);
  nameDraft = signal('');
  tagsDraft = signal('');

  private readonly route = inject(ActivatedRoute);

  constructor(
    private readonly router: Router,
    private readonly store: PacksStore,
  ) {}

  async ngOnInit(): Promise<void> {
    const id = this.route.snapshot.paramMap.get('id')!;
    const p = await this.store.get(id);
    if (!p) {
      this.notFound.set(true);
      return;
    }
    this.pack.set(p);

    this.store.observe().subscribe((ps) => {
      const next = ps.find((x) => x.id === id) ?? null;
      if (!next) {
        this.notFound.set(true);
        this.pack.set(null);
      } else {
        this.pack.set(next);
      }
    });
  }

  async addQuick(): Promise<void> {
    const p = this.pack();
    if (!p) return;
    const url = this.quickUrl().trim();
    if (!url) return;

    let cleaned = url;
    if (!/^https?:\/\//i.test(cleaned)) cleaned = 'https://' + cleaned;

    await this.store.addUrlToPack(p.id, cleaned);
    this.quickUrl.set('');
  }

  startEdit(): void {
    const p = this.pack();
    if (!p) return;
    this.editName.set(true);
    this.nameDraft.set(p.name);
    this.tagsDraft.set(p.tags.join(', '));
  }

  async saveEdit(): Promise<void> {
    const p = this.pack();
    if (!p) return;
    const tags = this.tagsDraft()
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    await this.store.updatePack(p.id, { name: this.nameDraft(), tags });
    this.editName.set(false);
  }

  async deletePack(): Promise<void> {
    const p = this.pack();
    if (!p) return;
    if (!confirm('Archive this pack? (This deletes it from this device)')) return;
    await this.store.deletePack(p.id);
    await this.router.navigateByUrl('/');
  }

  async openAll(): Promise<void> {
    const p = this.pack();
    if (!p) return;
    if (!confirm(`Open ${p.items.length} links? This may spam your browser.`)) return;
    for (const item of p.items) window.open(item.url, '_blank', 'noreferrer');
  }

  async updateItem(itemId: string, title: string, note: string): Promise<void> {
    const p = this.pack();
    if (!p) return;
    await this.store.updateItem(p.id, itemId, { title, note });
  }

  async removeItem(itemId: string): Promise<void> {
    const p = this.pack();
    if (!p) return;
    await this.store.removeItem(p.id, itemId);
  }

  shareLink(): string {
    const p = this.pack();
    if (!p) return '';
    const data = encodeJson({ version: 1, pack: p });
    return `${window.location.origin}${window.location.pathname}#/import/${data}`;
  }

  async copyShare(): Promise<void> {
    const link = this.shareLink();
    if (!link) return;
    await navigator.clipboard.writeText(link);
    alert('Pack link copied!');
  }
}
