# Builds chimera.wasm without Rust on the host.
FROM rust:slim
RUN rustup target add wasm32-unknown-unknown
WORKDIR /work
ENV CARGO_TARGET_DIR=/target
CMD cargo build -p chimera-wasm --release --target wasm32-unknown-unknown && cp /target/wasm32-unknown-unknown/release/chimera_wasm.wasm /work/chimera.wasm
