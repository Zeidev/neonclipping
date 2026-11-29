"""Speed modes: Fast, Balanced, Best. One list says which feature runs in which mode and how heavy it is.

Creator's rule (24 Nov): most people use Fast, so everything light runs in Fast; medium-load features join in Balanced; the heaviest
only in Best. Any single feature can still be switched on or off by hand in any mode ("What runs" tiles), so a weak PC can stay
fast and a strong PC can add one heavy thing without going to Best.
"""
MODES = ('fast', 'balanced', 'deep')
LABELS = {'fast': 'Hızlı', 'balanced': 'Dengeli', 'deep': 'En iyi'}

# key, name, one plain line, load (light / medium / heavy), modes it is on in by default
CATALOG = [
    ('hinglish', 'Hinglish altyazılar', 'Hintçe, Latin harfleriyle, sohbet üslubunda (ja raha hoon).', 'light', MODES),
    ('your_words', 'Senin kelimelerin', 'Bir kez düzelttiğin adlar ve kelimeler her seferinde doğru yazılır.', 'light', MODES),
    ('full_thought', 'Temiz sonlar', 'Klipler cümlenin bittiği yerde biter, asla "aur" veya "matlab" üzerinde kesilmez.', 'light', MODES),
    ('game_aware', 'Oyunu tanır', 'GTA 6, BGMI, Free Fire... bilir: daha iyi kancalar ve oyun hashtag\'leri.', 'light', MODES),
    ('post_text', 'Paylaşım metni', 'Vurucu kelimeler altyazıda parlar; hashtag\'ler ve tek satır açıklama hazır.', 'light', MODES),
    ('most_replayed', 'En çok tekrar izlenen', 'Popüler videolarda YouTube\'un "en çok tekrar izlenen" tepelerini kullanır.', 'light', MODES),
    ('game_sounds', 'Oyun sesleri', 'Silah sesleri, patlamalar ve çarpmalar sayılır, yayıncı sessiz olsa bile.', 'light', MODES),
    ('chat_replay', 'Sohbet tekrarı', 'Bitmiş yayının sohbetini okur: nerede patladı ve neden (komik, heyecan, fail).', 'light', MODES),
    ('skip_frozen', 'Donmuş ekranları atla', 'Reklam, "hemen dönüyorum" veya yükleme ekranlarından klip çıkmaz.', 'light', MODES),
    ('rerank', 'En iyileri karşılaştır', 'AI seçmeden önce en iyi anları yan yana karşılaştırır.', 'light', MODES),
    ('caption_fix', 'AI yazım düzeltmesi', 'AI altyazıdaki sayıları, adları ve yazımları kelime kelime düzeltir.', 'medium', ('balanced', 'deep')),
    ('whole_pass', 'AI her şeyi okur', 'AI konuşmanın tamamını okur, böylece sessiz komik satırlar kaçmaz.', 'medium', ('balanced', 'deep')),
    ('fair_order', 'Adil karşılaştırma', 'Karşılaştırma ters sırayla iki kez yapılır, hiçbir klip sonuncu olduğu için kaybetmez.', 'heavy', ('deep',)),
    ('facecam_check', 'Facecam doğrula', 'Kuruluysa tek bir facecam kırpmasını yerel Gemma görüntü modeliyle kontrol eder.', 'medium', ()),
    ('face_reaction', 'Facecam tepkileri', 'İsteğe bağlı En iyi modu ipucu: tek karede görünen gülüş veya şaşkınlık.', 'heavy', ()),
    ('deep_scan', 'Tüm videoyu tara', 'Tüm videoyu indirir ve her kareyi hareket için tarar (yavaş, en kapsamlı).', 'heavy', ('deep',)),
]
KEYS = [row[0] for row in CATALOG]


def resolve(mode, overrides=None):
    """{feature: bool} for a request. Unknown keys and non-bool values in `overrides` are ignored."""
    mode = mode if mode in MODES else 'fast'
    flags = {key: mode in modes for key, _n, _l, _w, modes in CATALOG}
    for key, value in (overrides or {}).items() if isinstance(overrides, dict) else ():
        if key in flags and isinstance(value, bool):
            flags[key] = value
    return flags


def catalog():
    return {'modes': [{'key': m, 'label': LABELS[m]} for m in MODES],
            'features': [{'key': k, 'name': n, 'line': l, 'load': w, 'modes': list(ms)} for k, n, l, w, ms in CATALOG]}


def attach(app):
    @app.get('/modes')
    def list_modes():
        return catalog()
