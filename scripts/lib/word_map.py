"""Shared helpers for meaning-clip word timings (aligner.py, align-meaning-whisper.py,
align-istiadhah-meaning.py).

  wlen(word, lang)            a word's "size" in letters, for spreading time over words.
                              en/ta keep the old rule (\\w plus the Tamil block) so their
                              timings stay byte-identical; hi/id/ur/bn count every letter
                              AND combining mark (Devanagari/Bengali vowel signs, Urdu
                              diacritics), which \\w drops.
  map_proportional(words, heard, lang)
                              the old Isti'adhah mapping: one to one when the counts
                              match, else by each word's share of the letters along the
                              heard timeline. Kept for en/ta.
  map_by_letters(words, heard, lang)
                              the new-language mapping: the letters of the text the clip
                              reads are matched to the letters Whisper heard (difflib), so
                              a word Whisper split, joined or misspelt still lands where it
                              was said. Returns (timings, match ratio 0..1); below
                              MIN_MATCH it falls back to map_proportional.
  widen_short(timings, min_d) Whisper's word times step in 20 ms and give short
                              particles ("نے", "کر") 0-40 ms: such a word borrows
                              from a longer neighbour so it lights for min_d.

`heard` is Whisper's word list: [(text, start, end), ...]. Timings are
[[word, begin, end], ...], one per word of `words`, monotonic.
"""
import difflib
import re
import unicodedata

LEGACY_LANGS = ("en", "ta")
MIN_MATCH = 0.5


def wlen(w, lang=None):
    if lang in LEGACY_LANGS or lang is None:
        return max(1, len(re.sub(r"[^\w஀-௿]", "", w)))
    return max(1, sum(1 for ch in w if unicodedata.category(ch)[0] in "LMN"))


def norm_letters(w):
    """Letters / marks / digits only, NFC, case-folded — what is compared."""
    w = unicodedata.normalize("NFC", w).casefold()
    return "".join(ch for ch in w if unicodedata.category(ch)[0] in "LMN")


def map_proportional(words, heard, lang=None):
    if not heard:
        return [[w, 0.0, 0.0] for w in words]
    if len(words) == len(heard):
        return [[w, round(b, 3), round(e, 3)] for w, (_, b, e) in zip(words, heard)]
    marks, total = [], 0
    for hw, b, e in heard:
        marks.append((total, b))
        total += wlen(hw, lang)
        marks.append((total, e))

    def at(frac):
        pos = frac * total
        for (p0, t0), (p1, t1) in zip(marks, marks[1:]):
            if p0 <= pos <= p1:
                return t0 if p1 == p0 else t0 + (t1 - t0) * (pos - p0) / (p1 - p0)
        return marks[-1][1]

    shown_total = sum(wlen(w, lang) for w in words)
    out, done = [], 0
    for w in words:
        b = at(done / shown_total)
        done += wlen(w, lang)
        out.append([w, round(b, 3), round(at(done / shown_total), 3)])
    return out


def _letter_times(heard):
    """Each heard letter → (start, end), spread evenly inside its Whisper word."""
    letters, times = [], []
    for hw, b, e in heard:
        s = norm_letters(hw)
        if not s:
            continue
        step = (e - b) / len(s) if e > b else 0.0
        for i, ch in enumerate(s):
            letters.append(ch)
            times.append((b + i * step, b + (i + 1) * step))
    return "".join(letters), times


def map_by_letters(words, heard, lang=None):
    """(timings, ratio). ratio = matched letters / letters of `words`."""
    if not heard or not words:
        return map_proportional(words, heard, lang), 0.0
    hs, htimes = _letter_times(heard)
    spans, ws = [], []
    for w in words:
        s = norm_letters(w)
        spans.append((len(ws), len(ws) + len(s)))
        ws.extend(s)
    ws = "".join(ws)
    if not ws or not hs:
        return map_proportional(words, heard, lang), 0.0
    sm = difflib.SequenceMatcher(None, ws, hs, autojunk=False)
    # text letter index → heard letter index, from the matching blocks
    m = [None] * len(ws)
    matched = 0
    for a, b, n in sm.get_matching_blocks():
        for k in range(n):
            m[a + k] = b + k
        matched += n
    ratio = matched / len(ws)
    if ratio < MIN_MATCH:
        return map_proportional(words, heard, lang), ratio

    # Time at a text-letter boundary (0..len(ws)): from matched neighbours,
    # interpolated by letter position between the nearest matched ones.
    def t_start(i):
        return htimes[m[i]][0]

    def t_end(i):
        return htimes[m[i]][1]

    known = [(i, t_start(i), t_end(i)) for i in range(len(ws)) if m[i] is not None]
    first_t, last_t = heard[0][1], heard[-1][2]

    def boundary(pos):
        """Time at the gap before text letter `pos` (pos == len → after the last)."""
        prev = next_ = None
        lo, hi = 0, len(known) - 1
        # last known with index < pos, first known with index >= pos
        while lo <= hi:
            mid = (lo + hi) // 2
            if known[mid][0] < pos:
                prev = known[mid]
                lo = mid + 1
            else:
                next_ = known[mid]
                hi = mid - 1
        if next_ is not None and next_[0] == pos:
            if prev is not None and prev[0] == pos - 1:
                return (prev[2] + next_[1]) / 2 if next_[1] - prev[2] < 0.25 else next_[1]
            return next_[1]
        if prev is not None and prev[0] == pos - 1 and next_ is None:
            return prev[2]
        p_i, p_t = (prev[0] + 1, prev[2]) if prev is not None else (0, first_t)
        n_i, n_t = (next_[0], next_[1]) if next_ is not None else (len(ws), last_t)
        if n_i == p_i:
            return p_t
        return p_t + (n_t - p_t) * (pos - p_i) / (n_i - p_i)

    out = []
    for w, (a, b) in zip(words, spans):
        if a == b:  # nothing to say (all punctuation)
            t = out[-1][2] if out else first_t
            out.append([w, t, t])
            continue
        begin = boundary(a)
        # end: the end of its last letter if matched, else the gap after it
        end = t_end(b - 1) if m[b - 1] is not None else boundary(b)
        out.append([w, begin, max(begin, end)])
    return monotonic(out), ratio


