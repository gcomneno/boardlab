#!/usr/bin/env bash
# Reuse a configured Release CMake build; no separate compiler invocation.
set -euo pipefail
repo=$(cd "$(dirname "$0")/.." && pwd)
build=$(realpath "${1:-$repo/build/chrono-3d-release}")
out=$(realpath -m "${2:-$repo/dist}")
[[ $(uname -s) == Linux && $(uname -m) == x86_64 ]]
grep -q '^CMAKE_BUILD_TYPE:STRING=Release$' "$build/CMakeCache.txt"
grep -q '^CHRONO_ENABLE_3D:BOOL=ON$' "$build/CMakeCache.txt"
cmake --build "$build" --config Release --parallel 2
ctest --test-dir "$build" -C Release --output-on-failure
version=$(sed -n 's/^set(CPACK_PACKAGE_VERSION "\([^"]*\)")/\1/p' "$build/CPackConfig.cmake")
name="chrono-oops-3d-$version-Linux-x86_64"
mkdir -p "$out"
cpack --config "$build/CPackConfig.cmake" -G ZIP -B "$out" \
  -D "CPACK_INSTALL_CMAKE_PROJECTS=$build;ChronoOops;Runtime3D;/" \
  -D "CPACK_PACKAGE_FILE_NAME=$name"
(cd "$out" && sha256sum "$name.zip" > "$name.zip.sha256")
python3 "$repo/scripts/verify-chrono-3d-package.py" "$out/$name.zip" "$build/package-check"
