# make_cues.py — SATU-SATUNYA sumber timing. Membaca durasi dan envelope VO
# dari vo/segN.wav serta teks dari vo_text/segN.txt, menyusun segmen, shot,
# event, SFX, word timings, caption chunks, dan music config ke src/cues.json.
import json
import math
import re
import subprocess
import wave
import numpy as np

FPS = 30
HEAD = 2.5          # opening title beat sebelum VO pertama
GAP = 0.9           # jeda antar segmen — shot sebelumnya HOLD selama jeda (anti-blip)
TAIL = 6.0          # tahan end-card setelah VO terakhir
NUM_SEGS = 17


def probe_dur(path):
    out = subprocess.check_output([
        'ffprobe', '-v', 'error', '-show_entries',
        'format=duration', '-of', 'csv=p=0', path,
    ])
    return float(out.decode().strip())


def load_mono_wav(path):
    with wave.open(path, 'rb') as wf:
        sr = wf.getframerate()
        ch = wf.getnchannels()
        sw = wf.getsampwidth()
        raw = wf.readframes(wf.getnframes())
    if sw == 2:
        x = np.frombuffer(raw, dtype=np.int16).astype(np.float64) / 32768.0
    elif sw == 4:
        x = np.frombuffer(raw, dtype=np.int32).astype(np.float64) / 2147483648.0
    else:
        raise ValueError(f"Unsupported sample width {sw} in {path}")
    if ch > 1:
        x = x.reshape(-1, ch).mean(axis=1)
    return sr, x


def find_speech_spans(x, sr, seg_dur):
    """Deteksi rentang bicara aktif dari short-window RMS + merge jeda pendek."""
    win = max(1, int(0.02 * sr))
    hop = max(1, int(0.01 * sr))
    if len(x) <= win:
        return [[0.0, seg_dur]]

    # Sliding RMS via cumulative sum untuk efisiensi dan akurasi
    sq = np.concatenate(([0.0], np.cumsum(x * x)))
    idx = np.arange(0, len(x) - win + 1, hop)
    rms = np.sqrt(np.maximum(0.0, (sq[idx + win] - sq[idx]) / win))

    peak = float(np.percentile(rms, 95))
    thr = max(peak * 0.08, 0.005)
    active = rms > thr

    spans = []
    in_span = False
    st = 0
    dt = hop / sr
    for k, flag in enumerate(active):
        if flag and not in_span:
            st = k
            in_span = True
        elif not flag and in_span:
            spans.append([st * dt, k * dt + (win / sr) * 0.5])
            in_span = False
    if in_span:
        spans.append([st * dt, min(seg_dur, len(active) * dt + win / sr)])

    # Merge jeda pendek (< 0.12s) dan buang blip noise (< 0.04s)
    merged = []
    for sp in spans:
        a = max(0.0, sp[0])
        b = min(seg_dur, sp[1])
        if merged and a - merged[-1][1] < 0.12:
            merged[-1][1] = max(merged[-1][1], b)
        elif b - a >= 0.04:
            merged.append([a, b])

    if not merged:
        return [[0.0, seg_dur]]
    return merged


def word_weight(token):
    """Bobot durasi bicara berdasarkan jumlah gugus vokal + panjang huruf."""
    clean = re.sub(r'[^a-zA-Z0-9]', '', token)
    if not clean:
        return 1.0
    vowels = len(re.findall(r'[aeiouyAEIOUY]+', clean))
    return max(1.0, vowels * 1.15 + len(clean) * 0.25)


def trailing_pause_class(token):
    """Kembalikan ('sentence' | 'clause' | None) berdasar tanda baca akhir kata."""
    stripped = token.rstrip('"\'')
    if stripped.endswith(('.', '!', '?')):
        return 'sentence'
    if stripped.endswith((',', ';', ':', '-', '—')):
        return 'clause'
    if token.endswith(('"', "'")) and not token.startswith(('"', "'")):
        return 'clause'
    return None


