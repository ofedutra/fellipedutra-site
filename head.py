import re,json
D="Baterista católico que acompanhou mais de 40 artistas pelo Brasil. Santo André, SP."
def make(old):
    pre=old.split('<title>')[0]
    pre=re.sub(r'<meta name="description"[^>]*>\n?|<meta property="og:[^>]*>\n?|<meta name="twitter:[^>]*>\n?','',pre)
    ld=json.dumps({"@context":"https://schema.org","@type":"Person","name":"Fellipe Dutra","alternateName":"Fe Dutra","jobTitle":"Baterista e professor de bateria","description":D,"url":"https://fellipedutra.com/","image":"https://fellipedutra.com/img/compartilhar.jpg","address":{"@type":"PostalAddress","addressLocality":"Santo André","addressRegion":"SP","addressCountry":"BR"},"sameAs":["https://www.instagram.com/ofedutra","https://www.youtube.com/@ofedutra"]},ensure_ascii=False)
    I="https://fellipedutra.com/img/compartilhar.jpg"
    m=['<meta name="description" content="%s">'%D,'<meta name="color-scheme" content="light dark">','<meta name="theme-color" content="#000000" media="(prefers-color-scheme: dark)">','<meta name="theme-color" content="#f5f5f2" media="(prefers-color-scheme: light)">',
    '<meta property="og:site_name" content="Fellipe Dutra">','<meta property="og:locale" content="pt_BR">','<meta property="og:type" content="website">',
    '<meta property="og:title" content="Fellipe Dutra">','<meta property="og:description" content="%s">'%D,'<meta property="og:url" content="https://fellipedutra.com/">',
    '<meta property="og:image" content="%s">'%I,'<meta property="og:image:width" content="1200">','<meta property="og:image:height" content="630">','<meta property="og:image:alt" content="Fellipe Dutra tocando bateria no palco">',
    '<meta name="twitter:card" content="summary_large_image">','<meta name="twitter:title" content="Fellipe Dutra">','<meta name="twitter:description" content="%s">'%D,'<meta name="twitter:image" content="%s">'%I,
    '<link rel="icon" href="/favicon.ico" sizes="any">','<link rel="icon" type="image/png" sizes="32x32" href="/img/favicon-32.png">','<link rel="apple-touch-icon" href="/img/apple-touch-icon.png">',
    '<script type="application/ld+json">%s</script>'%ld]
    return pre+'\n'.join(m)+'\n<title>Fellipe Dutra</title>\n'
