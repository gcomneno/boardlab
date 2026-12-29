#!/usr/bin/env bash
# Build in a caller-supplied new output directory; no deploy or dependency install.
set -euo pipefail
repo=$(cd "$(dirname "$0")/.." && pwd)
[[ $# == 5 ]] || { echo "Usage: $0 EMSDK_CHECKOUT RAYLIB_CHECKOUT FONT_DIR FONT_LICENSE NEW_OUTPUT_DIR" >&2; exit 2; }
sdk=$(realpath "$1"); ray=$(realpath "$2"); fonts=$(realpath "$3"); font_license=$(realpath "$4")
out=$(realpath -m "$5")
[[ ! -e "$out" ]] || { echo "Output must not already exist: $out" >&2; exit 2; }
[[ $(git -C "$sdk" rev-parse HEAD) == 0b3bcbc3b005cbb811d48e497eabcc6846d43001 ]]
[[ $(git -C "$ray" rev-parse HEAD) == c1ab645ca298a2801097931d1079b10ff7eb9df8 ]]
[[ -z $(git -C "$sdk" status --porcelain --untracked-files=no) ]]
[[ -z $(git -C "$ray" status --porcelain --untracked-files=no) ]]
# The SDK is installed/activated separately via the official emsdk commands.
source "$sdk/emsdk_env.sh"
emcc --version | head -1 | grep -F '3.1.64 (a1fe3902bf73a3802eae0357d273d0e37ea79898)'
(cd "$fonts"; printf '%s  %s\n' \
  57f73e11f51999432bf7ab22ce55b6f945d5eca1bf824404cfa9ec2e3718c84e DejaVuSans.ttf \
  a4c5bc453ca281d90ea079e596da7ae0dfeb5777497c29ec254e76d97ff6f890 DejaVuSans-Bold.ttf | sha256sum -c -)
mkdir -p "$out"/{package/licenses,build/fonts}
# Copy only the pinned raylib src tree to avoid mutating the caller's checkout.
cp -a "$ray/src" "$out/build/raylib"
# Force a clean compilation even if the caller has cached desktop objects.
make -C "$out/build/raylib" -B -j2 PLATFORM=PLATFORM_WEB RAYLIB_BUILD_MODE=RELEASE RAYLIB_RELEASE_PATH="$out/build/raylib"
cp "$fonts/DejaVuSans.ttf" "$fonts/DejaVuSans-Bold.ttf" "$out/build/fonts/"
src="$repo/src/chrono_oops"
sources=(graphics3d.c graphics3d_m002.c graphics3d_m004.c graphics3d_m005.c
 mission004_3d.c mission005_3d.c mission004.c mission005.c graphics3d_m003.c
 mission003_3d.c mission003.c mission002_3d.c mission002.c replay3d.c replay_progress.c
 replay_store.c score3d.c hall3d.c hall_store3d.c hall_runtime3d.c chrono.c
 presentation3d.c input3d.c action_menu3d.c effects3d.c web_storage.c web_input.c)
for i in "${!sources[@]}"; do sources[i]="$src/${sources[i]}"; done
# Relative output name prevents Emscripten file packager from embedding the
# absolute build-directory path in index.js.
cd "$out/package"
emcc -std=c11 -O2 -Wall -Wextra -I"$out/build/raylib" -DPLATFORM_WEB -DGRAPHICS_API_OPENGL_ES2 \
  "${sources[@]}" "$out/build/raylib/libraylib.a" -sUSE_GLFW=3 -sASYNCIFY -sALLOW_MEMORY_GROWTH=1 \
  -sASSERTIONS=1 -sSTACK_SIZE=1048576 -lidbfs.js \
  --shell-file "$repo/packaging/chrono-oops/web/shell.html" \
  --preload-file "$src/assets@/assets" --preload-file "$out/build/fonts@/assets/3d/fonts" \
  -o index.html
cp "$repo/LICENSE" "$out/package/licenses/BoardLands-MIT.txt"
cp "$ray/LICENSE" "$out/package/licenses/raylib.txt"
cp "$sdk/upstream/emscripten/LICENSE" "$out/package/licenses/Emscripten.txt"
cp "$font_license" "$out/package/licenses/DejaVu.txt"
cp "$src/assets/3d/kenney-nature-kit/License.txt" "$out/package/licenses/Kenney.txt"
# Preserve third-party source notices as the native CPack packaging does.
(cd "$ray/src/external"; find . -type f \( -name '*.h' -o -name 'LICENSE*' \) -print0 | \
  tar --null -T - -cf -) | (mkdir -p "$out/package/licenses/raylib-external"; cd "$out/package/licenses/raylib-external"; tar xf -)
cp "$repo/packaging/chrono-oops/web/README.txt" "$out/package/"
(cd "$out/package"; find . -type f -print0 | sort -z | xargs -0 sha256sum) > "$out/SHA256SUMS"
python3 - "$out" <<'PYZIP'
import sys, zipfile
from pathlib import Path
root=Path(sys.argv[1])
with zipfile.ZipFile(root/'ChronoOops-3D-Web-Edition.zip','w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for f in sorted((root/'package').rglob('*')):
        if f.is_file():
            entry=zipfile.ZipInfo(f.relative_to(root/'package').as_posix(),(1980,1,1,0,0,0))
            entry.compress_type=zipfile.ZIP_DEFLATED
            entry.external_attr=0o100644<<16
            z.writestr(entry,f.read_bytes())
PYZIP
(cd "$out/package"; sha256sum index.html index.js index.wasm index.data)
sha256sum "$out/ChronoOops-3D-Web-Edition.zip"
