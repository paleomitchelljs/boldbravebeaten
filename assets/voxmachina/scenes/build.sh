#!/bin/sh
# All scenes, four at a time.   assets/voxmachina/scenes/build.sh
cd "$(dirname "$0")" && python3 -W ignore cut.py && python3 -W ignore extras.py && python3 naga_dead.py && python3 -c "import scenes; print('\n'.join(scenes.SC))" | xargs -P4 -n7 python3 -W ignore scenes.py
