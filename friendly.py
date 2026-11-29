"""Plain-language errors (viewer feedback, 24 Nov: "failed link fetching", "full storage", "missing FFmpeg").

yt-dlp, FFmpeg and Python raise long technical messages. This turns the common ones into one short sentence that says what happened
and the first thing to try, in simple English with a short Hinglish line. Anything it does not know is passed through unchanged (the
Report a problem button still sends the original text).
"""
import re

RULES = [
    (r'no space left|errno 28|not enough space|disk full|there is not enough space',
     'Diskin dolu. Sol kenar çubuğunda Depolama panelini açıp temizleme düğmelerine bas, ya da eski klipleri sil.',
     'Disk bhar gayi hai. Left mein Depolama kholo aur clean-up dabao.'),
    (r'private video|this video is private',
     'Bu video gizli, kimse indiremez. Sahibinden videoyu herkese açık ya da liste dışı yapmasını iste, ya da MP4 dosyasını yükle.',
     'Video private hai. Public/unlisted karwao ya MP4 file upload karo.'),
    (r'members[- ]only|join this channel|available to this channel.s members',
     'Bu video yalnızca kanal üyelerine açık. Bunun yerine MP4 dosyasını yükle.',
     'Ye sirf members ke liye hai. MP4 upload karo.'),
    (r'confirm your age|age[- ]restricted|inappropriate for some users',
     'Bu video yaş kısıtlamalı. Ayarlar yetmez: tarayıcında YouTube hesabına giriş yap, Gelişmiş bölümünde "YouTube indirmeyi engelledi mi?" altından o tarayıcıyı seç, sonra tekrar dene ya da MP4 yükle.',
     'Age-restricted video hai. Browser mein YouTube login karke Advanced mein wo browser chuno, ya MP4 upload karo.'),
    (r'not available in your country|blocked it in your country|geo.?restrict',
     'Bu video ülkende engelli. Bunun yerine MP4 dosyasını yükle.',
     'Ye video aapke desh mein blocked hai. MP4 upload karo.'),
    (r'video unavailable|video is unavailable|this video is not available|has been removed|no longer available|does not exist|http error 404',
     'Bu video artık mevcut değil (kaldırıldı, silindi ya da link yanlış). Linki tarayıcında açıp kontrol et.',
     'Video ab available nahi hai ya link galat hai. Browser mein link kholke check karo.'),
    (r'unsupported url|no video formats found|is not a valid url|unable to extract',
     'Bu link NeonClipping uygulamasının okuyabileceği bir video değil. Kanal, arama ya da oynatma listesi sayfası değil, tek bir videonun linkini yapıştır.',
     'Ye link video ka nahi hai. Ek video ka seedha link paste karo.'),
    (r'getaddrinfo|name resolution|network is unreachable|connection (?:reset|refused|aborted)|timed out|timeout|remote end closed|ssl|connection error|failed to connect',
     'İnternet yok ya da bağlantı çok yavaş, bu yüzden video getirilemedi. İnternetini kontrol edip tekrar Klip oluştur düğmesine bas. Mobil veride veya VPN ile YouTube indirmeyi de engelleyebilir: Wi-Fi dene.',
     'Internet nahi hai ya bahut slow hai. Internet check karke dobara Klip oluştur dabao. Wi-Fi try karo.'),
    (r'ffmpeg.{0,40}not found|ffprobe.{0,40}not found|no such file or directory.{0,30}ff(?:mpeg|probe)|winerror 2.{0,80}ff(?:mpeg|probe)',
     'Bu bilgisayarda FFmpeg (video kesici) yok. Kurmak için sayfanın üstündeki kırmızı FFmpeg etiketine tıkla, ya da NeonClipping-Setup.bat dosyasını tekrar çalıştır.',
     'FFmpeg nahi mila. Upar laal FFmpeg wale chip par click karo ya Setup.bat dobara chalao.'),
    (r'live (?:event|stream) will begin|premieres in|this live event|is_upcoming',
     'Bu, henüz bitmemiş bir canlı yayın. Bunun için Canlı klip kullan, ya da bitmesini bekleyip biten videoda Klip oluştur kullan.',
     'Ye live stream abhi chal rahi hai. Khatam hone ke baad Klip oluştur use karo.'),
    (r'copyright|blocked it on copyright grounds',
     'YouTube bu videoyu indirmeyi engelliyor (hak sahibi kısıtlaması). Bunun yerine sahip olduğun MP4 dosyasını yükle.',
     'Ye video download block hai. Apni MP4 file upload karo.'),
]
_COMPILED = [(re.compile(p, re.I), en, hi) for p, en, hi in RULES]


def explain(error):
    """(plain text, original text) for an error or message. Unknown errors keep their own text; the bot-check message from ytdl.py is already plain."""
    original = str(error or '').strip()
    low = original.lower()
    if 'youtube blocked this download' in low:      # ytdl.GUIDE: already readable and specific
        return original, original
    for rx, en, hi in _COMPILED:
        if rx.search(original):
            return f'{en}\n{hi}', original
    return original, original
