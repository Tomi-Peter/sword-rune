#!/usr/bin/env python3
"""Pack registered B안 original PNG bytes into same-origin text JS chunks.

The PNG files are not remade, resized, recolored, cropped, filtered, or
recompressed. Each chunk contains the exact original bytes as a base64
data URI, which lets GitHub Pages serve them same-origin through the
text-only snapshot push and lets the service worker cache them offline.
"""
import base64
import hashlib
import json
import pathlib
import shutil

PHASE1 = pathlib.Path(__file__).resolve().parent
QA = PHASE1 / 'qa'
OUT = PHASE1 / 'public' / 'assets-b'
PACK_INDEX = PHASE1 / 'src' / 'b-asset-packs.ts'
TARGET_CHARS = 650_000

BAG_COMMIT = '538baca6a70a48546b7b6e36bb1769d3c221ab01'
HUD_COMMIT = 'c83c8440e1a597a66747befc836925c12dd1268a'
ENEMY_COMMIT = '0bd1159e1a0a73d212dd2307a487a4b5322e319b'
WORLD_COMMIT = 'be0e54449643a9ae356df59f9ccd3e391e76d302'
POTION_COMMIT = 'b38b442e78d26873432bd8c6436cdaac2173f48d'
WEAPON_ADD_COMMIT = '884b3657dd1d0046380a1694d4c3022d8998b6ad'


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def entry(key: str, path: pathlib.Path, source: str) -> dict:
    data = path.read_bytes()
    if path.suffix == '.png':
        if not data.startswith(b'\x89PNG\r\n\x1a\n'):
            raise ValueError(f'not a PNG: {path}')
        mime = 'image/png'
    elif path.suffix == '.webp':
        if data[:4] != b'RIFF' or data[8:12] != b'WEBP':
            raise ValueError(f'not a WebP: {path}')
        mime = 'image/webp'
    else:
        raise ValueError(f'unsupported asset type: {path}')
    return {
        'key': key,
        'path': path,
        'source': source,
        'sha256': sha256(data),
        'bytes': len(data),
        'data': f'data:{mime};base64,' + base64.b64encode(data).decode('ascii'),
    }


def write_packs(name: str, entries: list[dict], manifest: dict) -> list[str]:
    files: list[str] = []
    chunk: list[dict] = []
    size = 0

    def flush() -> None:
        nonlocal chunk, size
        if not chunk:
            return
        filename = f'{name}-{len(files) + 1}.js'
        payload = {e['key']: e['data'] for e in chunk}
        text = ('window.__SR_B_ASSETS__=window.__SR_B_ASSETS__||{};'
                'Object.assign(window.__SR_B_ASSETS__,'
                + json.dumps(payload, separators=(',', ':')) + ');\n')
        (OUT / filename).write_text(text, encoding='utf-8')
        files.append(filename)
        for e in chunk:
            manifest['assets'][e['key']] = {
                'source': e['source'], 'sha256': e['sha256'],
                'bytes': e['bytes'], 'pack': filename,
            }
        chunk = []
        size = 0

    for e in entries:
        encoded = len(e['key']) + len(e['data']) + 8
        if chunk and size + encoded > TARGET_CHARS:
            flush()
        chunk.append(e)
        size += encoded
    flush()
    return files


