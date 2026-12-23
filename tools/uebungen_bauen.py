"""Baut data/uebungen.json und assets/uebungen/*.svg aus den Everkinetic-Daten.

Quelle: https://github.com/everkinetic/data (CC BY-SA 4.0).
Aufruf:  python3 tools/uebungen_bauen.py <pfad-zu-everkinetic/dist>
Geändert: deutsche Namen und Gruppen ergänzt, Zeichnungen olivgrün eingefärbt, weisser Hintergrund entfernt.
"""
import html, json, os, re, sys

QUELLE = sys.argv[1]
ZIEL = os.path.join(os.path.dirname(__file__), '..')
FARBE = '#A4C06D'

NAMEN = {
 '0001': 'Statische Nackenbeugung und -streckung', '0002': 'Statische Nackenseitbeugung',
 '0004': 'Schulterdrücken sitzend (Langhantel)', '0005': 'Schulterheben (Kurzhanteln)', '0008': 'Frontheben am Kabel',
 '0009': 'Schulterheben am Kabel', '0013': 'Aufrechtes Rudern (Multipresse)', '0014': 'Aufrechtes Rudern (Langhantel)',
 '0015': 'Aufrechtes Rudern am Kabel', '0016': 'Aufrechtes Rudern (Kurzhanteln)', '0017': 'Vorgebeugtes Seitheben am Kabel',
 '0018': 'Seitheben (Kurzhanteln)', '0019': 'Ballkreisen an der Wand', '0020': 'Reverse Flys mit Band',
 '0021': 'Beinheben auf der Flachbank', '0022': 'Rudern für die hintere Schulter (Multipresse)',
 '0023': 'Seitheben liegend für die hintere Schulter', '0024': 'Rudern für die hintere Schulter (Kurzhantel)',
 '0025': 'Rudern am Kabel sitzend', '0026': 'Vorgebeugtes Rudern im Untergriff (Langhantel)', '0027': 'Bauch einziehen (statisch)',
 '0028': 'Rudern für die hintere Schulter (Langhantel)', '0029': 'T-Bar-Rudern', '0030': 'Schulterheben (Langhantel)',
 '0031': 'Schulterdrücken auf der Schrägbank (Kurzhanteln)', '0032': 'Reverse Flys vorgebeugt, Kopf auf der Bank',
 '0033': 'Frontheben (Kurzhanteln)', '0034': 'Innenrotation am Kabel', '0035': 'Seitheben sitzend am Kabel, hintere Schulter',
 '0037': 'Seitheben liegend einarmig, hintere Schulter', '0038': 'Schulterdrücken einarmig (Kurzhantel)',
 '0039': 'Aufrechtes Rudern einarmig (Kurzhantel)', '0041': 'Schulterheben (Multipresse)',
 '0042': 'Bankdrücken (Langhantel)', '0043': 'Schrägbankdrücken (Langhantel)', '0044': 'Schrägbankdrücken mit Band',
 '0045': 'Überzüge mit gebeugten Armen (Langhantel)', '0046': 'Überzüge mit gebeugten Armen (Kurzhantel)',
 '0048': 'Kabelziehen über Kreuz', '0049': 'Enges Bankdrücken (Langhantel)', '0050': 'Kabelziehen über Kreuz mit Band',
 '0051': 'Negativ-Bankdrücken (Langhantel)', '0052': 'Negativ-Bankdrücken (Kurzhanteln)', '0053': 'Negativ-Flys (Kurzhanteln)',
 '0054': 'Dips für die Brust', '0055': 'Bankdrücken (Kurzhanteln)', '0056': 'Flys (Kurzhanteln)',
 '0057': 'Flys am Kabel auf der Flachbank', '0058': 'Frontheben mit Überzug (Langhantel)',
 '0059': 'Schrägbankdrücken im Hammergriff (Kurzhanteln)', '0060': 'Schrägbank-Flys am Kabel',
 '0061': 'Schrägbankdrücken (Kurzhanteln)', '0062': 'Schrägbank-Flys (Kurzhanteln)', '0063': 'Schrägbank-Flys mit Drehung',
 '0064': 'Negativ-Überzüge weiter Griff (Langhantel)', '0066': 'Bankdrücken an der Maschine', '0067': 'Bankdrücken zum Hals (Langhantel)',
 '0068': 'Bankdrücken einarmig (Kurzhantel)', '0069': 'Liegestütz auf dem Bosu-Ball', '0070': 'Bodendrücken einarmig (Langhantel)',
 '0071': 'Flys einarmig auf der Flachbank', '0072': 'Einseitiger Liegestütz auf dem Bosu-Ball', '0075': 'Liegestütz mit erhöhten Füssen',
 '0076': 'Liegestütz auf dem Gymnastikball', '0077': 'Liegestütz', '0078': 'Bankdrücken (Multipresse)',
 '0079': 'Überzüge mit gestreckten Armen (Kurzhantel)', '0080': 'Schrägdrücken mit Kurzhanteln', '0081': 'Schrägbankdrücken (Multipresse)',
 '0082': 'Bankdrücken weiter Griff (Langhantel)', '0083': 'Negativ-Bankdrücken weiter Griff (Langhantel)',
 '0085': 'Negativ-Brustpresse (Maschine)', '0086': 'Körperrudern an der Stange', '0087': 'Klimmzüge',
 '0090': 'Klimmzüge enger Parallelgriff', '0091': 'Klimmzüge weiter Griff', '0092': 'Überzüge am Kabel stehend',
 '0093': 'Latziehen im Untergriff', '0094': 'Rudern mit Band stehend', '0095': 'Latziehen im Untergriff, Variante 2',
 '0096': 'Latziehen mit V-Griff', '0098': 'Überzüge auf dem Gymnastikball (Kurzhantel)', '0099': 'Kreuzheben (Langhantel)',
 '0100': 'Kreuzheben (Multipresse)', '0101': 'Good Mornings (Langhantel)', '0102': 'Good Mornings (Multipresse)',
 '0103': 'Rückenstrecken (Hyperextensions)', '0104': 'Rückenstrecken auf dem Gymnastikball', '0105': 'Superman',
 '0107': 'Kreuzheben (Kurzhanteln)', '0109': 'Beckenheben (Glute Bridge)', '0111': 'Beinheben für den Po',
 '0112': 'Kickback einbeinig am Kabel', '0113': 'Seitstütz', '0114': 'Ausfallschritte (Langhantel)',
 '0115': 'Ausfallschritte (Kurzhanteln)', '0116': 'Flutter Kicks', '0117': 'Beinbeuger liegend (Maschine)',
 '0118': 'Rumänisches Kreuzheben', '0119': 'Beinbeuger sitzend (Maschine)', '0120': 'Beinbeuger stehend (Maschine)',
 '0121': 'Ausfallschritte gehend (Kurzhanteln)', '0122': 'Kniebeuge (Langhantel)', '0123': 'Hackenschmidt-Kniebeuge (Maschine)',
 '0124': 'Kniebeuge (Multipresse)', '0125': 'Hackenschmidt-Kniebeuge (Langhantel)', '0126': 'Hackenschmidt-Kniebeuge (Multipresse)',
 '0127': 'Beinpresse', '0128': 'Ausfallschritte rückwärts (Langhantel)', '0129': 'Ausfallschritte rückwärts (Kurzhanteln)',
 '0130': 'Kniebeuge (Kurzhanteln)', '0131': 'Seitliche Kniebeuge (Langhantel)', '0132': 'Einbeinige Kniebeuge (Langhantel)',
 '0133': 'Kniebeuge auf die Bank (Langhantel)', '0134': 'Step-ups (Langhantel)', '0135': 'Hüftadduktion am Kabel',
 '0136': 'Kniebeuge auf die Bank (Kurzhanteln)', '0137': 'Step-ups (Kurzhanteln)', '0138': 'Frontkniebeuge (Langhantel)',
 '0139': 'Frontkniebeuge auf die Bank (Langhantel)', '0140': 'Iron Cross (Kurzhanteln)', '0141': 'Jefferson-Kniebeuge (Langhantel)',
 '0142': 'Beinstrecker (Maschine)', '0143': 'Beinpresse enger Stand', '0144': 'Liegende Kniebeuge (Maschine)',
 '0145': 'Hackenschmidt-Kniebeuge enger Stand', '0146': 'Kniebeuge enger Stand (Langhantel)',
 '0147': 'Einbeinige Kniebeuge, Variante 2 (Langhantel)', '0148': 'Einarmiges Reissen (Langhantel)',
 '0150': 'Seitliches Kreuzheben einarmig (Langhantel)', '0151': 'Überkopf-Kniebeuge (Langhantel)', '0152': 'Plié-Kniebeuge (Kurzhantel)',
 '0154': 'Schnelle Kniebeugen (Langhantel)', '0155': 'Kniebeuge mit Band', '0156': 'Abduktoren (Maschine)',
 '0157': 'Adduktoren (Maschine)', '0158': 'Sissy-Kniebeuge mit Hantelscheibe', '0160': 'Kniebeuge breiter Stand (Langhantel)',
 '0161': 'Zercher-Kniebeuge', '0162': 'Dips an der Bank', '0163': 'Trizepsdrücken am Kabel, schräg',
 '0164': 'Trizepsstrecken am Kabel (Schrägbank)', '0165': 'Trizepsstrecken liegend am Kabel', '0166': 'Trizepsstrecken einarmig am Kabel',
 '0168': 'Enges Negativ-Bankdrücken zu Stirndrücken', '0169': 'Trizepsstrecken auf der Negativbank (Kurzhantel)',
 '0170': 'Trizepsstrecken auf der Negativbank (SZ-Stange)', '0171': 'Dips an der Maschine', '0172': 'Dips',
 '0173': 'Trizepsstrecken einarmig (Kurzhantel)', '0174': 'Trizepsstrecken auf der Schrägbank (Langhantel)', '0175': 'JM-Press',
 '0176': 'Trizepsstrecken kniend konzentriert am Kabel', '0177': 'Trizepsstrecken kniend am Kabel', '0178': 'Trizepsstrecken am unteren Kabel',
 '0179': 'Trizepsstrecken liegend hinter den Kopf (Langhantel)', '0180': 'Enges Trizepsdrücken zum Kinn (Langhantel)',
 '0181': 'Trizepsstrecken liegend (Kurzhantel)', '0182': 'Trizepsstrecken liegend quer zum Gesicht (Kurzhantel)',
 '0183': 'Stirndrücken (Langhantel)', '0184': 'Trizepsstrecken liegend beidarmig (Kurzhantel)', '0185': 'Reverse Extensions (Langhantel)',
 '0186': 'Trizepsstrecken einarmig im Obergriff (Kurzhantel)', '0187': 'Trizepsstrecken einarmig im Untergriff (Kurzhantel)',
 '0188': 'Enger Liegestütz', '0189': 'Trizepsdrücken im Untergriff am Kabel', '0190': 'Bankdrücken im Untergriff (Langhantel)',
 '0191': 'Trizepsstrecken sitzend einarmig (Kurzhantel)', '0192': 'Trizepsstrecken sitzend beidarmig (Kurzhantel)',
 '0193': 'French Press sitzend (Langhantel)', '0194': 'Trizepsdrücken sitzend (Kurzhantel)', '0195': 'Enges Bankdrücken (Multipresse)',
 '0196': 'Trizepsstrecken vorgebeugt einarmig (Kurzhantel)', '0197': 'Trizepsstrecken vorgebeugt beidarmig (Kurzhanteln)',
 '0198': 'Trizepsstrecken stehend (Kurzhantel)', '0199': 'Trizepsstrecken einarmig am unteren Kabel',
 '0201': 'French Press stehend (Langhantel)', '0202': 'Trizepsstrecken mit Handtuch', '0203': 'Tate Press (Kurzhantel)',
 '0204': 'Trizeps-Kickback (Kurzhantel)', '0205': 'Trizepsdrücken am Kabel', '0206': 'Trizepsdrücken am Kabel mit Seil',
 '0207': 'Trizepsdrücken am Kabel mit V-Griff', '0208': 'Seitbeugen auf dem Ball mit Gewicht',
 '0209': 'Trizepsstrecken auf der Schrägbank (Kurzhantel)', '0210': 'Trizepsstrecken (Maschine)',
 '0211': 'Bizepscurl (Langhantel)', '0212': 'Bizepscurl am Kabel stehend', '0213': 'Hammercurl abwechselnd (Kurzhanteln)',
 '0214': 'Schrägbankcurl abwechselnd (Kurzhanteln)', '0215': 'Schrägbankcurl liegend (Langhantel)', '0216': 'Hammercurl am Kabel mit Seil',
 '0217': 'Scottcurl am Kabel', '0218': 'Enger SZ-Curl', '0219': 'Enger Bizepscurl stehend (Langhantel)',
 '0220': 'Konzentrationscurl (Kurzhantel)', '0221': 'Hammercurl über den Körper (Kurzhantel)', '0222': 'Drag Curl (Langhantel)',
 '0223': 'Bizepscurl abwechselnd (Kurzhanteln)', '0224': 'Bizepscurl (Kurzhanteln)',
 '0225': 'Bizepscurl in Bauchlage auf der Schrägbank (Kurzhanteln)', '0226': 'SZ-Curl', '0227': 'Hammercurl (Kurzhanteln)',
 '0228': 'Flexor-Schrägbankcurl (Kurzhanteln)', '0229': 'Bizepscurl am oberen Kabel', '0231': 'Schrägbankcurl nach innen (Kurzhanteln)',
 '0232': 'Bizepscurl liegend am Kabel', '0233': 'Enger Bizepscurl liegend am Kabel', '0234': 'Bizepscurl liegend auf hoher Bank (Langhantel)',
 '0235': 'Bizepscurl in Rückenlage (Kurzhanteln)', '0236': 'Scottcurl (Maschine)', '0237': 'Scottcurl einarmig (Kurzhantel)',
 '0238': 'Bizepscurl über Kopf am Kabel', '0239': 'Scottcurl (Langhantel)', '0240': 'Scottcurl im Hammergriff (Kurzhantel)',
 '0241': 'Reverse Curl mit Hantelscheibe', '0242': 'Enger Konzentrationscurl sitzend (Langhantel)', '0243': 'Bizepscurl sitzend (Kurzhanteln)',
 '0244': 'Bizepscurl sitzend nach innen (Kurzhanteln)', '0245': 'Spider Curl (Langhantel)', '0246': 'Bizepscurl stehend nach innen (Kurzhanteln)',
 '0247': 'Bizepscurl einarmig am Kabel', '0248': 'Bizepscurl einarmig über die Schrägbank (Kurzhantel)',
 '0249': 'Scottcurl beidarmig (Kurzhanteln)', '0250': 'Bizepscurl weiter Griff (Langhantel)', '0251': 'Zottman-Curl (Kurzhanteln)',
 '0252': 'Zottman-Scottcurl (Kurzhantel)', '0253': 'Bizepscurl (Maschine)', '0254': 'Bizepscurl einarmig (Langhantel)',
 '0255': 'Bizepscurl auf dem Gymnastikball (Kurzhanteln)', '0256': 'Kniebeuge mit Bizepscurl (Kurzhanteln)',
 '0257': 'Reverse Curl (Kurzhanteln)', '0258': 'Konzentrationscurl auf dem Gymnastikball (Kurzhantel)',
 '0259': 'Kreuzheben mit Bizepscurl (Langhantel)', '0260': 'Curl mit Überkopfstrecken auf dem Gymnastikball',
 '0261': 'Schnelle Bizepscurls mit Band', '0262': 'Bizepscurl mit Medizinball und Ausfallschritt',
 '0263': 'Bizepscurl auf dem Gymnastikball mit Beinheben', '0264': 'Seitlicher Ausfallschritt mit Bizepscurl',
 '0265': 'Ausfallschritt vorwärts mit Bizepscurl', '0266': 'Step-up mit Bizepscurl, einbeinig',
 '0267': 'Bizepscurl mit Medizinball auf dem Gymnastikball', '0268': 'Bizepscurl im Storchstand (Kurzhanteln)',
 '0269': 'Bizepscurl im V-Sitz auf dem Bosu (Kurzhanteln)', '0270': 'Fusskreisen', '0272': 'Wadenheben sitzend (Langhantel)',
 '0273': 'Wadendrücken an der Beinpresse', '0274': 'Wadenheben mit Band', '0275': 'Esel-Wadenheben',
 '0276': 'Wadenheben sitzend einbeinig (Kurzhantel)', '0277': 'Kniekreisen', '0278': 'Wadenheben stehend wippend (Langhantel)',
 '0279': 'Wadenheben sitzend (Maschine)', '0280': 'Reverse Wadenheben (Multipresse)', '0281': 'Wadenheben stehend (Langhantel)',
 '0282': 'Wadenheben stehend (Maschine)', '0284': 'Fahrrad-Crunch', '0285': 'Ab Rollout (Langhantel)',
 '0286': 'Ab Rollout kniend (Langhantel)', '0287': 'Hüftheben mit gebeugten Knien', '0288': 'Crunch am Kabel sitzend',
 '0289': 'Crunch über Kreuz', '0290': 'Crunches mit Beinen auf dem Ball', '0291': 'Crunches', '0292': 'Negativ-Crunch',
 '0293': 'Schräger Negativ-Crunch', '0294': 'Seitbeugen (Kurzhantel)', '0295': 'Crunch auf dem Gymnastikball',
 '0296': 'Knieanzug auf dem Gymnastikball',
}

