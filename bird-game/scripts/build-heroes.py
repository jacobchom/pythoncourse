#!/usr/bin/env python3
"""Put the hero mode and landform sources (src/heroes*, src/land.js, src/land_data.js) into index.html between their markers. Run after editing any of them."""
import pathlib
root = pathlib.Path(__file__).resolve().parent.parent
page = root / 'index.html'
s = page.read_text()
def put(open_, close, body):
    global s
    assert s.count(open_) == 1 and s.count(close) == 1, open_
    a = s.index(open_) + len(open_); b = s.index(close)
    s = s[:a] + '\n' + body.strip('\n') + '\n' + s[b:]
read = lambda n: (root / 'src' / n).read_text()
JS = ['heroes_sim.js', 'heroes_fly.js', 'heroes_bots.js', 'heroes_nav.js', 'heroes_modes.js', 'heroes_skill.js', 'heroes_perks.js', 'heroes_eggs.js', 'heroes_new.js', 'heroes_team.js', 'heroes_gear.js', 'heroes_view.js', 'heroes_arena.js', 'heroes_escort.js', 'heroes_main.js', 'heroes_ui.js', 'heroes_net.js']
put('/* <heroes-css> */', '/* </heroes-css> */', read('heroes.css'))
put('<!-- <heroes-html> -->', '<!-- </heroes-html> -->', read('heroes.html'))
if (root / 'src' / 'theme.css').exists(): put('/* <theme> */', '/* </theme> */', read('theme.css'))
if (root / 'src' / 'hunt.js').exists(): put('// <hunt>', '// </hunt>', read('hunt.js'))
if (root / 'src' / 'trials.js').exists(): put('// <trials>', '// </trials>', read('trials.js'))
if (root / 'src' / 'film.js').exists(): put('// <film>', '// </film>', read('film.js'))
if (root / 'src' / 'air.js').exists(): put('// <air>', '// </air>', read('air.js').strip('\n') + '\n' + read('grip.js').strip('\n') + '\n' + read('alive.js').strip('\n') + '\n' + read('notice.js').strip('\n') + '\n' + read('lens.js').strip('\n') + '\n' + read('sound.js'))
if (root / 'src' / 'pilot.js').exists(): put('// <pilot>', '// </pilot>', read('pilot.js'))
put('// <moves>', '// </moves>', read('moves.js'))
put('// <land>', '// </land>', read('land_data.js').strip('\n') + '\n' + read('land.js'))
put('// <heroes>', '// </heroes>', '\n'.join(read(n).strip('\n') for n in JS if (root / 'src' / n).exists()))
page.write_text(s)
print('heroes built in,', len(s) // 1024, 'KB')
