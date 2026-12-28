#!/usr/bin/env python3
"""GitHub 실행용 execution.html 생성: 에셋을 등록 원본 커밋의 raw URL로 참조 (원본 무변경)."""
import pathlib
HERE=pathlib.Path(__file__).resolve().parent
RAW='https://raw.githubusercontent.com/Tomi-Peter/sword-rune/b38b442e78d26873432bd8c6436cdaac2173f48d/art/'
s=(HERE/'index.html').read_text()
s=s.replace("const A='../bag-prototype-b-v1/';",f"const A='{RAW}bag-b-v1/';const H='{RAW}hud-b-v1/';const P='{RAW}potions-b-v1/';")
s=s.replace("`../potions-b-v1/icons/${icon}.png`","`${P}icons/${icon}.png`")
s=s.replace("'../potions-b-v1/icons/hpPotion.png'",f"'{RAW}potions-b-v1/icons/hpPotion.png'")
s=s.replace("${A}hud/icons/filter_all.png","${H}icons/filter_all.png")
s=s.replace("`${A}hud/icons/${FICON[f]}.png`","`${H}icons/${FICON[f]}.png`")
s=s.replace('../bag-prototype-b-v1/hud/icons/',RAW+'hud-b-v1/icons/')
s=s.replace('../bag-prototype-b-v1/hud/components/',RAW+'hud-b-v1/components/')
assert '../bag-prototype-b-v1' not in s and '../potions-b-v1' not in s, [l for l in s.splitlines() if '../' in l][:5]
out=HERE/'execution.html';out.write_text(s);print(out,out.stat().st_size)