MUSKEL = {
 'trapezius': ('Rücken', 'Trapezmuskel'), 'deltoid': ('Schulter', 'Schulter'), 'pectoralis major': ('Brust', 'Brust'),
 'latissimus dorsi': ('Rücken', 'Latissimus'), 'erector spinae': ('Rücken', 'Rückenstrecker'), 'glutaeus maximus': ('Beine', 'Gesäss'),
 'ischiocrural muscles': ('Beine', 'Beinbeuger'), 'quadriceps': ('Beine', 'Oberschenkel vorne'), 'triceps brachii': ('Arme', 'Trizeps'),
 'biceps brachii': ('Arme', 'Bizeps'), 'obliques': ('Bauch', 'Seitliche Bauchmuskeln'), 'abdominals': ('Bauch', 'Bauch'),
 'gastrocnemius': ('Beine', 'Waden'), 'soleus': ('Beine', 'Waden'),
 # Nebenmuskeln (Schreibweisen wie in der Quelle)
 'forearm': ('Arme', 'Unterarme'), 'forerm': ('Arme', 'Unterarme'), 'core': ('Bauch', 'Rumpf'),
 'hip abductors': ('Beine', 'Hüftabduktoren'), 'upper back': ('Rücken', 'Oberer Rücken'), 'back': ('Rücken', 'Rücken'),
 'deltoideus (clavicula)': ('Schulter', 'Schulter'), 'bicpes': ('Arme', 'Bizeps'), 'should': ('Schulter', 'Schulter'),
}

