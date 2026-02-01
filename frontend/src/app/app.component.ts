import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { PacksStore } from './services/packs.store';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent implements OnInit {
  ready = signal(false);
  shareUrl = signal<string | null>(null);
  shareTitle = signal<string | null>(null);
  shareText = signal<string | null>(null);

  packs = signal<{ id: string; name: string; color: string }[]>([]);

  canShowShare = computed(() => !!this.shareUrl() && this.ready());

  constructor(
    private readonly store: PacksStore,
    private readonly router: Router,
  ) {}

  async ngOnInit(): Promise<void> {
    await this.store.init();
    this.store.observe().subscribe((ps) => {
      this.packs.set(ps.map((p) => ({ id: p.id, name: p.name, color: p.color })));
    });

    // Web Share Target support: manifest.webmanifest -> share_target action -> /?url=...
    const qs = new URLSearchParams(window.location.search);
    const u = qs.get('url');
    const title = qs.get('title');
    const text = qs.get('text');
    if (u) {
      this.shareUrl.set(u);
      this.shareTitle.set(title);
      this.shareText.set(text);

      // Clear the query params so refresh doesn't re-add.
      const cleanUrl = window.location.origin + window.location.pathname + window.location.hash;
      window.history.replaceState({}, document.title, cleanUrl);

      // Bring user to library so they can choose where to drop the link.
      this.router.navigateByUrl('/');
    }

    this.ready.set(true);
  }

  async addSharedToPack(packId: string): Promise<void> {
    const url = this.shareUrl();
    if (!url) return;
    await this.store.addUrlToPack(packId, url, {
      title: this.shareTitle() ?? undefined,
      note: this.shareText() ?? undefined,
    });
    this.dismissShare();
    await this.router.navigateByUrl(`/pack/${packId}`);
  }

  async createPackFromShare(): Promise<void> {
    const url = this.shareUrl();
    if (!url) return;
    const baseName = (this.shareTitle() || 'Shared link').slice(0, 50);
    const pack = await this.store.createPack(baseName);
    await this.store.addUrlToPack(pack.id, url, {
      title: this.shareTitle() ?? undefined,
      note: this.shareText() ?? undefined,
    });
    this.dismissShare();
    await this.router.navigateByUrl(`/pack/${pack.id}`);
  }

  dismissShare(): void {
    this.shareUrl.set(null);
    this.shareTitle.set(null);
    this.shareText.set(null);
  }
}
