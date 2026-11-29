"""Caption languages. Whisper (the local speech model) understands about 99 languages; this is the list shown in the menu.

'hinglish' is not a Whisper language: it means Hindi speech written in English letters and is handled in captions.py.
Captions are burned in with the fonts installed on your computer, so scripts your system has no font for (some Indic, Arabic, Thai,
CJK) may show empty boxes; right-to-left languages (Arabic, Persian, Hebrew, Urdu) get basic support only.
"""
SPECIAL = {'hinglish': 'Hinglish (Hintçe, Latin harfleriyle)'}
# (code, name as spoken, English name)
MORE = [
    ('ur', 'اردو', 'Urduca'), ('bn', 'বাংলা', 'Bengalce'), ('ta', 'தமிழ்', 'Tamilce'), ('te', 'తెలుగు', 'Telugu'), ('mr', 'मराठी', 'Marathi'),
    ('gu', 'ગુજરાતી', 'Gujarati'), ('kn', 'ಕನ್ನಡ', 'Kannada'), ('ml', 'മലയാളം', 'Malayalam'), ('pa', 'ਪੰਜਾਬੀ', 'Pencapça'),
    ('ne', 'नेपाली', 'Nepalce'), ('si', 'සිංහල', 'Sinhalaca'), ('ar', 'العربية', 'Arapça'), ('fa', 'فارسی', 'Farsça'),
    ('he', 'עברית', 'İbranice'), ('tr', 'Türkçe', 'Türkçe'), ('ru', 'Русский', 'Rusça'), ('uk', 'Українська', 'Ukraynaca'),
    ('pl', 'Polski', 'Lehçe'), ('cs', 'Čeština', 'Çekçe'), ('sk', 'Slovenčina', 'Slovakça'), ('hu', 'Magyar', 'Macarca'),
    ('ro', 'Română', 'Rumence'), ('bg', 'Български', 'Bulgarca'), ('sr', 'Српски', 'Sırpça'), ('hr', 'Hrvatski', 'Hırvatça'),
    ('el', 'Ελληνικά', 'Yunanca'), ('de', 'Deutsch', 'Almanca'), ('fr', 'Français', 'Fransızca'), ('es', 'Español', 'İspanyolca'),
    ('pt', 'Português', 'Portekizce'), ('it', 'Italiano', 'İtalyanca'), ('nl', 'Nederlands', 'Hollandaca'), ('ca', 'Català', 'Katalanca'),
    ('sv', 'Svenska', 'İsveççe'), ('da', 'Dansk', 'Danca'), ('no', 'Norsk', 'Norveççe'), ('fi', 'Suomi', 'Fince'),
    ('is', 'Íslenska', 'İzlandaca'), ('id', 'Bahasa Indonesia', 'Endonezce'), ('ms', 'Bahasa Melayu', 'Malayca'),
    ('tl', 'Tagalog', 'Filipince'), ('vi', 'Tiếng Việt', 'Vietnamca'), ('th', 'ไทย', 'Tayca'), ('zh', '中文', 'Çince'),
    ('ja', '日本語', 'Japonca'), ('ko', '한국어', 'Korece'), ('sw', 'Kiswahili', 'Svahili'), ('af', 'Afrikaans', 'Afrikaanca'),
    ('am', 'አማርኛ', 'Amharca'), ('az', 'Azərbaycan', 'Azerice'),
]
BASE = ('hi', 'en')                              # shown first in the menu
ALL = set(BASE) | {c for c, _, _ in MORE} | set(SPECIAL)


def valid(code):
    """None / '' (auto) or a supported code."""
    return not code or code in ALL


def label(code, spoken, english):
    return f'{english} · {spoken}'
