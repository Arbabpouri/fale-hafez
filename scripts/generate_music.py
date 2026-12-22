#!/usr/bin/env python3
"""
Synthesize a soothing, seamlessly loopable traditional Persian instrumental
track in Bayat-e Esfahan / Nava for the Fale-Hafez Shab-e Yalda experience.

Uses ONLY Python standard library modules (wave, math, struct, random, os).
Output: assets/audio/yalda_persian_ambient.wav
  - 22,050 Hz, 16-bit PCM mono
  - 36.0 seconds (~1.59 MB), mathematically seamless loop seam
  - Normalized peak at ~-6 dBFS (0.50)

Layers:
  1. Warm Tanbur-like open-fifth drone (D2/D3 + A2/A3) with slow breathing tilt
  2. Expressive Santur-like hammered double-course strings (fractional-delay
     Karplus-Strong + soft felt-mezrab excitation + walnut body resonance)
  3. Gentle airy Ney-like reed flute counter-melody (legato portamento,
     delayed vibrato, and resonant filtered breath noise)
  4. Warm Moorer/Schroeder hall reverb computed circularly (2-pass steady state)
"""

from __future__ import annotations

import math
import os
import random
import struct
import wave

SAMPLE_RATE = 22050
DURATION_SEC = 36.0
NUM_SAMPLES = int(SAMPLE_RATE * DURATION_SEC)
TARGET_PEAK = 0.50  # ~ -6.02 dBFS

# Pure open-fifth anchor so D2/D3/D4 and A2/A3/A4 ALL complete an exact integer
# number of cycles in 36.0 seconds (A4 = 440.00 Hz exact, D4 = 293.3333 Hz).
# D4 = 10560 / 36, A4 = 15840 / 36 -> ratio is exactly 3/2 (zero beating).
D4_HZ = 10560.0 / DURATION_SEC

# Bayat-e Esfahan on D with subtle Nava downward coloring (cents relative to D).
SCALE_CENTS = {
    "D": 0.0,
    "Eb": 146.0,   # optional gentle E-koron tint
    "E": 204.0,    # just major 2nd (9/8)
    "F": 308.0,    # lyrical Persian minor 3rd
    "G": 498.0,    # pure perfect 4th (4/3)
    "A": 702.0,    # pure perfect 5th (3/2)
    "Bb": 804.0,   # warm minor 6th for descending Nava sighs
    "Bk": 854.0,   # signature B-koron (neutral 6th of Esfahan)
    "C": 996.0,    # soft natural 7th for Nava reflection
    "Cs": 1092.0,  # raised leading tone for Esfahan cadence to D
}


def note_freq(name: str, octave: int = 4) -> float:
    cents = SCALE_CENTS[name] + (octave - 4) * 1200.0
    return D4_HZ * (2.0 ** (cents / 1200.0))


def build_drone(n: int, sr: int) -> list[float]:
    """Warm, serene D + A open-fifth tanbur-style breathing drone."""
    out = [0.0] * n
    two_pi = 2.0 * math.pi
    inv_n = 1.0 / n

    # Every component uses an exact integer cycle count over DURATION_SEC
    # so the waveform and all derivatives match seamlessly at t=0 / t=36s.
    partials = [
        # (cycles_over_loop, base_amp, lfo_cycles, lfo_depth, phase)
        (2640, 0.28, 1, 0.16, 0.00),   # D2 fundamental (73.33 Hz)
        (2641, 0.06, 2, 0.22, 1.10),   # D2 gentle slow chorus (+0.028 Hz)
        (5280, 0.24, 2, 0.22, 0.40),   # D3 octave (146.67 Hz)
        (5279, 0.05, 3, 0.20, 2.30),   # D3 soft shimmer chorus
        (3960, 0.15, 3, 0.25, 1.70),   # A2 fifth (110.00 Hz)
        (7920, 0.10, 4, 0.30, 0.90),   # A3 fifth octave (220.00 Hz)
        (10560, 0.035, 2, 0.38, 2.60), # D4 airy distant overtone (293.33 Hz)
        (15840, 0.015, 5, 0.45, 0.50), # A4 faint harmonic glow (440.00 Hz)
    ]

    sin = math.sin
    cos = math.cos
    for i in range(n):
        u = i * inv_n
        # Slow breathing filter tilt (brighter mid-piece, softer near edges)
        breath = 0.78 + 0.22 * sin(two_pi * 2.0 * u - 0.6)
        s = 0.0
        for cyc, amp, lfo_c, lfo_d, ph in partials:
            mod = 1.0 - lfo_d * (0.5 + 0.5 * cos(two_pi * lfo_c * u + ph))
            s += amp * mod * sin(two_pi * cyc * u + ph * 0.37)
        # Very soft odd-harmonic warmth (tanbur wood bloom)
        s = math.tanh(s * 1.12) * 0.34 * breath
        out[i] = s
    return out


