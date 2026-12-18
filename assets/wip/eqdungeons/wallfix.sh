# The last undrawable corners (tools/wallfix.js) written back: sh wallfix.sh place...
cd "$(dirname "$0")/../../.."
for p in "$@"; do
  node tools/bundle.js >/dev/null
  node tools/wallfix.js "$p" > tmp/wallfix-$p.txt 2>&1 && ~/.venvs/worldsim/bin/python -c "
import sys; sys.path.insert(0, 'tools'); import eqmap
rows = [l.strip()[3:-1] for l in open('tmp/wallfix-$p.txt') if l.startswith('    - \"')]
if rows: eqmap.write('$p', rows)
print(open('tmp/wallfix-$p.txt').readline().strip())" || head -5 tmp/wallfix-$p.txt
done
