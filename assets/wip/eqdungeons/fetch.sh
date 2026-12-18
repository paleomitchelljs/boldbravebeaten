# EQ dungeons: sh fetch.sh [name...]. Tilesets (ids.txt) -> sheets/; objects (objects/ids.txt) -> objects/<name>.png
cd "$(dirname "$0")"
grep -v '^#' ids.txt | while read n id g; do
  [ $# -gt 0 ] && ! echo " $* " | grep -q " $n " && continue
  curl -sf -o sheets/$n.png "https://api.pixellab.ai/mcp/tilesets/$id/image?inline=true" && curl -sf -o sheets/$n.meta.json "https://api.pixellab.ai/mcp/tilesets/$id/metadata" && echo "$n ok" || echo "$n not ready"
done
grep -v '^#' objects/ids.txt | while read n id; do
  [ $# -gt 0 ] && ! echo " $* " | grep -q " $n " && continue
  [ -s objects/$n.png ] && continue
  curl -sf -o objects/$n.png "https://api.pixellab.ai/mcp/objects/$id/download" && echo "$n ok" || { rm -f objects/$n.png; echo "$n not ready"; }
done