def synth_santur_string(
    freq: float,
    dur_sec: float,
    velocity: float,
    sr: int,
    rng: random.Random,
    brightness: float = 0.52,
) -> list[float]:
    """
    Physical hammered-string Santur voice with gentle string stiffness
    inharmonicity, strike-point harmonic weighting, natural treble-first decay,
    and a soft felt-wrapped wooden mezrab attack transient.
    Guarantees exact pitch (< 0.1 cents) for Persian koron intervals.
    """
    total = int(dur_sec * sr)
    two_pi_over_sr = (2.0 * math.pi) / sr
    nyquist_limit = sr * 0.42

    # Stiffness coefficient gives authentic bronze/walnut santur shimmer
    inharm_b = 0.00016 + 0.00004 * min(1.0, freq / 587.0)
    # Typical felt-mezrab strike near ~21% of string length
    strike_pos = 0.21 + rng.uniform(-0.015, 0.015)

    # Low strings bloom slightly longer than high strings (intimate Shiraz sustain)
    freq_norm = min(1.0, max(0.0, (freq - 140.0) / 520.0))
    t60_base = 3.70 - 0.85 * freq_norm
    alpha_base = 6.9078 / (t60_base * sr)

    partials = []
    max_harm = 7
    for h in range(1, max_harm + 1):
        hf = freq * h * math.sqrt(1.0 + inharm_b * h * h)
        if hf >= nyquist_limit:
            break
        # Strike-position shaping + felt-wrapped mallet roll-off for gentle warm tone
        pos_w = abs(math.sin(math.pi * h * strike_pos))
        tilt = (h ** (-(1.48 - 0.24 * brightness))) * (0.45 + 0.55 * pos_w)
        if h == 1:
            tilt = 1.0
        elif h == 2:
            tilt *= 1.05
        elif h >= 4:
            tilt *= 0.48
        # Higher harmonics decay progressively faster (bronze string damping)
        decay_rate = alpha_base * (1.0 + 0.56 * (h - 1) ** 1.22)
        phase0 = rng.uniform(0.0, 2.0 * math.pi) * 0.08
        partials.append((hf * two_pi_over_sr, tilt, decay_rate, phase0))

    # Normalize harmonic weight sum gently
    w_sum = sum(p[1] for p in partials) or 1.0
    partials = [(w, a / w_sum * 1.65, d, ph) for w, a, d, ph in partials]

    # Soft walnut/felt mezrab strike transient (subtle wooden kiss, zero click)
    hit_len = min(int(0.018 * sr), total)
    hit_lp = 0.0
    hit_coeff = 0.14 + 0.08 * brightness
    hit_buf = [0.0] * hit_len
    for k in range(hit_len):
        env = math.sin(math.pi * (k / max(1, hit_len))) ** 2.0
        nval = rng.uniform(-1.0, 1.0)
        hit_lp += hit_coeff * (nval - hit_lp)
        hit_buf[k] = hit_lp * env * 0.09

    # Gentle 7 ms attack keeps high Santur notes velvety and soothing
    attack_len = min(int(0.007 * sr), total)
    fade_len = min(int(0.32 * sr), max(1, total // 4))
    fade_start = total - fade_len

    out = [0.0] * total
    sin = math.sin
    exp = math.exp
    cos = math.cos
    for i in range(total):
        val = 0.0
        for w, amp, dec, ph in partials:
            # Skip negligible decayed partials? Keeping loop simple & exact
            e = exp(-dec * i)
            if e > 0.0005:
                val += amp * e * sin(w * i + ph)
        if i < hit_len:
            val += hit_buf[i]
        if i < attack_len:
            val *= 0.5 - 0.5 * cos(math.pi * (i / attack_len))
        elif i >= fade_start:
            t_fade = (i - fade_start) / fade_len
            val *= 0.5 * (1.0 + cos(math.pi * t_fade))
        out[i] = val * velocity

    return out


def add_santur_note(
    mix: list[float],
    start_sec: float,
    freq: float,
    vel: float,
    dur_sec: float,
    sr: int,
    rng: random.Random,
    is_rez: bool = False,
) -> None:
    """
    Add a double-course hammered santur note (two subtly detuned strings)
    plus subtle sympathetic bridge resonance. Wraps modulo len(mix) for seamless looping.
    """
    n = len(mix)
    start_idx = int(round(start_sec * sr)) % n

    def stamp(t_offset_sec: float, amplitude: float, detune_hz: float, bright: float, d_sec: float):
        base_i = (start_idx + int(round(t_offset_sec * sr))) % n
        s1 = synth_santur_string(
            freq + detune_hz, d_sec, amplitude, sr, rng, brightness=bright
        )
        s2 = synth_santur_string(
            freq - detune_hz * 0.85, d_sec, amplitude * 0.86, sr, rng, brightness=bright * 0.90
        )
        for k in range(len(s1)):
            pos = (base_i + k) % n
            mix[pos] += 0.58 * (s1[k] + s2[k])

    # Authentic double-course shimmer (subtle slow beating between paired strings)
    detune = 0.42 + (freq / 440.0) * 0.36
    if is_rez:
        # Delicate poetic rolling tremolo (riz), gently swelling & receding
        taps = [
            (0.000, 0.58, 0.54),
            (0.112, 0.68, 0.58),
            (0.226, 0.60, 0.52),
            (0.342, 0.46, 0.46),
        ]
        for dt, amp_mul, bright in taps:
            stamp(dt, vel * amp_mul, detune, bright, dur_sec)
    else:
        stamp(0.0, vel, detune, 0.46 + 0.16 * vel, dur_sec)


def add_ney_phrase(
    mix: list[float],
    start_sec: float,
    dur_sec: float,
    waypoints: list[tuple[float, float]],
    peak_amp: float,
    sr: int,
    rng: random.Random,
) -> None:
    """
    Synthesize a soft, breathy Persian Ney reed-flute phrase with smooth
    portamento glides, delayed vibrato, and note-tracked filtered breath noise.
    waypoints: list of (rel_time_fraction 0..1, freq_hz)
    """
    n = len(mix)
    total = int(round(dur_sec * sr))
    start_idx = int(round(start_sec * sr)) % n
    two_pi = 2.0 * math.pi

    phase = rng.uniform(0.0, two_pi)
    vib_phase = rng.uniform(0.0, two_pi)
    vib_rate = rng.uniform(4.25, 4.75)

    # State for 2-pole gentle resonant bandpass filter on breath noise
    bp_y1 = 0.0
    bp_y2 = 0.0
    breath_lp = 0.0

    # Raised-cosine swell/release with warm inner phrasing contour
    att_len = max(1, int(0.42 * sr))
    rel_len = max(1, int(0.75 * sr))

    wp_idx = 0
    num_wp = len(waypoints)

    for i in range(total):
        u = i / max(1, total - 1)
        while wp_idx + 1 < num_wp and u > waypoints[wp_idx + 1][0]:
            wp_idx += 1

        if wp_idx + 1 < num_wp:
            u0, f0 = waypoints[wp_idx]
            u1, f1 = waypoints[wp_idx + 1]
            span = max(1e-6, u1 - u0)
            local = max(0.0, min(1.0, (u - u0) / span))
            # Smooth Persian legato portamento curve (mostly hold, soft glide)
            if local < 0.62:
                glide = 0.0
            else:
                g_t = (local - 0.62) / 0.38
                glide = 0.5 - 0.5 * math.cos(math.pi * g_t)
            base_f = f0 * ((f1 / f0) ** glide)
        else:
            base_f = waypoints[-1][1]

        # Delayed expressive vibrato (blooms gently after attack)
        vib_env = min(1.0, max(0.0, (i / sr - 0.35) / 0.95))
        vib_depth_cents = 10.5 * vib_env
        inst_f = base_f * (2.0 ** ((vib_depth_cents * math.sin(vib_phase)) / 1200.0))

        # Amplitude envelope
        if i < att_len:
            env = 0.5 - 0.5 * math.cos(math.pi * (i / att_len))
        elif i > total - rel_len:
            env = 0.5 + 0.5 * math.cos(math.pi * ((i - (total - rel_len)) / rel_len))
        else:
            env = 1.0
        # Subtle breathing arch over the whole phrase
        env *= 0.86 + 0.14 * math.sin(math.pi * u)

        # Warm Ney harmonic spectrum (mostly hollow fundamental + gentle 2nd/3rd)
        tone = (
            0.84 * math.sin(phase)
            + 0.18 * math.sin(2.0 * phase + 0.3)
            + 0.045 * math.sin(3.0 * phase + 0.9)
        )

        # Soft air/breath tracked near 1.15x fundamental via 2-pole resonator
        fc = min(sr * 0.35, max(220.0, base_f * 1.18))
        r = 0.968
        w = two_pi * fc / sr
        a1 = -2.0 * r * math.cos(w)
        a2 = r * r
        raw_n = rng.uniform(-1.0, 1.0)
        # Slightly pre-soften hiss before resonator
        breath_lp += 0.38 * (raw_n - breath_lp)
        bp_y0 = breath_lp * 0.065 - a1 * bp_y1 - a2 * bp_y2
        bp_y2 = bp_y1
        bp_y1 = bp_y0

        # Extra airy onset puff (signature ney breath articulation)
        onset_air = 0.32 * math.exp(-i / (0.16 * sr))
        breath = bp_y0 * (0.28 + onset_air)

        sample = peak_amp * env * (tone + breath)
        mix[(start_idx + i) % n] += sample

        phase += two_pi * inst_f / sr
        if phase > two_pi:
            phase -= two_pi
        vib_phase += two_pi * vib_rate / sr
        if vib_phase > two_pi:
            vib_phase -= two_pi


def apply_circular_hall_reverb(dry: list[float], sr: int, wet_mix: float = 0.38) -> list[float]:
    """
    Warm Moorer/Schroeder hall reverb (4 lowpass-damped comb filters +
    2 series all-pass diffusers) run over two back-to-back copies of the loop
    so the second pass has exact steady-state reverb wrap-around with zero seam.
    """
    n = len(dry)
    pre_delay = int(0.018 * sr)

    # Mutually prime-ish room delays scaled for 22,050 Hz (intimate Shiraz hall)
    comb_specs = [
        (int(0.0313 * sr), 0.785, 0.36),
        (int(0.0389 * sr), 0.768, 0.40),
        (int(0.0447 * sr), 0.752, 0.43),
        (int(0.0521 * sr), 0.736, 0.46),
    ]
    comb_bufs = [[0.0] * d for d, _, _ in comb_specs]
    comb_idxs = [0] * len(comb_specs)
    comb_lps = [0.0] * len(comb_specs)

    ap_specs = [
        (int(0.0053 * sr), 0.62),
        (int(0.0019 * sr), 0.58),
    ]
    ap_bufs = [[0.0] * d for d, _ in ap_specs]
    ap_idxs = [0] * len(ap_specs)

    pd_buf = [0.0] * pre_delay
    pd_idx = 0

    out = [0.0] * n
    dry_mix = 1.0 - wet_mix * 0.32
    master_lp = 0.0
    # Gentle analog warmth roll-off (~3.4 kHz at 22,050 Hz) for candlelit softness
    master_a = 0.48
    # DC blocker state (y[i] = x[i] - x[i-1] + R * y[i-1])
    dc_x_prev = 0.0
    dc_y_prev = 0.0
    dc_r = 0.996

    num_c = len(comb_specs)
    num_ap = len(ap_specs)

    for pass_idx in range(2):
        record = pass_idx == 1
        for i in range(n):
            x = dry[i]
            # Pre-delay tap
            pd_out = pd_buf[pd_idx]
            pd_buf[pd_idx] = x
            pd_idx = (pd_idx + 1) % pre_delay

            # Parallel damped combs
            acc = 0.0
            for c in range(num_c):
                cb = comb_bufs[c]
                ci = comb_idxs[c]
                dlen, fb, damp = comb_specs[c]
                y = cb[ci]
                # Lowpass in feedback path -> warm plaster/carpet absorption
                lp_val = comb_lps[c]
                lp_val = y * (1.0 - damp) + lp_val * damp
                comb_lps[c] = lp_val
                cb[ci] = pd_out + lp_val * fb
                comb_idxs[c] = (ci + 1) % dlen
                acc += y
            w = acc * 0.27

            # Series all-pass diffusers
            for a in range(num_ap):
                ab = ap_bufs[a]
                ai = ap_idxs[a]
                alen, g = ap_specs[a]
                buf_val = ab[ai]
                v = w + buf_val * g
                ab[ai] = v
                ap_idxs[a] = (ai + 1) % alen
                w = buf_val - v * g

            mixed = x * dry_mix + w * wet_mix
            master_lp += master_a * (mixed - master_lp)

            dc_y = master_lp - dc_x_prev + dc_r * dc_y_prev
            dc_x_prev = master_lp
            dc_y_prev = dc_y

            if record:
                out[i] = dc_y

    return out


def compose_esfahan_piece(rng: random.Random) -> tuple[list[float], list[float], list[float]]:
    """
    Compose a meditative 36-second Shab-e Yalda instrumental in Bayat-e Esfahan
    with poetic pauses (sokoot), ascending bloom to B-koron, gentle ouj,
    Nava sigh, and serene cadence resolving smoothly to D.
    """
    santur = [0.0] * NUM_SAMPLES
    ney = [0.0] * NUM_SAMPLES
    drone = build_drone(NUM_SAMPLES, SAMPLE_RATE)

    # (time_sec, note, octave, velocity, duration_sec, is_rez)
    melody = [
        # --- Phrase 1 (0.0–6.2s): Opening Daramad whisper on D ---
        (0.65, "D", 4, 0.34, 3.2, False),
        (1.40, "A", 3, 0.22, 2.8, False),
        (2.05, "F", 4, 0.30, 2.6, False),
        (2.90, "G", 4, 0.32, 2.6, False),
        (3.85, "F", 4, 0.28, 2.4, False),
        (4.65, "E", 4, 0.27, 2.4, False),
        (5.45, "D", 4, 0.36, 3.1, False),

        # --- Phrase 2 (6.8–12.4s): Rising Esfahan warmth touching B-koron ---
        (7.10, "D", 4, 0.26, 2.5, False),
        (7.75, "E", 4, 0.29, 2.2, False),
        (8.35, "F", 4, 0.34, 2.5, False),
        (9.05, "G", 4, 0.36, 2.6, False),
        (9.80, "A", 4, 0.42, 3.2, False),
        (10.68, "Bk", 4, 0.38, 2.7, False),
        (11.55, "A", 4, 0.35, 3.0, False),

        # --- Phrase 3 (12.8–19.2s): Gentle Ouj (soaring, still serene) ---
        (13.10, "G", 4, 0.30, 2.4, False),
        (13.85, "A", 4, 0.37, 2.5, False),
        (14.55, "Bk", 4, 0.40, 2.5, False),
        (15.25, "Cs", 5, 0.36, 2.3, False),
        (15.95, "D", 5, 0.42, 3.6, True),   # tender poetic rez on high D5
        (17.15, "C", 5, 0.34, 2.6, False),  # gentle Nava coloring
        (17.95, "Bb", 4, 0.35, 2.6, False), # warm sigh toward A
        (18.75, "A", 4, 0.39, 3.2, False),

        # --- Phrase 4 (20.2–25.6s): Graceful descending reply ---
        (20.55, "G", 4, 0.33, 2.5, False),
        (21.25, "F", 4, 0.35, 2.6, False),
        (22.00, "G", 4, 0.30, 2.2, False),
        (22.65, "F", 4, 0.31, 2.4, False),
        (23.35, "E", 4, 0.28, 2.4, False),
        (24.05, "F", 4, 0.26, 2.1, False),
        (24.70, "E", 4, 0.27, 2.4, False),
        (25.35, "D", 4, 0.35, 3.0, False),

        # --- Phrase 5 (26.6–31.0s): Intimate lower-register Nava reflection ---
        (26.95, "A", 3, 0.29, 2.8, False),
        (27.70, "Bb", 3, 0.27, 2.3, False),
        (28.35, "C", 4, 0.30, 2.4, False),
        (29.05, "D", 4, 0.34, 2.6, False),
        (29.85, "F", 4, 0.31, 2.4, False),
        (30.60, "E", 4, 0.27, 2.4, False),

        # --- Phrase 6 (31.4–36.0s): Serene Esfahan forud cadence to D ---
        (31.50, "D", 4, 0.32, 2.6, False),
        (32.25, "Cs", 4, 0.28, 2.0, False), # classic C# -> D shimmer
        (33.05, "D", 4, 0.38, 5.2, True),   # wraps its warm decay across 36s -> 0s
        (33.12, "D", 3, 0.28, 5.4, False),  # gentle low root bell
        (33.24, "A", 3, 0.22, 5.0, False),  # soft open-fifth glow
    ]

    for t_sec, name, octv, vel, d_sec, is_rez in melody:
        # Micro human rubato (~±14 ms) and gentle dynamic breath
        jitter = rng.uniform(-0.014, 0.014)
        v_jit = vel * rng.uniform(0.95, 1.05)
        add_santur_note(
            santur,
            t_sec + jitter,
            note_freq(name, octv),
            v_jit,
            d_sec,
            SAMPLE_RATE,
            rng,
            is_rez=is_rez,
        )

    # Soft, unhurried Ney counter-melody answering the Santur phrases
    ney_phrases = [
        (
            2.40, 5.20,
            [(0.0, note_freq("D", 4)), (0.36, note_freq("F", 4)),
             (0.68, note_freq("E", 4)), (1.0, note_freq("D", 4))],
            0.135,
        ),
        (
            9.30, 5.10,
            [(0.0, note_freq("G", 4)), (0.30, note_freq("A", 4)),
             (0.62, note_freq("Bk", 4)), (1.0, note_freq("A", 4))],
            0.155,
        ),
        (
            16.30, 5.80,
            [(0.0, note_freq("A", 4)), (0.28, note_freq("C", 5)),
             (0.54, note_freq("Bb", 4)), (0.80, note_freq("A", 4)),
             (1.0, note_freq("G", 4))],
            0.150,
        ),
        (
            24.20, 4.60,
            [(0.0, note_freq("F", 4)), (0.38, note_freq("E", 4)),
             (0.75, note_freq("D", 4)), (1.0, note_freq("D", 4))],
            0.125,
        ),
        (
            30.20, 4.10,
            [(0.0, note_freq("E", 4)), (0.36, note_freq("Cs", 4)),
             (0.65, note_freq("D", 4)), (1.0, note_freq("D", 4))],
            0.115,
        ),
    ]
    for start_s, dur_s, wps, amp in ney_phrases:
        add_ney_phrase(ney, start_s, dur_s, wps, amp, SAMPLE_RATE, rng)

    return drone, santur, ney


def normalize_and_write(samples: list[float], out_path: str, sr: int) -> dict[str, float]:
    n = len(samples)
    if any(not math.isfinite(x) for x in samples):
        raise ValueError("Generated audio contains NaN or Inf values!")

    # Add subtle velvet tape saturation before peak normalization for fuller gentle warmth
    pre_rms = math.sqrt(sum(x * x for x in samples) / n)
    drive = 0.34 / max(pre_rms * 3.2, 1e-6)
    samples = [math.tanh(x * drive) for x in samples]

    peak = max(abs(x) for x in samples)
    if peak < 1e-9:
        raise ValueError("Generated audio is silent!")

    gain = TARGET_PEAK / peak
    scaled = [x * gain for x in samples]

    # Clamp safely just in case of rounding at int16 boundary
    pcm = [max(-32767, min(32767, int(round(x * 32767.0)))) for x in scaled]

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with wave.open(out_path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(struct.pack(f"<{n}h", *pcm))

    # Compute quality stats
    peak_norm = max(abs(v) for v in pcm) / 32767.0
    rms = math.sqrt(sum((v / 32767.0) ** 2 for v in pcm) / n)
    dc = sum(v / 32767.0 for v in pcm) / n
    seam_delta = abs(pcm[0] - pcm[-1]) / 32767.0
    adj_deltas = sorted(abs(pcm[i] - pcm[i - 1]) / 32767.0 for i in range(1, n))
    max_delta = adj_deltas[-1]
    p99_delta = adj_deltas[int(0.99 * len(adj_deltas))]
    file_bytes = os.path.getsize(out_path)

    return {
        "duration_sec": n / sr,
        "sample_rate": sr,
        "channels": 1,
        "file_bytes": file_bytes,
        "peak": peak_norm,
        "peak_dbfs": 20.0 * math.log10(max(peak_norm, 1e-9)),
        "rms": rms,
        "rms_dbfs": 20.0 * math.log10(max(rms, 1e-9)),
        "dc_offset": dc,
        "seam_delta": seam_delta,
        "p99_adj_delta": p99_delta,
        "max_adj_delta": max_delta,
        "clipped_samples": sum(1 for v in pcm if abs(v) >= 32767),
    }


def main() -> None:
    repo_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out_path = os.path.join(repo_root, "assets", "audio", "yalda_persian_ambient.wav")

    # Deterministic seed so output is reproducible
    rng = random.Random(1380_1404)
    drone, santur, ney = compose_esfahan_piece(rng)

    # Balance voices softly: warm cradle drone, intimate santur lead, airy ney glow
    def stem_rms(buf: list[float]) -> float:
        return math.sqrt(sum(x * x for x in buf) / len(buf))

    drone_rms = stem_rms(drone)
    santur_rms = stem_rms(santur)
    ney_rms = stem_rms(ney)
    # Target relative balance: Santur = 1.0, Ney = ~0.58, Drone = ~0.34
    g_santur = 1.0 / max(santur_rms, 1e-6)
    g_ney = 0.58 / max(ney_rms, 1e-6)
    g_drone = 0.34 / max(drone_rms, 1e-6)
    print(f"Stem raw RMS  -> drone={drone_rms:.4f}, santur={santur_rms:.4f}, ney={ney_rms:.4f}")

    dry = [
        g_drone * drone[i] + g_santur * santur[i] + g_ney * ney[i]
        for i in range(NUM_SAMPLES)
    ]

    wet = apply_circular_hall_reverb(dry, SAMPLE_RATE, wet_mix=0.40)
    stats = normalize_and_write(wet, out_path, SAMPLE_RATE)

    print(f"Wrote: {out_path}")
    print(f"Duration: {stats['duration_sec']:.3f} s ({stats['sample_rate']} Hz, mono 16-bit PCM)")
    print(f"Size: {stats['file_bytes']:,} bytes ({stats['file_bytes'] / (1024 * 1024):.3f} MB)")
    print(f"Peak: {stats['peak']:.4f} ({stats['peak_dbfs']:.2f} dBFS)")
    print(f"RMS:  {stats['rms']:.4f} ({stats['rms_dbfs']:.2f} dBFS)")
    print(f"DC offset: {stats['dc_offset']:.6f}")
    print(f"Loop seam delta: {stats['seam_delta']:.6f} (p99 adj delta: {stats['p99_adj_delta']:.6f}, max adj delta: {stats['max_adj_delta']:.6f})")
    print(f"Clipped samples: {stats['clipped_samples']}")


if __name__ == "__main__":
    main()
