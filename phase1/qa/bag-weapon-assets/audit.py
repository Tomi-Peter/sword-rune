#!/usr/bin/env python3
import hashlib, json, pathlib, re
ROOT = pathlib.Path(__file__).resolve().parents[2]
data = (ROOT/'src/data.ts').read_text()
items_block = data.split('export const ITEMS')[1].split('export const SETS')[0]
item_ids = re.findall(r"^\s{2}(\w+): \{ id:", items_block, re.M)
assets = (ROOT/'src/b-assets.ts').read_text()
icon_block = re.search(r'ITEM_B_ICON[^=]*=\s*\{(.*?)\n\};', assets, re.S).group(1)
mapping = dict(re.findall(r"(\w+): '([\w]+)'", icon_block))
nulls = re.findall(r'(\w+): null', icon_block)
man = json.loads((ROOT/'qa/bag-b-weapon-additions-v1/manifest.json').read_text())
new_ok = []
for it in man['items']:
    p = ROOT/'qa/bag-b-weapon-additions-v1'/it['file']
    b = p.read_bytes()
    new_ok.append({'itemId': it['itemId'], 'icon': it['id'],
                   'sha256_ok': hashlib.sha256(b).hexdigest() == it['sha256'],
                   'bytes_ok': len(b) == it['bytes'], 'png': b[:8] == b'\x89PNG\r\n\x1a\n'})
result = {
  'equipment': len(item_ids), 'mapped': len(mapping), 'null': nulls,
  'unmapped': sorted(set(item_ids) - set(mapping)),
  'extra': sorted(set(mapping) - set(item_ids)),
  'unique_icons': len(set(mapping.values())),
  'staff1': mapping.get('staff1'), 'bow1': mapping.get('bow1'),
  'new_assets': new_ok,
  'core_packs': re.findall(r'"(core-\d+\.js)"', (ROOT/'src/b-asset-packs.ts').read_text()),
}
result['pass'] = (len(item_ids) == 86 and len(mapping) == 86 and not nulls
                  and not result['unmapped'] and not result['extra']
                  and all(x['sha256_ok'] and x['bytes_ok'] and x['png'] for x in new_ok))
print(json.dumps(result, ensure_ascii=False, indent=2))
pathlib.Path(__file__).with_name('audit.json').write_text(
    json.dumps(result, ensure_ascii=False, indent=2) + '\n')
raise SystemExit(0 if result['pass'] else 1)
