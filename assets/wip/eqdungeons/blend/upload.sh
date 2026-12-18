# Upload a door's ground, mask and context to PixelLab: sh upload.sh URL name... ; prints name ground mask context refs
cd "$(dirname "$0")"
U=$1; shift
for n in "$@"; do
  r=""
  for f in ground mask context; do
    r="$r $(curl -sS -F "file=@$n-$f.png" "$U" | python3 -c 'import sys,json; print(json.load(sys.stdin)["ref"])')"
  done
  echo "$n$r"
done
