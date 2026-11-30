# Tile pass 2 (2026-11-30): sh fetch.sh [name...]. Tilesets -> sheets/, kits -> kits/<dir>/kit.zip, objects -> objects/<name>.zip
cd "$(dirname "$0")"
grep -v '^#' ids.txt | while read n id g; do
  [ $# -gt 0 ] && ! echo " $* " | grep -q " $n " && continue
  case $n in
    kit:*) d=kits/${n#kit:}; mkdir -p $d; curl -sf -o $d/kit.zip "https://api.pixellab.ai/mcp/tiles-pro/$id/download" && echo "$n ok" || echo "$n not ready";;
    props:*|obj:*) curl -sf -o objects/${n#*:}.zip "https://api.pixellab.ai/mcp/objects/$id/download" && echo "$n ok" || echo "$n not ready";;
    *) curl -sf -o sheets/$n.png "https://api.pixellab.ai/mcp/tilesets/$id/image?inline=true" && curl -sf -o sheets/$n.meta.json "https://api.pixellab.ai/mcp/tilesets/$id/metadata" && echo "$n ok" || echo "$n not ready";;
  esac
done
