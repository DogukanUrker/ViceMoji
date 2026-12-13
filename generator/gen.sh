#!/bin/bash
# generator/gen.sh <out.png> <seed> "<prompt>" [style image ...]
# runs FLUX.3 Image Klein through stable-diffusion.cpp's sd-cli. settings come from generator/.env
# (see config.example.env). two ways to run sd-cli: a local binary (VICEMOJI_SD_CLI) or a docker image.
out=$1; seed=$2; prompt=$3; shift 3
W=${VICEMOJI_SIZE:-1024}
M=${VICEMOJI_MODELS:?set VICEMOJI_MODELS to the folder with the model files}
common=(--cfg-scale 1.0 --steps "${VICEMOJI_STEPS:-16}" --sampling-method euler -W "$W" -H "$W" --diffusion-fa --vae-tiling -p "$prompt" --seed "$seed")
if [ -n "$VICEMOJI_SD_CLI" ]; then
  refs=(); for r in "$@"; do refs+=(-r "$r"); done
  "$VICEMOJI_SD_CLI" --diffusion-model "$M/${VICEMOJI_DIT:-flux3-image-klein-Q8_0.gguf}" --vae "$M/${VICEMOJI_VAE:-ae.safetensors}" --llm "$M/${VICEMOJI_LLM:-Qwen3VL-4B-Instruct-Q8_0.gguf}" "${common[@]}" "${refs[@]}" -o "$out" 2>&1 | tail -5
else
  mounts=(); refs=(); i=0
  for r in "$@"; do i=$((i+1)); mounts+=(-v "$r:/refs/$i.jpg:ro"); refs+=(-r "/refs/$i.jpg"); done
  docker run --rm --gpus all ${VICEMOJI_DOCKER_ARGS} -v "$M:/sd:ro" -v "$(dirname "$out"):/work" "${mounts[@]}" \
    --entrypoint sd-cli "${VICEMOJI_SD_IMAGE:?set VICEMOJI_SD_CLI or VICEMOJI_SD_IMAGE}" \
    --diffusion-model "/sd/${VICEMOJI_DIT:-flux3-image-klein-Q8_0.gguf}" --vae "/sd/${VICEMOJI_VAE:-ae.safetensors}" --llm "/sd/${VICEMOJI_LLM:-Qwen3VL-4B-Instruct-Q8_0.gguf}" \
    "${common[@]}" "${refs[@]}" -o "/work/$(basename "$out")" 2>&1 | tail -5
fi
