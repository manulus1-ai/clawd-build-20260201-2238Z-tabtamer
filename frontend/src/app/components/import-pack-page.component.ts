import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { TabPack } from '../models/pack';
import { PacksStore } from '../services/packs.store';
import { decodeJson } from '../util/codec';

type ImportPayload = { version: 1; pack: TabPack };

@Component({
  standalone: true,
  selector: 'app-import-pack-page',
  imports: [CommonModule, RouterLink],
  templateUrl: './import-pack-page.component.html',
  styleUrl: './import-pack-page.component.css',
})
export class ImportPackPageComponent implements OnInit {
  payload = signal<ImportPayload | null>(null);
  error = signal<string | null>(null);
  importing = signal(false);

  private readonly route = inject(ActivatedRoute);

  constructor(
    private readonly router: Router,
    private readonly store: PacksStore,
  ) {}

  ngOnInit(): void {
    try {
      const data = this.route.snapshot.paramMap.get('data')!;
      const decoded = decodeJson<ImportPayload>(data);
      if (!decoded || decoded.version !== 1 || !decoded.pack) {
        this.error.set('Invalid import payload.');
        return;
      }
      this.payload.set(decoded);
    } catch (e: any) {
      this.error.set(e?.message || 'Could not decode import payload.');
    }
  }

  async import(): Promise<void> {
    const payload = this.payload();
    if (!payload) return;
    this.importing.set(true);

    // Import as a NEW pack to avoid overriding a local pack with the same id.
    const created = await this.store.createPack(payload.pack.name, {
      tags: payload.pack.tags,
      color: payload.pack.color,
    });
    await this.store.updatePack(created.id, {
      items: payload.pack.items,
    } as any);

    this.importing.set(false);
    await this.router.navigateByUrl(`/pack/${created.id}`);
  }
}
