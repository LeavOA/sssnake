# /// script
# requires-python = "==3.12.*"
# dependencies = ["blue-onnx==3.1.0"]
# ///
"""Produce the optional boss recordings. Only --download accesses the model hub."""
import argparse
import csv
from pathlib import Path
import subprocess
import zlib

import numpy as np
from blue_onnx import BlueTTS
from huggingface_hub import snapshot_download

ROOT = Path(__file__).resolve().parents[1]
MODEL = ROOT / '.bluetts/model'
OUTPUT = ROOT / 'web/voice'

# BlueV3's stressed IPA. Explicit readings distinguish the imperative אכלו
# from the past tense and avoid downloading a 1.2 GB Hebrew disambiguator.
HEBREW = {
    'אכלו': 'iχlˈu', 'את': 'ˈet', 'המספר': 'hamispˈaʁ', 'הקטן': 'hakatˈan',
    'הגדול': 'haɡadˈol', 'מצאו': 'mitsʔˈu', 'כמה': 'kˈama', 'זה': 'zˈe',
    'ועוד': 'veʔˈod', 'כפול': 'kafˈul', 'שתיים': 'ʃtˈajim', 'שלוש': 'ʃalˈoʃ',
    'חמש': 'χamˈeʃ', 'עשרה': 'esʁˈe', 'וחמש': 'veχamˈeʃ', 'עשרים': 'esʁˈim',
    'שלושים': 'ʃloʃˈim', 'ארבעים': 'aʁbaʔˈim', 'חמישים': 'χamiʃˈim', 'שישים': 'ʃiʃˈim',
    'נכון': 'naχˈon', 'כל': 'kˈol', 'הכבוד': 'hakavˈod', 'בדיוק': 'bedijˈuk',
    'נהדר': 'nehedˈaʁ', 'מעולה': 'meʔulˈe', 'הצלחתם': 'hitslaχtˈem',
    'עבודה': 'avodˈa', 'נהדרת': 'nehedˈeʁet',
    'שווה': 'ʃavˈe', 'אחת': 'aχˈat', 'ארבע': 'ˈaʁba', 'שש': 'ʃˈeʃ',
    'שבע': 'ʃˈeva', 'שמונה': 'ʃmˈone', 'תשע': 'tˈeʃa', 'עשר': 'ˈeseʁ',
    'אחת־עשרה': 'aχˈat esʁˈe', 'שתים': 'ʃtˈem', 'ושלוש': 'veʃalˈoʃ',
    'ושתיים': 'uʃtˈajim', 'וארבע': 'veʔˈaʁba', 'ושבע': 'veʃˈeva', 'ושש': 'veʃˈeʃ',
    'ואחת': 'veʔaχˈat',
}


def download():
    snapshot_download(
        'notmax123/BlueV3-onnx', revision='e9fbcd90b01e0f265c176ce00533bb14fc329944',
        local_dir=MODEL, max_workers=3,
        allow_patterns=['onnx/*', 'voices/shira.json', 'frontend/polyg2p_data/en*', 'LICENSE*'],
        ignore_patterns=['onnx/reference_encoder.onnx', 'onnx/vector_estimator.onnx'],
    )


def record(tts, lang, key, text):
    # Keep each take independent of the order of the script.
    np.random.seed(zlib.crc32(f'{lang}/{key}'.encode()))
    if lang == 'he':
        text = ' '.join(HEBREW[word] for word in text[:-1].split()) + text[-1]
    samples, rate = tts.synthesize(text, lang=lang, speed=0.93,
                                   text_is_phonemes=lang == 'he', normalize_text=False)
    # Leave room for quiet consonants, not half a second of dead air between lines.
    audible = np.abs(samples) > 0.006
    start = max(0, audible.argmax() - round(rate * 0.06))
    end = len(samples) - audible[::-1].argmax() + round(rate * 0.10)
    samples = samples[start:end]
    clip = subprocess.run([
        'ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', '-',
        '-af', 'loudnorm=I=-17:TP=-2:LRA=7', '-ar', '16000', '-c:a', 'libopus',
        '-application', 'voip', '-b:a', '18k', '-fflags', '+bitexact', '-flags:a', '+bitexact',
        '-f', 'ogg', '-',
    ], input=samples.astype('<f4', copy=False).tobytes(), stdout=subprocess.PIPE, check=True)
    (OUTPUT / lang / f'{key}.ogg').write_bytes(clip.stdout)
    print(f'{lang}/{key}: {len(clip.stdout)} bytes  {text}')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--download', action='store_true', help='fetch the model before recording')
    if parser.parse_args().download:
        download()
    tts = BlueTTS(onnx_dir=str(MODEL / 'onnx'), precision='int8',
                  style_json=str(MODEL / 'voices/shira.json'))
    for lang in ('en', 'he'):
        (OUTPUT / lang).mkdir(parents=True, exist_ok=True)
    with Path(__file__).with_suffix('.tsv').open(encoding='utf-8') as script:
        for key, english, hebrew in csv.reader(script, delimiter='\t'):
            record(tts, 'en', key, english)
            record(tts, 'he', key, hebrew)


if __name__ == '__main__':
    main()
