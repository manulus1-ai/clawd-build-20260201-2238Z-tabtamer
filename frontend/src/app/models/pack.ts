export type PackId = string;

export interface PackItem {
  id: string;
  url: string;
  title?: string;
  note?: string;
  createdAt: number;
}

export interface TabPack {
  id: PackId;
  name: string;
  color: string; // css color
  tags: string[];
  createdAt: number;
  updatedAt: number;
  items: PackItem[];
}

export interface AppExport {
  version: 1;
  exportedAt: number;
  packs: TabPack[];
}
