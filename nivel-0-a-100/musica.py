"""Genera la música de fondo con MusicGen (local, gratis) -> assets/bgm/musica.wav (~30 s; mezcla.mjs la repite en bucle)."""
import sys, numpy as np, soundfile as sf, torch
from transformers import AutoProcessor, MusicgenForConditionalGeneration
torch.manual_seed(7)
PROMPT = "epic heroic video game adventure soundtrack, driving drums, bright synth arpeggio, orchestral strings, building energy, 120 bpm, no vocals"
proc = AutoProcessor.from_pretrained("facebook/musicgen-small")
model = MusicgenForConditionalGeneration.from_pretrained("facebook/musicgen-small")
inputs = proc(text=[PROMPT], padding=True, return_tensors="pt")
segundos = float(sys.argv[1]) if len(sys.argv) > 1 else 28
audio = model.generate(**inputs, do_sample=True, guidance_scale=3, max_new_tokens=int(segundos * 50))
sr = model.config.audio_encoder.sampling_rate
a = audio[0, 0].cpu().numpy().astype(np.float32)
a = a / (np.abs(a).max() + 1e-9) * 0.9
sf.write("assets/bgm/musica-raw.wav", a, sr)
print("ok", len(a) / sr, "s")