def geraet(liste):
    for g in liste:
        g = g.lower().strip()
        if g.startswith('bench') or g in ('flat bench',):
            continue
        if g == 'barbell': return 'Langhantel'
        if g.startswith('dumbbell'): return 'Kurzhantel'
        if g in ('cable', 'v-bar'): return 'Kabelzug'
        if g == 'smith machine': return 'Multipresse'
        if g.startswith('machine') or g in ('t-bar machine', 'chest machine'): return 'Maschine'
        if g == 'exercise band': return 'Band'
        if g in ('body', 'towel'): return 'Körpergewicht'
        if g in ('bar', 'pull-up bar', 'parallel bars'): return 'Stange'
        if g in ('exercise ball', 'swiss ball', 'stability ball'): return 'Gymnastikball'
        if g == 'bosu ball': return 'Bosu'
        if g == 'medicine ball': return 'Medizinball'
        if g in ('weight plate', 'weight'): return 'Hantelscheibe'
    return 'Körpergewicht'

SCHRITT = {'Langhantel': 2.5, 'Kurzhantel': 2, 'Kabelzug': 2.5, 'Multipresse': 2.5, 'Maschine': 5, 'Hantelscheibe': 2.5, 'Medizinball': 1}

# In der Quelle als «isolation» geführt, aber Grundübungen (mehrere Gelenke, viel Muskelmasse)
GRUNDUEBUNG = {'0004', '0026', '0029', '0031', '0038', '0043', '0049', '0051', '0052', '0054', '0055', '0061', '0066',
               '0075', '0077', '0078', '0080', '0081', '0082', '0083', '0087', '0090', '0091', '0093', '0095', '0096',
               '0099', '0100', '0101', '0107', '0114', '0115', '0118', '0121', '0172'}

