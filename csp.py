import re,hashlib,base64
def _h(t): return "'sha256-"+base64.b64encode(hashlib.sha256(t.encode('utf-8')).digest()).decode()+"'"
def add(html):
    sc=[m.group(1) for m in re.finditer(r'<script(?![^>]*\b(?:src|type)=)[^>]*>(.*?)</script>',html,re.S)]
    st=[m.group(1) for m in re.finditer(r'<style[^>]*>(.*?)</style>',html,re.S)]
    p=("default-src 'none'; "
       "script-src 'self' https://gc.zgo.at "+' '.join(_h(x) for x in sc)+"; "
       "style-src 'self' "+' '.join(_h(x) for x in st)+"; style-src-attr 'unsafe-inline'; "
       "img-src 'self' data: https://i.ytimg.com https://i.scdn.co https://fellipedutra.goatcounter.com; "
       "media-src 'self' blob:; font-src 'self'; connect-src 'self' https://fellipedutra.goatcounter.com https://uzctugowowdqbarqgpkw.supabase.co; "
       "frame-src https://open.spotify.com https://www.youtube-nocookie.com; base-uri 'none'; form-action 'none'; object-src 'none'; "
       "manifest-src 'self'; upgrade-insecure-requests")
    tag='<meta http-equiv="Content-Security-Policy" content="%s">\n<meta name="referrer" content="strict-origin-when-cross-origin">\n'%p
    return html.replace('<meta charset="utf-8">\n','<meta charset="utf-8">\n'+tag,1), len(sc), len(st)
