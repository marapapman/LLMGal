export interface LoaderLike {
  image(key: string, url: string): void;
  audio(key: string, url: string): void;
}

export interface ManifestEntry {
  path: string;
  type: string;
}

export interface Manifest {
  graphics: ManifestEntry[];
  audio: ManifestEntry[];
}

export function assetKey(path: string): string {
  const base = path.split('/').pop() ?? '';
  const dot = base.lastIndexOf('.');
  return dot > 0 ? base.slice(0, dot) : base;
}

export function assetUrl(path: string): string {
  return path.replace(/^public\//, '');
}

export function registerManifestAssets(loader: LoaderLike, manifest: Manifest): void {
  for (const entry of manifest.graphics) {
    if (entry.type === 'image') {
      loader.image(assetKey(entry.path), assetUrl(entry.path));
    }
  }
  for (const entry of manifest.audio) {
    if (entry.type === 'audio') {
      loader.audio(assetKey(entry.path), assetUrl(entry.path));
    }
  }
}
