#!/usr/bin/env python3
"""
이메레스 메이커 빌드 — src/ 조각 → 저장소 맨 위의 index.html · app.js · app.css

    python3 tools/build.py

저장소 맨 위가 그대로 웹사이트(GitHub Pages 등)다.
먼백업(Mongmongup) 빌드와 같은 방식: JS 조각을 이름 순으로 이어 붙여 app.js 한 파일로,
렌더 CSS 는 app.js 안에 심어 PNG 를 만들 때 그대로 쓴다.
빌드 표시는 시각이 아니라 원본 내용 지문 — 같은 원본이면 어디서 빌드해도 같은 결과.
"""
import hashlib
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')
VERSION = '1.0.0'


def read(*p):
    with open(os.path.join(*p), encoding='utf-8') as f:
        return f.read()


def write(path, text):
    with open(os.path.join(ROOT, path), 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)


def stamp(js_files):
    h = hashlib.sha1()
    for p in [('js', f) for f in js_files] + [('app.css',), ('render.css',), ('index.html',)]:
        h.update(read(SRC, *p).encode('utf-8')); h.update(b'\0')
    h.update(read(ROOT, 'tools', 'ksx1001.b64').encode('utf-8'))
    return '%s-%s' % (VERSION, h.hexdigest()[:8])


def main():
    js_files = sorted(f for f in os.listdir(os.path.join(SRC, 'js')) if f.endswith('.js'))
    ver = stamp(js_files)
    render_css = re.sub(r'/\*.*?\*/', '', read(SRC, 'render.css'), flags=re.S)
    render_css = re.sub(r'\n\s*\n+', '\n', render_css).strip()
    ksx = read(ROOT, 'tools', 'ksx1001.b64').strip()
    body = '\n'.join(read(SRC, 'js', f) for f in js_files)
    body = (body.replace('__RENDER_CSS__', json.dumps(render_css, ensure_ascii=False))
                .replace('__KSX__', ksx)
                .replace('__VER__', ver))
    js = ('/* 이메레스 메이커 — 빌드 ' + ver + ' (src/js 에서 만든 파일. 직접 고치지 마세요) */\n'
          '(function(){\'use strict\';\n' + body + '\n})();\n')
    bad = sorted({c for c in js if ord(c) < 9 or ord(c) in (11, 12) or 14 <= ord(c) <= 31})
    if bad:
        sys.exit('제어 문자: %r' % bad)
    write('app.js', js)
    write('app.css', '/* 이메레스 메이커 — 빌드 ' + ver + ' */\n' + read(SRC, 'app.css'))
    write('index.html', read(SRC, 'index.html').replace('__VER__', ver))
    print('built %s — app.js %.0f KB, app.css %.0f KB' % (ver, len(js.encode()) / 1024, len(read(SRC, 'app.css').encode()) / 1024))


if __name__ == '__main__':
    main()
