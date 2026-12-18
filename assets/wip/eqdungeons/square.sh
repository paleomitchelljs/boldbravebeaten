# EQ dungeons: square off wall shapes the cliff sets can't draw (tools/squarewalls.js) and write the rows back.
# Run after tools/eqmap.py (a re-run of eqmap undoes it). sh assets/wip/eqdungeons/square.sh place...
cd "$(dirname "$0")/../../.."
node tools/bundle.js >/dev/null
for p in "$@"; do
  node tools/squarewalls.js "$p" > tmp/square-$p.txt 2>&1 && ~/.venvs/worldsim/bin/python -c "
import sys; sys.path.insert(0, 'tools'); import eqmap
rows = [l.strip()[3:-1] for l in open('tmp/square-$p.txt') if l.startswith('    - \"')]
eqmap.write('$p', rows); print('$p', len(rows), open('tmp/square-$p.txt').readline().strip())"
done
