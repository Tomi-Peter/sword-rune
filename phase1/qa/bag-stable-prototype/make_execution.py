#!/usr/bin/env python3
"""GitHub 실행용 execution.html 생성: 에셋을 등록 원본 커밋의 raw URL로 참조 (원본 무변경)."""
import pathlib
HERE=pathlib.Path(__file__).resolve().parent
RAW='https://raw.githubusercontent.com/Tomi-Peter/sword-rune/'
BAG=RAW+'b38b442e78d26873432bd8c6436cdaac2173f48d/art/'
CHAR=RAW+'36c11f9f3a360a4f4ac2588634fefc1703b782a2/art/characters-b-v1/'
WORLD=RAW+'be0e54449643a9ae356df59f9ccd3e391e76d302/art/world-b-v1/'
s=(HERE/'index.html').read_text()
s=s.replace("const A='../bag-prototype-b-v1/',H=A+'hud/',P='../potions-b-v1/';",
            f"const A='{BAG}bag-b-v1/',H='{BAG}hud-b-v1/',P='{BAG}potions-b-v1/';")
s=s.replace('../bag-prototype-b-v1/hud/',BAG+'hud-b-v1/')
s=s.replace('../character-prototype-g3/sprites/',CHAR+'sprites/')
s=s.replace('../world-b-v1-prototype/assets/',WORLD)
assert '../' not in s, [l for l in s.splitlines() if '../' in l][:5]
out=HERE/'execution.html';out.write_text(s);print(out,out.stat().st_size)
