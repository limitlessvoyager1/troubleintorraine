#!/usr/bin/env python3
"""Report which enemies meet ART-PIPELINE.md and which still need new art.

Usage:  python3 tools/audit-enemy-art.py            (every enemy)
        python3 tools/audit-enemy-art.py troll       (one enemy, by id)

For each enemy in tools/enemy-roster.json it looks for dist/assets/<id>/manifest.json,
runs every check in tools/check-sprite-sheet.py on it, and checks that each grab or
hold listed in the roster has paired art. Exits 1 until every enemy passes.
"""
import importlib.util, json, sys
from pathlib import Path

root = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('checker', root / 'tools' / 'check-sprite-sheet.py')
checker = importlib.util.module_from_spec(spec)
spec.loader.exec_module(checker)

roster = json.loads((root / 'tools' / 'enemy-roster.json').read_text())['enemies']
only = sys.argv[1:]
done, todo = [], []
for enemy in roster:
    if only and enemy['id'] not in only:
        continue
    if enemy.get('procedural') and not enemy.get('paired'):
        # Game-drawn swarms have no atlas. Verify the declared renderer and its use.
        code = root / enemy['code']
        call = enemy['procedural'] + '('
        game = (root / 'dist/index.html').read_text()
        problems = []
        if not code.is_file() or 'function ' + call not in code.read_text():
            problems.append(f'missing procedural renderer in {code.name}')
        if f'src="{code.name}"' not in game or call not in game:
            problems.append('renderer missing from game entry point')
        (todo if problems else done).append((enemy, problems))
        continue
    manifest = root / enemy['manifest'] if enemy.get('manifest') else root / 'dist' / 'assets' / enemy['id'] / 'manifest.json'
    if not manifest.exists():
        todo.append((enemy, [f'no dist/assets/{enemy["id"]}/manifest.json yet (still on legacy art: {enemy.get("legacy", "no atlas")})']))
        continue
    data = json.loads(manifest.read_text())
    if data.get('format') == 'material-variant-v1':
        # Exact source registrations and runtime recolouring preserve the
        # geometry; check every referenced source form, not a fictitious grid.
        problems = []
        if not data.get('forms') or not (manifest.parent / data.get('palette', '')).is_file():
            problems.append('material variant must reference forms and a palette')
        for form, relative in data.get('forms', {}).items():
            source = manifest.parent / relative
            if not source.is_file():
                problems.append(f'{form}: source manifest missing')
            else:
                problems.extend(f'{form}: {p}' for p in checker.check(source))
        moves = {}  # paired enemy-specific art needs explicit registration
    else:
        problems = checker.check(manifest)
        moves = data['moves']
    if enemy.get('partnerManifest'):
        partner = root / enemy['partnerManifest']
        if not partner.is_file():
            problems.append('missing partner manifest')
        else:
            problems.extend(f'partner: {p}' for p in checker.check(partner))
            other = json.loads(partner.read_text())
            for actor, mate in ((data, other), (other, data)):
                for key, move in actor['moves'].items():
                    if 'partner' not in move:
                        continue
                    match = move['partner'].split('/', 1)
                    if len(match) != 2 or match[0] != mate['creature'] or mate['moves'].get(match[1], {}).get('partner') != actor['creature'] + '/' + key:
                        problems.append(f'{key}: paired move lacks reciprocal partner')
    for hold in enemy.get('paired', []):
        if not moves.get(hold, {}).get('paired'):
            problems.append(f'{hold}: grab or hold needs a paired move "{hold}" with "paired": true')
    (todo if problems else done).append((enemy, problems))

for enemy, _ in done:
    print(f'PASS  {enemy["name"]}')
for enemy, problems in todo:
    print(f'TODO  {enemy["name"]} ({enemy["id"]})')
    for p in problems[:12]:
        print(f'        {p}')
    if len(problems) > 12:
        print(f'        ... and {len(problems) - 12} more')
print(f'\n{len(done)} of {len(done) + len(todo)} enemies meet the art pipeline.')
sys.exit(1 if todo else 0)