def align_words_to_spans(words, spans):
    """Pasangkan kata ke speech spans via DP dengan mempertimbangkan laju bicara & jeda tanda baca."""
    m = len(words)
    k = len(spans)
    if k == 1 or m < k:
        return [([spans[0][0], spans[-1][1]], 0, m)]

    weights = [word_weight(w) for w in words]
    p_scores = []
    for w in words:
        pc = trailing_pause_class(w)
        p_scores.append(1.0 if pc == 'sentence' else (0.55 if pc == 'clause' else 0.0))

    w_tot = sum(weights)
    d_tot = sum(max(0.05, b - a) for a, b in spans)
    avg_rate = d_tot / max(1e-6, w_tot)

    # Prefix sum bobot kata
    pref = [0.0] * (m + 1)
    for i in range(m):
        pref[i + 1] = pref[i] + weights[i]

    inf = 1e18
    dp = [[inf] * (m + 1) for _ in range(k)]
    back = [[-1] * (m + 1) for _ in range(k)]

    d0 = max(0.05, spans[0][1] - spans[0][0])
    gap0 = max(0.0, spans[1][0] - spans[0][1])
    for i in range(1, m - (k - 1) + 1):
        ws = pref[i] - pref[0]
        rate_cost = math.log(d0 / max(0.05, ws * avg_rate)) ** 2
        pause_cost = (1.0 - p_scores[i - 1]) * (1.2 + 1.5 * min(1.0, gap0))
        dp[0][i] = rate_cost + pause_cost

    for s in range(1, k):
        ds = max(0.05, spans[s][1] - spans[s][0])
        gaps = max(0.0, spans[s + 1][0] - spans[s][1]) if s + 1 < k else 0.0
        for i in range(s + 1, m - (k - 1 - s) + 1):
            best_c = inf
            best_p = -1
            for prev in range(s, i):
                ws = pref[i] - pref[prev]
                rate_cost = math.log(ds / max(0.05, ws * avg_rate)) ** 2
                pause_cost = (1.0 - p_scores[i - 1]) * (1.2 + 1.5 * min(1.0, gaps)) if s < k - 1 else 0.0
                c = dp[s - 1][prev] + rate_cost + pause_cost
                if c < best_c:
                    best_c = c
                    best_p = prev
            dp[s][i] = best_c
            back[s][i] = best_p

    groups = [None] * k
    cur = m
    for s in range(k - 1, -1, -1):
        prev = 0 if s == 0 else back[s][cur]
        groups[s] = (spans[s], prev, cur)
        cur = prev
    return groups


def estimate_seg_words(seg):
    """Hitung timing per kata dari envelope WAV segmen; jamin monoton & non-overlapping."""
    sr, x = load_mono_wav(seg['file'])
    seg_dur = seg['dur']
    spans = find_speech_spans(x, sr, seg_dur)
    tokens = seg['text'].split()
    if not tokens:
        return []

    groups = align_words_to_spans(tokens, spans)
    raw_words = []
    for (a, b), i0, i1 in groups:
        span_dur = max(0.02 * (i1 - i0), b - a)
        sub_tokens = tokens[i0:i1]
        sub_weights = [word_weight(t) for t in sub_tokens]
        w_sum = sum(sub_weights)

        # Jeda internal jika ada tanda baca di dalam satu span kontinu
        pauses = []
        for idx, tok in enumerate(sub_tokens):
            if idx == len(sub_tokens) - 1:
                pauses.append(0.0)
            else:
                pc = trailing_pause_class(tok)
                pauses.append(0.14 if pc == 'sentence' else (0.06 if pc == 'clause' else 0.0))

        p_sum = sum(pauses)
        max_pause_budget = span_dur * 0.25
        if p_sum > max_pause_budget and p_sum > 0:
            scale = max_pause_budget / p_sum
            pauses = [p * scale for p in pauses]
            p_sum = max_pause_budget

        speech_budget = max(0.02 * len(sub_tokens), span_dur - p_sum)
        cur_t = a
        for tok, wt, pause in zip(sub_tokens, sub_weights, pauses):
            dur_w = speech_budget * (wt / w_sum)
            t0 = cur_t
            t1 = min(b, t0 + dur_w)
            raw_words.append((t0, t1, tok))
            cur_t = t1 + pause

    # Konversi ke waktu global & enforce monoton + non-overlapping setelah pembulatan
    seg_start = seg['start']
    seg_end = round(seg_start + seg_dur, 3)
    out = []
    prev_t1 = seg_start
    n_tok = len(raw_words)
    for idx, (lt0, lt1, tok) in enumerate(raw_words):
        t0 = round(seg_start + lt0, 3)
        t1 = round(seg_start + lt1, 3)
        t0 = max(prev_t1, t0)
        # Sisakan ruang minimal 0.02s per kata tersisa jika mendekati akhir segmen
        max_end = round(seg_end - 0.02 * (n_tok - 1 - idx), 3)
        t0 = min(t0, round(max_end - 0.02, 3))
        t1 = max(round(t0 + 0.02, 3), min(t1, max_end))
        out.append(dict(seg=seg['i'], t0=t0, t1=t1, text=tok))
        prev_t1 = t1
    return out



