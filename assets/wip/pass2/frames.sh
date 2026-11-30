# Review-pack objects: frames -> objects/<name>/frame_<i>.png. sh frames.sh [name...]
cd "$(dirname "$0")"
U=f4e1928a-f6b3-454c-9e85-e1f7caa70a90
grep '^props:' ids.txt | while read n id g; do
  n=${n#props:}
  [ $# -gt 0 ] && ! echo " $* " | grep -q " $n " && continue
  mkdir -p objects/$n; ok=0
  for i in $(seq 0 15); do curl -sf -o objects/$n/frame_$i.png "https://backblaze.pixellab.ai/file/pixellab-characters/objects/$U/$id/rotations/frame_$i.png" && ok=$((ok+1)); done
  echo "$n $ok"
done
