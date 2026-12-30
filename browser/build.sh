#!/bin/sh
set -eu
root=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd)
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
cp "$root"/game.blood "$root"/controls.blood "$root"/render.blood "$root"/browser/*.blood "$stage/"
cd "$stage"
blood build arena --target wasm32-unknown-unknown --emit cdylib -o "$root/site/arena.wasm"
