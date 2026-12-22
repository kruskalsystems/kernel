# Build the test client

The included WebAssembly uses the public Tenzro revision `375bad56895bf8bc4c5a46d060e58310b3ad93be`, Rust 1.99.1 and wasm-bindgen-cli 0.2.130. Only quorum certificates are enabled. Runtime Rust sources are unchanged. The isolated workspace omits unrelated members, repository patches and the optional compact certificate dependency. Use a disposable directory, not an active Tenzro checkout.

```sh
export EDGE="$PWD"
cd "$(mktemp -d)"
git clone --filter=blob:none --no-checkout https://github.com/tenzro/tenzro-network.git network
git -C network checkout 375bad56895bf8bc4c5a46d060e58310b3ad93be
python3 "$EDGE/tools/workspace.py"
cd light
rustup target add wasm32-unknown-unknown
export CARGO_TARGET_WASM32_UNKNOWN_UNKNOWN_RUSTFLAGS="--remap-path-prefix=$HOME=/builder --remap-path-prefix=$PWD=/edge"
CARGO_PROFILE_RELEASE_STRIP=none CARGO_PROFILE_RELEASE_LTO=false CARGO_PROFILE_RELEASE_OPT_LEVEL=s CARGO_PROFILE_RELEASE_CODEGEN_UNITS=16 cargo build --locked --release --no-default-features --target wasm32-unknown-unknown -p tenzro-light-wasm
wasm-bindgen --target web --out-dir web target/wasm32-unknown-unknown/release/tenzro_light_wasm.wasm
cargo tree --locked -p tenzro-light-wasm --no-default-features --target wasm32-unknown-unknown --edges normal --prefix none --format '{p} {l}' --no-dedupe | sort -u > crates.txt
python3 "$EDGE/tools/notices.py" crates.txt web/THIRD_PARTY.txt
cargo build --locked --example edge_fixture -p tenzro-light --features test-support
node "$EDGE/tools/order.mjs" > order.json
target/debug/examples/edge_fixture "$(node -p "require('./order.json').reference")" > states.json
node -e 'console.log(JSON.stringify({...require("./order.json"),...require("./states.json")}))' > recording.json
```

Use the testkit only to generate fixtures. Check the original committee and order independently when evaluating new records. Test certificates may vary across builds. The included checksums cover the distributed files.