def main() -> None:
    bag_root = QA / 'bag-prototype-b-v1'
    hud_root = bag_root / 'hud'
    enemy_root = QA / 'enemies-b-v1-prototype' / 'sprites'
    mapping = json.loads((QA / 'enemies-b-v1-evidence' /
                          'mapping-verification.json').read_text())
    sha_record = json.loads((QA / 'bag-evidence-b-v1' /
                             'sha-verification.json').read_text())
    if sha_record['equipment31']['matched'] != 31:
        raise ValueError('bag SHA record is not 31/31')
    if sha_record['hud28']['matched'] != 28:
        raise ValueError('HUD SHA record is not 28/28')
    if mapping['manifest_count'] != 96 or mapping['mismatches']:
        raise ValueError('enemy mapping record is not 96 with 0 mismatches')

    core: list[dict] = []
    for path in sorted((hud_root / 'components').glob('*.png')):
        core.append(entry(f'hud-component:{path.stem}', path,
                          f'art/hud-b-v1/components/{path.name}@{HUD_COMMIT}'))
    for path in sorted((hud_root / 'icons').glob('*.png')):
        core.append(entry(f'hud-icon:{path.stem}', path,
                          f'art/hud-b-v1/icons/{path.name}@{HUD_COMMIT}'))
    for path in sorted((bag_root / 'frames').glob('*.png')):
        core.append(entry(f'bag-frame:{path.stem}', path,
                          f'art/bag-b-v1/frames/{path.name}@{BAG_COMMIT}'))
    for path in sorted((bag_root / 'icons').glob('*.png')):
        core.append(entry(f'bag-icon:{path.stem}', path,
                          f'art/bag-b-v1/icons/{path.name}@{BAG_COMMIT}'))
    # Potions: 4 registered originals, exact bytes, SHA/bytes verified
    # against the registered manifest; same asset everywhere it renders.
    potion_root = QA / 'potions-b-v1'
    potion_manifest = json.loads((potion_root / 'manifest.json').read_text())
    if potion_manifest['count'] != 4:
        raise ValueError('potion manifest count != 4')
    for item in potion_manifest['items']:
        e = entry(f"potion:{item['id']}", potion_root / item['file'],
                  f"art/potions-b-v1/{item['file']}@{POTION_COMMIT}")
        if e['sha256'] != item['sha256'] or e['bytes'] != item['bytes']:
            raise ValueError(f"potion SHA mismatch: {item['id']}")
        core.append(e)
    # Weapon additions: staff1/bow1 registered originals, exact bytes,
    # SHA/bytes verified against the additions manifest (2/2). The
    # original bag 31/31 verification above is unchanged.
    weapon_root = QA / 'bag-b-weapon-additions-v1'
    weapon_manifest = json.loads((weapon_root / 'manifest.json').read_text())
    if weapon_manifest['count'] != 2:
        raise ValueError('weapon additions manifest count != 2')
    for item in weapon_manifest['items']:
        e = entry(f"bag-icon:{item['id']}", weapon_root / item['file'],
                  f"art/bag-b-weapon-additions-v1/{item['file']}@{WEAPON_ADD_COMMIT}")
        if e['sha256'] != item['sha256'] or e['bytes'] != item['bytes']:
            raise ValueError(f"weapon addition SHA mismatch: {item['id']}")
        core.append(e)
    if len(core) != 65:
        raise ValueError(f'core asset count {len(core)} != 65')

    enemies_by_region: dict[str, list[dict]] = {}
    for row in mapping['rows']:
        path = enemy_root / f"{row['id']}.png"
        e = entry(f"enemy:{row['id']}", path,
                  f"art/enemies-b-v1/sprites/{row['id']}.png@{ENEMY_COMMIT}")
        if e['sha256'] != row['sha256']:
            raise ValueError(f"enemy SHA mismatch: {row['id']}")
        enemies_by_region.setdefault(row['region'], []).append(e)
    if sum(len(v) for v in enemies_by_region.values()) != 96:
        raise ValueError('enemy asset count != 96')


    # r129: B안 world backgrounds (13 WebP) + objects (114 PNG), exact
    # registered bytes, SHA-256 verified against the registered manifest.
    world_root = QA / 'world-b-v1-prototype' / 'assets'
    world_manifest = json.loads((world_root / 'manifest.json').read_text())
    world_by_region: dict[str, list[dict]] = {}
    file_to_texture: dict[str, str] = {}
    for bg in world_manifest['backgrounds']:
        e = entry(f"world-bg:{bg['regionId']}", world_root / bg['file'],
                  f"art/world-b-v1/{bg['file']}@{WORLD_COMMIT}")
        if e['sha256'] != bg['sha256']:
            raise ValueError(f"world bg SHA mismatch: {bg['regionId']}")
        world_by_region.setdefault(bg['regionId'], []).append(e)
    for obj in world_manifest['objects']:
        e = entry(f"world:{obj['textureKey']}", world_root / obj['file'],
                  f"art/world-b-v1/{obj['file']}@{WORLD_COMMIT}")
        if e['sha256'] != obj['sha256']:
            raise ValueError(f"world object SHA mismatch: {obj['file']}")
        file_to_texture[obj['file']] = obj['textureKey']
        world_by_region.setdefault(obj['regionId'], []).append(e)
    world_total = sum(len(v) for v in world_by_region.values())
    if world_total != 127:
        raise ValueError(f'world asset count {world_total} != 127')

    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True)
    manifest = {
        'version': 'r130-candidate',
        'encoding': 'exact original PNG bytes as base64 data URIs in text JS chunks',
        'sourceCommits': {'bag': BAG_COMMIT, 'hud': HUD_COMMIT,
                          'enemies': ENEMY_COMMIT, 'world': WORLD_COMMIT,
                          'potions': POTION_COMMIT,
                          'weaponAdditions': WEAPON_ADD_COMMIT},
        'counts': {'core': len(core), 'enemies': 96, 'world': world_total, 'potions': 4,
                   'weaponAdditions': 2,
                   'total': len(core) + 96 + world_total},
        'packs': {},
        'assets': {},
    }
    manifest['packs']['core'] = write_packs('core', core, manifest)
    for region in sorted(enemies_by_region):
        manifest['packs'][region] = write_packs(
            f'enemies-{region}', enemies_by_region[region], manifest)
    for region in sorted(world_by_region):
        manifest['packs'][f'world-{region}'] = write_packs(
            f'world-{region}', world_by_region[region], manifest)
    (OUT / 'manifest.json').write_text(
        json.dumps(manifest, ensure_ascii=False, indent=1), encoding='utf-8')

    pack_ts = (
        '// Generated by make_b_asset_packs.py. Do not edit by hand.\n'
        'export const B_ASSET_PACKS: Record<string, string[]> = '
        + json.dumps(manifest['packs'], indent=2) + ';\n')
    PACK_INDEX.write_text(pack_ts, encoding='utf-8')

    def tex(file: str) -> str:
        return file_to_texture[file]

    mapping = world_manifest['mapping']
    region_map = {}
    for region, groups in mapping['regionIdBased'].items():
        region_map[region] = {
            group: {k: tex(v) for k, v in entries.items()}
            for group, entries in groups.items()
        }
    shared_map = {k: tex(v) for k, v in mapping['shared'].items()}
    bg_map = {bg['regionId']: bg['existingTextureKey']
              for bg in world_manifest['backgrounds']}
    map_ts = (
        '// Generated by make_b_asset_packs.py from the registered\n'
        '// art/world-b-v1 manifest.json (commit be0e544). Do not edit.\n'
        'export const WORLD_B_BG_LEGACY: Record<string, string> = '
        + json.dumps(bg_map, indent=2) + ';\n'
        'export const WORLD_B_REGION_MAP: Record<string, '
        'Record<string, Record<string, string>>> = '
        + json.dumps(region_map, indent=2) + ';\n'
        'export const WORLD_B_SHARED_MAP: Record<string, string> = '
        + json.dumps(shared_map, indent=2) + ';\n')
    (PHASE1 / 'src' / 'world-b-map.ts').write_text(map_ts, encoding='utf-8')
    total = sum(p.stat().st_size for p in OUT.glob('*.js'))
    print(json.dumps({'counts': manifest['counts'],
                      'packs': {k: len(v) for k, v in manifest['packs'].items()},
                      'packBytes': total}, ensure_ascii=False))


if __name__ == '__main__':
    main()
