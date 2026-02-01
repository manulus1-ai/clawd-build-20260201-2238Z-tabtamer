import { Routes } from '@angular/router';
import { LibraryPageComponent } from './components/library-page.component';
import { PackPageComponent } from './components/pack-page.component';
import { ImportPackPageComponent } from './components/import-pack-page.component';

export const routes: Routes = [
  { path: '', component: LibraryPageComponent, title: 'TabTamer' },
  { path: 'pack/:id', component: PackPageComponent, title: 'Tab Pack' },
  { path: 'import/:data', component: ImportPackPageComponent, title: 'Import Pack' },
  { path: '**', redirectTo: '' },
];
