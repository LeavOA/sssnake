#!/usr/bin/env bash
# Run from the repository root. Neither Python nor the model is needed to play.
set -eu
model=.bluetts/model
for file in onnx/{tts.json,vocab.json,stats.npz,uncond.npz,duration_predictor_style.onnx,text_encoder.onnx,vector_estimator.int8.onnx,vocoder.onnx} \
            voices/shira.json frontend/polyg2p_data/{en.lex,en-large.g2p,en.g2p}; do
  if [[ ! -s $model/$file ]]; then
    echo "Warning: $model/$file missing. Using existing recordings only; see README to get BlueTTS." >&2
    break
  fi
done
for lang in en he; do
  missing=()
  while read -r key _; do
    if [[ ! -s web/voice/$lang/$key.ogg ]]; then missing+=("$key"); fi
  done < tools/voices.tsv
  if (( ${#missing[@]} )); then
    echo "Warning: missing $lang boss recordings (text only): ${missing[*]}" >&2
  fi
done
