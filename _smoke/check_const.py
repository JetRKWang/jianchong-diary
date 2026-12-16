# -*- coding: utf-8 -*-
"""扫描 miniprogram 下所有 JS：const 声明后被重新赋值的隐患。"""
import re, glob, os

root = os.path.join(os.path.dirname(__file__), '..', 'miniprogram')
found = []
for f in glob.glob(os.path.join(root, '**', '*.js'), recursive=True):
    lines = open(f, encoding='utf8').read().splitlines()
    consts = {}
    for i, ln in enumerate(lines):
        for m in re.finditer(r'\bconst\s+([A-Za-z_$][\w$]*)', ln):
            consts.setdefault(m.group(1), i + 1)
    for name, decl_line in consts.items():
        for i, ln in enumerate(lines):
            if i + 1 == decl_line:
                continue
            if re.match(r'^\s*' + re.escape(name) + r'\s*=(?!=)', ln):
                found.append('%s:%d  const `%s` 被重新赋值（声明于 %d 行）: %s'
                             % (os.path.relpath(f, root), i + 1, name, decl_line, ln.strip()[:70]))

print('\n'.join(found) if found else 'OK：无 const 重赋值隐患')