import json as _json
meta=_json.load(open('segments.json'))
segs=[]; t=HEAD
for i in range(1,NUM_SEGS+1):
    text=open(f'vo_text/seg{i}.txt').read().strip(); d=probe_dur(f'vo/seg{i}.wav')
    segs.append(dict(i=i,start=round(t,3),dur=round(d,3),text=text,file=f'vo/seg{i}.wav',voice=meta[i-1]['voice'])); t+=d+GAP
total=round(t-GAP+TAIL,3); S={s['i']:s for s in segs}
SHOT_SEGS={1:[1],2:[2,3],3:[4,5],4:[6,7],5:[8],6:[9,10],7:[11,12,13],8:[14,15],9:[16,17],10:[]}
end_card_start=round(total-TAIL,3); shots=[]; ids=sorted(SHOT_SEGS)
for k,sid in enumerate(ids):
    if sid==10: shots.append(dict(id=sid,start=end_card_start,end=total,segs=[])); continue
    first=S[SHOT_SEGS[sid][0]]; start=0.0 if sid==1 else first['start']
    end=end_card_start if sid==9 else S[SHOT_SEGS[ids[k+1]][0]]['start']
    shots.append(dict(id=sid,start=round(start,3),end=round(end,3),segs=SHOT_SEGS[sid]))
words=[]; words_by_seg={}
for s in segs:
    w=estimate_seg_words(s); words.extend(w); words_by_seg[s['i']]=w
chunks=[dict(t0=w['t0'],t1=w['t1'],text=w['text']) for w in words]
def norm_tok(tok): return re.sub(r"^[^a-zA-Z0-9']+|[^a-zA-Z0-9']+$",'',tok).lower()
def find_word(seg_num,target,occurrence=1):
    targets=[norm_tok(p) for p in target.split() if norm_tok(p)]; w_list=words_by_seg.get(seg_num,[]); normed=[norm_tok(w['text']) for w in w_list]; hits=0
    for idx in range(len(normed)-len(targets)+1):
        if normed[idx:idx+len(targets)]==targets:
            hits+=1
            if hits==occurrence: return w_list[idx]['t0']
    return None
def find_or(seg_num,target,fallback,occurrence=1):
    r=find_word(seg_num,target,occurrence); return round(r if r is not None else fallback,3)
ev=dict(title=0.0,head_end=HEAD,
 rule12_at=find_or(5,'Rule one',S[5]['start']),
 sunset_at=S[6]['start'], rule3_at=S[8]['start'],
 counter_at=S[9]['start'], seven_at=find_or(10,'seven',S[10]['start']),
 voicenote_at=S[12]['start'], thanks_at=find_or(13,'thank',S[13]['start']),
 third_at=S[14]['start'], sign_at=find_or(15,'Aetheriszk',S[15]['start']),
 mirror_at=S[16]['start'], eight_at=find_or(17,'eight',S[17]['start']),
 red_on=S[14]['start'], end_at=end_card_start)
sfx=[]
def add(tt,ty,**kw): sfx.append(dict(t=round(tt,3),type=ty,**kw))
add(0.0,'buzz',d=total,gain=0.07)
add(S[6]['start'],'rain',d=max(0.1,end_card_start-S[6]['start']),gain=0.18)
for tt in [0.5,1.5,S[6]['start'],S[8]['start'],ev['seven_at'],ev['thanks_at']]: add(tt,'tick',gain=0.4)
for tt in [ev['thanks_at'],ev['sign_at'],ev['eight_at']]: add(tt,'sting',gain=0.8)
add(ev['mirror_at']-0.28,'flicker',gain=0.5); add(ev['mirror_at'],'pop_on',gain=0.6)
for sh in shots[1:]:
    if sh['id']==10: add(end_card_start,'thud',gain=0.5)
    else: add(sh['start']-0.18,'whoosh',d=0.36,gain=0.3)
music=dict(bpm=60,drone_from=0.0,swell_at=ev['red_on'],final=end_card_start)
cues=dict(dur=total,fps=FPS,segs=segs,shots=shots,ev=ev,sfx=sfx,words=words,chunks=chunks,music=music)
json.dump(cues,open('src/cues.json','w'),indent=1)
print(f"cues ok dur={total} words={len(words)}"); print(shots); print(ev)
