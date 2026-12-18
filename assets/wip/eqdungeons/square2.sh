# Squarewalls against another ground (lava, water, moss, earth): sh square2.sh place:floor ...
cd "$(dirname "$0")/../../.."
for pf in "$@"; do
  p=${pf%%:*}; f=${pf#*:}
  node tools/bundle.js >/dev/null
  node tools/squarewalls.js "$p" '#' "$f" > tmp/square-$p.txt 2>&1 && ~/.venvs/worldsim/bin/python -c "
import sys; sys.path.insert(0, 'tools'); import eqmap
rows = [l.strip()[3:-1] for l in open('tmp/square-$p.txt') if l.startswith('    - \"')]
if rows: eqmap.write('$p', rows)
print('$p $f', open('tmp/square-$p.txt').readline().strip())"
done