def text_sauber(t):
    t = re.sub(r'<[^>]+>', ' ', t)
    t = html.unescape(t).replace('\xa0', ' ')
    return re.sub(r'\s+', ' ', t).strip()

def art_und_met(typ, nr=''):
    if nr in GRUNDUEBUNG: return 'Grundübung', 5.0
    t = typ.replace(' ', '').split(',')
    if 'compound' in t: return 'Grundübung', 5.0
    if 'isometric' in t: return 'Halteübung', 2.8
    return 'Isolation', 3.5

def svg_oliv(pfad):
    s = open(pfad, encoding='utf-8').read()
    s = re.sub(r'<g fill="#fff(?:fff)?">.*?</g>', '', s, flags=re.S | re.I)
    s = re.sub(r'<path fill="#fff(?:fff)?"[^>]*/>', '', s, flags=re.I)
    s = re.sub(r'<g fill="#[0-9a-fA-F]{3,6}">', f'<g fill="{FARBE}">', s)
    s = re.sub(r'<path fill="#[0-9a-fA-F]{3,6}"', f'<path fill="{FARBE}"', s)
    s = re.sub(r'\swidth="[^"]+"\s+height="[^"]+"', '', s, count=1)  # skaliert dann frei über viewBox
    return s

daten = json.load(open(os.path.join(QUELLE, 'exercises.json'), encoding='utf-8'))
ordner = os.path.join(ZIEL, 'assets', 'uebungen')
os.makedirs(ordner, exist_ok=True)
os.makedirs(os.path.join(ZIEL, 'data'), exist_ok=True)
liste = []
for x in daten:
    if not x.get('svg'):
        continue
    nr = x['id']
    if nr not in NAMEN:
        raise SystemExit(f'Name fehlt: {nr} {x["title"]}')
    prim = [p.lower() for p in x['primary']]
    gruppe = MUSKEL.get(prim[0], ('Sonstiges', prim[0]))[0]
    g = geraet(x.get('equipment', []))
    art, met = art_und_met(x.get('type', 'isolation'), nr)
    bilder = []
    for i, rel in enumerate(x['svg'][:2]):
        name = f'{nr}-{"ab"[i]}.svg'
        with open(os.path.join(ordner, name), 'w', encoding='utf-8') as f:
            f.write(svg_oliv(os.path.join(QUELLE, rel)))
        bilder.append(f'assets/uebungen/{name}')
    liste.append({
        'id': f'ek{nr}',
        'name': NAMEN[nr],
        'en': x['title'].strip(),
        'gruppe': gruppe,
        'muskeln': sorted({MUSKEL.get(p, ('', p))[1] for p in prim}),
        'muskeln2': sorted({MUSKEL.get(p.lower(), ('', p))[1] for p in x.get('secondary', [])} - {MUSKEL.get(p, ('', p))[1] for p in prim}),
        'geraet': g,
        'art': art,
        'met': met,
        'schritt': SCHRITT.get(g, 0),
        'bilder': bilder,
        'anleitung': [t for t in (text_sauber(s) for s in x.get('steps', [])) if t and t.lower() not in ('tip', 'tips', 'note')],
    })
liste.sort(key=lambda u: u['name'])
with open(os.path.join(ZIEL, 'data', 'uebungen.json'), 'w', encoding='utf-8') as f:
    json.dump(liste, f, ensure_ascii=False, separators=(',', ':'))
print(len(liste), 'Übungen')