def monotonic(ws):
    out = []
    last = 0.0
    for w, b, e in ws:
        b = max(b, last)
        e = max(e, b)
        out.append([w, round(b, 3), round(e, 3)])
        last = e
    return out


COLLAPSED = 0.06  # a word shorter than this lights for no time (meaning-timings-check.mjs)
MIN_PER_LETTER = 0.045  # s per letter below which a stretch is too squeezed to be speech


def respread_collapsed(ws, lang=None, start_t=0.0, end_t=None):
    """Where Whisper skipped a stretch of a long clip (or stopped early), the
    words it did not hear pile up on one instant. Each run of collapsed words
    is widened, one neighbour at a time, until its stretch of time gives at
    least MIN_PER_LETTER s per letter, and its words are then spread over that
    stretch by letters. A run at the end runs to `end_t` (the speech end).
    Words Whisper heard well are left as they are."""
    ws = [list(w) for w in monotonic(ws)]
    n = len(ws)
    if n == 0:
        return ws
    end_t = ws[-1][2] if end_t is None else max(end_t, ws[-1][2])
    lens = [wlen(w[0], lang) for w in ws]
    i = 0
    while i < n:
        if ws[i][2] - ws[i][1] >= COLLAPSED:
            i += 1
            continue
        j = i
        while j + 1 < n and ws[j + 1][2] - ws[j + 1][1] < COLLAPSED:
            j += 1
        if i == j and 0 < i < n - 1:  # a lone short particle: widen_short handles it
            i += 1
            continue
        a, b = i, j

        def span(a, b):
            t0 = ws[a - 1][2] if a > 0 else start_t
            t1 = ws[b + 1][1] if b + 1 < n else end_t
            return t0, t1

        while True:
            t0, t1 = span(a, b)
            if t1 - t0 >= MIN_PER_LETTER * sum(lens[a:b + 1]) or (a == 0 and b == n - 1):
                break
            # take in the neighbour that gives more time per letter
            if a > 0 and (b + 1 >= n or ws[a - 1][2] - ws[a - 1][1] >= ws[b + 1][2] - ws[b + 1][1]):
                a -= 1
            elif b + 1 < n:
                b += 1
            else:
                a -= 1
        t0, t1 = span(a, b)
        tot = sum(lens[a:b + 1])
        t = t0
        for k in range(a, b + 1):
            d = (t1 - t0) * lens[k] / tot if tot else 0
            ws[k][1], ws[k][2] = round(t, 3), round(t + d, 3)
            t += d
        i = b + 1
    return monotonic(ws)


def widen_short(ws, min_d=0.1):
    """Each word shorter than min_d takes time from the next word (else the
    previous one) when that neighbour stays >= min_d. Order is kept."""
    ws = [list(w) for w in ws]
    for i, w in enumerate(ws):
        need = min_d - (w[2] - w[1])
        if need <= 0:
            continue
        nxt = ws[i + 1] if i + 1 < len(ws) else None
        prv = ws[i - 1] if i else None
        if nxt is not None and nxt[1] >= w[2] - 1e-9 and (nxt[2] - nxt[1]) - need >= min_d:
            w[2] = round(w[2] + need, 3)
            nxt[1] = max(nxt[1], w[2])
        elif prv is not None and prv[2] <= w[1] + 1e-9 and (prv[2] - prv[1]) - need >= min_d:
            w[1] = round(w[1] - need, 3)
            prv[2] = min(prv[2], w[1])
    return monotonic(ws)
