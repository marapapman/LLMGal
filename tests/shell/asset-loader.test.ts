import { describe, it, expect, vi } from 'vitest';
import { assetKey, assetUrl, registerManifestAssets } from '../../src/shell/asset-loader';

function makeLoader() {
  return {
    image: vi.fn(),
    audio: vi.fn(),
  };
}

describe('asset-loader helpers', () => {
  it('assetKey returns basename without extension', () => {
    expect(assetKey('public/assets/Titles/GmudTitle.png')).toBe('GmudTitle');
    expect(assetKey('public/assets/audio/SE/Cursor.ogg')).toBe('Cursor');
    expect(assetKey('public/assets/Battlebacks/BG.png')).toBe('BG');
  });

  it('assetKey handles paths without extension', () => {
    expect(assetKey('public/assets/SomeFile')).toBe('SomeFile');
  });

  it('assetUrl strips the public/ prefix', () => {
    expect(assetUrl('public/assets/Titles/GmudTitle.png')).toBe('assets/Titles/GmudTitle.png');
    expect(assetUrl('public/data/System.json')).toBe('data/System.json');
  });

  it('assetUrl leaves paths without public/ unchanged', () => {
    expect(assetUrl('assets/Titles/GmudTitle.png')).toBe('assets/Titles/GmudTitle.png');
  });
});

describe('registerManifestAssets', () => {
  it('registers image assets from the graphics list', () => {
    const loader = makeLoader();
    const manifest = {
      graphics: [
        { path: 'public/assets/Titles/GmudTitle.png', type: 'image' },
        { path: 'public/assets/Characters/MainChar_Boy.png', type: 'image' },
      ],
      audio: [],
    };

    registerManifestAssets(loader, manifest);

    expect(loader.image).toHaveBeenCalledTimes(2);
    expect(loader.image).toHaveBeenCalledWith('GmudTitle', 'assets/Titles/GmudTitle.png');
    expect(loader.image).toHaveBeenCalledWith('MainChar_Boy', 'assets/Characters/MainChar_Boy.png');
    expect(loader.audio).not.toHaveBeenCalled();
  });

  it('registers audio assets from the audio list', () => {
    const loader = makeLoader();
    const manifest = {
      graphics: [],
      audio: [
        { path: 'public/assets/audio/SE/Cursor.ogg', type: 'audio' },
      ],
    };

    registerManifestAssets(loader, manifest);

    expect(loader.audio).toHaveBeenCalledTimes(1);
    expect(loader.audio).toHaveBeenCalledWith('Cursor', 'assets/audio/SE/Cursor.ogg');
    expect(loader.image).not.toHaveBeenCalled();
  });

  it('skips binary and unknown asset types', () => {
    const loader = makeLoader();
    const manifest = {
      graphics: [
        { path: 'public/assets/.gitkeep', type: 'binary' },
        { path: 'public/assets/Titles/GmudTitle.png', type: 'image' },
      ],
      audio: [
        { path: 'public/assets/audio/BGM/Folder.jpg', type: 'binary' },
      ],
    };

    registerManifestAssets(loader, manifest);

    expect(loader.image).toHaveBeenCalledTimes(1);
    expect(loader.image).toHaveBeenCalledWith('GmudTitle', 'assets/Titles/GmudTitle.png');
    expect(loader.audio).not.toHaveBeenCalled();
  });
});
