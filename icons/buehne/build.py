"""Modul-Symbole im Stil «Bühne»: 31 Motive, flach (Oberfläche) und auf dem Podest (Internet- und Produktseiten).

Freigegeben am 27.12.2026 durch die projektverantwortliche Person. Motive und Farben nur nach neuer Freigabe ändern.
Rollen: e = Violett, k = Orange, sx = Blau, n = Neutral, w = Aussparung, P* = Podest.
Aufruf: python3 icons/buehne/build.py [ZIELORDNER]   (Standard: Ordner dieser Datei; braucht `pip install shapely`)
Ausgaben: flach/, flach-dark/, podest/, podest-dark/ mit <name>-color.svg; danach `npm run tokens`.
"""
import math, os, sys
from shapely.geometry import Polygon, LineString, Point, box
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

LIGHT = dict(e='#7952B3', k='#FF8A00', sx='#007EBB', n='#2B3440', w='#FFFFFF', p='#DDE2E9')
DARK  = dict(e='#B59AFF', k='#FF8A00', sx='#32B8F2', n='#F2F5F8', w='#111820', p='#2A3442')
Q = 10
def R(x, y, w, h, r=.9):
    return box(x, y, x+w, y+h) if not r else box(x+r, y+r, x+w-r, y+h-r).buffer(r, quad_segs=Q)
def C(x, y, r): return Point(x, y).buffer(r, quad_segs=16)
def P(*p, r=.5):
    g = Polygon(p)
    return g.buffer(-r, join_style=2).buffer(r, quad_segs=Q) if r else g
def L(*p, w=2.2, cap=1): return LineString(p).buffer(w/2, cap_style=cap, join_style=1, quad_segs=8)
def U(*g): return unary_union(g)
def person(cx, cy, r, bw, by, b):   # Kopf und Schultern als ein Körper
    h = bw/2
    return U(C(cx, cy, r), C(cx, by+h, h).intersection(box(0, 0, 24, by+h)), box(cx-h, by+h-.01, cx+h, b)) if by+h < b else \
        U(C(cx, cy, r), C(cx, by+h, h).intersection(box(0, 0, 24, b)))
def star(cx, cy, r, k=.17):
    pts = []
    for i in range(4):
        a, b = i*math.pi/2-math.pi/2, (i+1)*math.pi/2-math.pi/2
        p0, p2 = (cx+r*math.cos(a), cy+r*math.sin(a)), (cx+r*math.cos(b), cy+r*math.sin(b))
        m = (cx+r*k*math.cos((a+b)/2), cy+r*k*math.sin((a+b)/2))
        pts += [tuple((1-t)**2*p0[j]+2*t*(1-t)*m[j]+t*t*p2[j] for j in (0, 1)) for t in [s/10 for s in range(10)]]
    return Polygon(pts).buffer(-.12).buffer(.32, quad_segs=6)
def gear(cx, cy, ro, ri, n):
    s = 2*math.pi/n; pts = []
    for i in range(n):
        a = i*s-math.pi/2
        for d, q in ((-.29, ri), (-.2, ro), (.2, ro), (.29, ri)): pts.append((cx+q*math.cos(a+d*s), cy+q*math.sin(a+d*s)))
    return P(*pts, r=.35)
def hexa(r, cx=12, cy=12): return P(*[(cx+r*math.sin(i*math.pi/3), cy-r*math.cos(i*math.pi/3)) for i in range(6)], r=.6)
def bez(p0, *segs):
    out = [p0]
    for c1, c2, p in segs:
        a = out[-1]; out += [tuple((1-t)**3*a[j]+3*t*(1-t)**2*c1[j]+3*t*t*(1-t)*c2[j]+t**3*p[j] for j in (0, 1)) for t in [i/14 for i in range(1, 15)]]
    return out
def tick(x, y, s=1, w=1.9): return L((x-2.3*s, y+.1*s), (x-.6*s, y+1.8*s), (x+2.4*s, y-1.6*s), w=w)
def arrow(x0, x1, y, t=3, h=3.9):
    s = 1 if x1 > x0 else -1; m = x1-s*h
    return P((x0, y-t/2), (m, y-t/2), (m, y-h), (x1, y), (m, y+h), (m, y+t/2), (x0, y+t/2), r=.35)
heart = Polygon(bez((12, 17), ((8.6, 14.8), (7, 13), (7, 10.8)), ((7, 9), (8.2, 7.9), (9.7, 7.9)), ((10.7, 7.9), (11.5, 8.4), (12, 9.2)),
                    ((12.5, 8.4), (13.3, 7.9), (14.3, 7.9)), ((15.8, 7.9), (17, 9), (17, 10.8)), ((17, 13), (15.4, 14.8), (12, 17))))
shield = Polygon(bez((12, 1.8), ((12, 1.8), (20.8, 5), (20.8, 5)), ((20.8, 5), (20.8, 11), (20.8, 11)), ((20.8, 16.6), (17.2, 20.6), (12, 22.4)),
                     ((6.8, 20.6), (3.2, 16.6), (3.2, 11)), ((3.2, 11), (3.2, 5), (3.2, 5)), ((3.2, 5), (12, 1.8), (12, 1.8)))).buffer(-.5).buffer(.5)
wave = LineString(bez((2.6, 20.6), ((4.2, 17.6), (5.8, 17.8), (6.8, 19.8)), ((7.8, 21.8), (9.4, 21.8), (10.8, 19.6)))).buffer(1.15, quad_segs=8)
brace = lambda: L((8.4, 3.4), (6.4, 3.4), (5.4, 4.4), (5.4, 9.8), (3.2, 12), (5.4, 14.2), (5.4, 19.6), (6.4, 20.6), (8.4, 20.6), w=2.9)
mirror = lambda g: Polygon([(24-x, y) for x, y in g.exterior.coords])
calrings = lambda: U(R(6.4, 1.8, 2.5, 5, .8), R(15.1, 1.8, 2.5, 5, .8))
ticket = R(1.6, 5, 20.8, 14, 1.2).difference(U(C(1.4, 12, 2.5), C(22.6, 12, 2.5)))
bill = P((4, 2), (20, 2), (20, 22), (17.33, 19.8), (14.67, 22), (12, 19.8), (9.33, 22), (6.67, 19.8), (4, 22), r=.3)

# (Farbe, Form, Stufe) – Stufe 0 = Grundkörper, 1/2 = steht nach vorn vor
M = {
'eduksx': [('e', R(2.6,2.6,8.9,8.9,1.2),0),('n',R(12.5,2.6,8.9,8.9,1.2),0),('k',R(2.6,12.5,8.9,8.9,1.2),0),('sx',R(12.5,12.5,8.9,8.9,1.2),0)],
'glossary': [('e',P((1.4,3.6),(11.2,6.2),(11.2,21),(1.4,18.4)),0),('sx',P((22.6,3.6),(12.8,6.2),(12.8,21),(22.6,18.4)),0),('k',R(10.9,5.4,2.2,17,.5),0),
   ('w',L((3.9,15.3),(6.3,8.7),(8.7,16.4),w=1.7),1),('w',L((5,13.6),(7.6,14.2),w=1.5),1),('w',L((15.6,9.6),(19.9,8.5),(15.6,16.4),(19.9,15.3),w=1.7),1)],
'codex': [('n',U(R(10.8,4,2.4,17,.6),R(6.6,19.4,10.8,2.6,.8),R(3.6,5.6,16.8,2.4,.8)),0),('n',U(L((5.6,7),(2.7,13.4),w=1.1),L((5.6,7),(8.5,13.4),w=1.1),L((18.4,7),(15.5,13.4),w=1.1),L((18.4,7),(21.3,13.4),w=1.1)),0),
   ('k',C(5.6,13,4.5).intersection(box(0,13,24,24)),1),('e',C(18.4,13,4.5).intersection(box(0,13,24,24)),1),('sx',C(12,4,2.3),1)],
'core': [('e',hexa(10.6),0),('w',hexa(6.7),1),('k',hexa(4),2)],
'ident': [('sx',R(1.6,4.6,20.8,14.8,1.6),0),('w',person(8,9.6,2.4,7.6,12.6,16.8),1),('k',R(14,8.4,5.8,2.4,.6),1),('w',R(14,12.8,4.2,2.4,.6),1)],
'shop': [('n',L((1.9,3.6),(4.5,3.6),(7.4,16.2),(19.6,16.2),w=2.3),0),('sx',P((5.8,6),(22.4,6),(20.2,14.6),(7.8,14.6)),1),('k',C(9.4,20.4,2.1),0),('k',C(18,20.4,2.1),0),('w',tick(13.9,10.2,1),2)],
'licence': [('n',U(R(11,10.7,11.4,2.8,.6),R(15,12,2.6,5.4,.5),R(19.4,12,2.8,6.6,.5)),0),('k',C(7.2,12,5.9).difference(C(7.2,12,2.3)),1)],
'portal': [('e',person(8.2,6,3.9,11.6,11,22),0),('k',person(18,11.6,2.7,7.4,15.2,22),1),('sx',star(18.2,4.6,3.3),0)],
'connect': [('n',L((5.4,6.4),(18.6,6.4),(12,18.2),(5.4,6.4),w=2.5),0),('e',C(5.4,6.2,4),1),('sx',C(18.6,6.2,4),1),('k',C(12,18,4),1)],
'services': [('e',gear(12,12,10.7,8,8),0),('w',C(12,12,5),1),('k',C(12,12,3.2),2)],
'sign': [('k',wave,0),('n',R(13.4,19,9,2.4,.8),0),('n',P((8.6,10.9),(13.1,15.4),(6.4,17.6),r=.3),0),('sx',P((9.2,10.3),(16.5,3),(21,7.5),(13.7,14.8),r=.2),0),('e',P((17.1,2.4),(18.4,1.1),(22.9,5.6),(21.6,6.9),r=.5),0)],
'time': [('e',C(12,12,10.4),0),('w',C(12,12,7.5),1),('k',L((12,7.2),(12,12.2),(15.4,14.2),w=2.2),2)],
'intranet': [('e',R(4,9,16,13,1),0),('sx',P((12,1.4),(23,10.6),(21.3,12.7),(12,5),(2.7,12.7),(1,10.6),r=.4).union(P((12,3),(20.4,10),(3.6,10),r=.1)),1),
   ('w',R(7.7,12.2,3.8,3.8,.6),1),('k',R(12.5,12.2,3.8,3.8,.6),1),('k',R(7.7,17,3.8,3.8,.6),1),('w',R(12.5,17,3.8,3.8,.6),1)],
'timetable': [('e',R(2.2,3.8,19.6,18.2,1.6),0),('sx',R(2.2,3.8,19.6,5.6,1.4),1),('n',calrings(),2)]+
   [('k' if (i,j)==(1,0) else 'w',R(4.7+i*5.2,11.3+j*4.8,4.2,3.8,.6),1) for i in range(3) for j in range(2)],
'staffing': [('k',person(8,5.8,3.9,12,10.8,21),0),('sx',R(11.6,10.8,11,11.2,1.3),1),('n',R(11.6,10.8,11,3.6,1),2),('w',R(14.9,16.3,4.4,3.7,.6),2)],
'ops': [('n',U(R(10.4,15,3.2,6,0),R(6.4,19.6,11.2,2.6,.8)),0),('e',R(1.6,2.4,20.8,14.6,1.6),1),('w',L((4.6,10.4),(8,10.4),(10,6.2),(13,13.4),(15,9.4),(16,9.4),w=1.9),2),('k',C(18.4,9.4,1.9),2)],
'flow': [('n',U(L((12,6),(12,12),w=2.2),L((5.8,18),(5.8,12.2),(18.2,12.2),(18.2,18),w=2.2)),0),('k',R(6.8,1.6,10.4,5.8,1.1),1),('e',P((12,7.9),(16.4,12.3),(12,16.7),(7.6,12.3),r=.4),1),('sx',R(1.4,16.6,8.8,5.8,1.1),1),('sx',R(13.8,16.6,8.8,5.8,1.1),1)],
'planner': [('n',L((3.2,2.8),(3.2,20.8),(21.8,20.8),w=2.4),0),('k',R(6.2,3.2,9,4.2,.9),1),('sx',R(10.4,8.6,11.4,4.2,.9),1),('e',R(7.4,14,8.4,4.2,.9),1)],
'websnapshot': [('e',R(1.8,3,20.4,18,1.6),0),('w',R(4,5,2.3,2.3,.6),1),('w',R(7.4,5,2.3,2.3,.6),1),('sx',C(12,14.4,5.9),1),('w',C(12,14.4,3.9),2),('k',C(12,14.4,2.1),2)],
'api': [('e',brace(),0),('sx',mirror(brace()),0),('k',C(12,12,2.7),0)],
'aiconverter': [('e',arrow(1.6,14.8,7),0),('sx',arrow(22.4,9.2,17),0),('k',star(19,6.4,4.2),0)],
'mcp': [('n',U(R(7,1.6,2.8,7,.6),R(14.2,1.6,2.8,7,.6)),0),('k',R(10.6,15,2.8,7.6,.7),0),('sx',U(R(4.2,6.4,15.6,4,.9),C(12,9.6,7).intersection(box(0,9.6,24,24))),1),('w',C(12,11.6,1.9),2)],
'bill': [('e',bill,0),('w',R(7,5.6,10,2.2,.6),1),('w',R(7,9.4,7,2.2,.6),1),('k',R(10.8,13.4,6.2,4,.7),1)],
'ticket': [('e',ticket,0),('k',star(9.2,12,4.9,.32),1)]+[('w',R(15.4,y,1.9,2.6,.5),1) for y in (6.7,10.7,14.7)],
'booking': [('sx',R(2.2,3.8,19.6,18.2,1.6),0),('e',R(2.2,3.8,19.6,5.6,1.4),1),('n',calrings(),2),('w',R(4.9,11.8,4,3.4,.6),1),('w',R(4.9,16.6,4,3.4,.6),1),('k',C(16,16.6,5.6),1),('w',tick(15.9,16.5,1.05,2),2)],
'checklist': [('k',R(1.8,2,6,6,1),0),('k',R(1.8,9.4,6,6,1),0),('sx',R(1.8,16.8,6,6,1),0)]+[('n',R(10,y,12.4,3,.8),0) for y in (3.5,10.9,18.3)]+[('w',tick(4.7,y,.78,1.6),1) for y in (5,12.4)],
'absence': [('e',person(9,6.2,4.2,14,11.6,21.6),0),('k',C(17.4,16.6,5.4),1),('w',R(14.4,15.5,6,2.3,.6),2)],
'ai': [('e',star(9.4,13.2,9.2),0),('k',star(18.8,5.4,4.6),0),('sx',star(19,18.6,3.4),0)],
'registry': [('k',R(17,4,5,4.4,.8),0),('n',R(17,9.8,5,4.4,.8),0),('e',R(17,15.6,5,4.4,.8),0),('sx',R(2.6,1.8,16,20.4,1.5),1),('w',R(6,6,9.2,2.3,.6),2),('w',R(6,10.4,9.2,2.3,.6),2),('w',R(6,14.8,5.6,2.3,.6),2)],
'healthcare': [('sx',shield,0),('w',heart.buffer(1.5),1),('k',heart,2)],
'finance': [('e',R(1.8,2.2,19.4,18.4,1.6),0),('sx',R(1.8,2.2,19.4,5.4,1.4),1)]+[('w',R(x,y,w,3.6,.6),1) for x,w in ((4.3,3.6),(9.3,9.4)) for y in (9.7,14.7)]+[('k',C(17.2,17,5.2),2)],
}
AKZENT = {k: v for k, v in dict(core='e',ident='sx',shop='k',licence='k',portal='k',connect='sx',services='k',sign='sx',time='e',intranet='sx',timetable='e',staffing='sx',ops='e',flow='k',planner='sx',websnapshot='e',api='k',aiconverter='k',mcp='sx',bill='e',ticket='k',booking='sx',checklist='k',absence='e',ai='k',registry='sx',healthcare='sx',finance='e',codex='e',glossary='e',eduksx='k').items()}

def polys(g): return [orient(p, 1) for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.geom_type == 'Polygon']
f = lambda v: f'{v:.2f}'.rstrip('0').rstrip('.')
pt = lambda p: f'{f(p[0])} {f(p[1])}'
ring = lambda ps: 'M'+'L'.join(pt(p) for p in ps)+'Z'
FLAT = lambda x, y: (x, y)
ISO = lambda x, y: (.866*x, y+.5*x)

def solid(g, role, proj, front, back):
    """Körper: sichtbare Seitenflächen (Deckfläche hell, rechte Seite dunkel), davor die Vorderfläche."""
    out, sides = [], []
    v = (back[0]-front[0], back[1]-front[1])
    face = ''
    for p in polys(g.simplify(.012)):
        for r in [p.exterior, *p.interiors]:
            c = list(r.coords)[:-1]; n = len(c); S = [proj(*q) for q in c]; run = None; runs = []
            face += ring([(x+front[0], y+front[1]) for x, y in S])
            for i in range(n):
                a, b, A, B = c[i], c[(i+1) % n], S[i], S[(i+1) % n]
                sees = (B[1]-A[1])*v[0]-(B[0]-A[0])*v[1] > 1e-6
                nx, ny = b[1]-a[1], a[0]-b[0]
                t = None if not sees else 't' if -ny > abs(nx)*.9 or nx < 0 else 'r'
                if t and run and run[0] == t: run[1].append(B)
                elif t: run = [t, [A, B]]; runs.append(run)
                else: run = None
            if len(runs) > 1 and runs[0][0] == runs[-1][0] and runs[0][1][0] == runs[-1][1][-1]:
                runs[-1][1] += runs[0][1][1:]; runs.pop(0)
            sides += runs
    key = lambda s: sum(x*v[0]+y*v[1] for x, y in s[1])/len(s[1])
    for t, ps in sorted(sides, key=key, reverse=True):
        d = ring([(x+front[0], y+front[1]) for x, y in ps]+[(x+back[0], y+back[1]) for x, y in reversed(ps)])
        out.append((role+t, d, 1))
    return out+[(role, face, 0)]

def flach(m): return [(r, ''.join(ring(q.coords[:-1]) for p in polys(g.simplify(.012)) for q in [p.exterior, *p.interiors]), 0) for r, g, _ in m], '0 0 24 24'
def koerper(m, proj, b, base, step, o=(0, 0)):
    out = []
    for lv in (0, 1, 2):
        kv = base+step*lv
        # Stufe 0 von hinten (rechts oben) nach vorn
        L_ = [(r, g) for r, g, l in m if l == lv]
        L_.sort(key=lambda q: -(q[1].centroid.x*.6-q[1].centroid.y) if lv == 0 else 0)
        for r, g in L_:
            # Beschriftung liegt flach auf, kleine Teile sind weniger tief als grosse
            t = .01 if r == 'w' else min(base, .42*math.sqrt(g.area)) if not lv else step*1.0
            k1 = kv-(step-.02 if r == 'w' and lv else 0); k0 = k1-t
            out += solid(g, r, proj, (o[0]-b[0]*k1, o[1]-b[1]*k1), (o[0]-b[0]*k0, o[1]-b[1]*k0))
    return out
def podest(m, ak):  # stehend auf einem Podest, isometrisch wie die Würfel der Studie
    b = (.866, -.5); d = 4.6
    y0 = max(g.bounds[3] for _, g, _ in m)
    def top(x, z): return (.866*x+.866*z, .5*x-.5*z)
    def platte(x0, x1, z0, z1, y, h, r, role):
        g = box(x0+r, z0+r, x1-r, z1-r).buffer(r, quad_segs=8); c = list(orient(g, 1).exterior.coords)[:-1]
        S = [(lambda q: (q[0], q[1]+y))(top(*q)) for q in c]
        i0 = min(range(len(S)), key=lambda i: S[i][0]); i1 = max(range(len(S)), key=lambda i: S[i][0]); im = max(range(len(S)), key=lambda i: S[i][1])
        def way(a, b_):
            w = [a]
            while w[-1] != b_: w.append((w[-1]+s) % len(S))
            return [S[i] for i in w]
        s = 1
        if im not in range(len(S)) or len(way(i0, im)) > len(S)*.6: s = -1
        def seite(ps): return ring(ps+[(x, y_+h) for x, y_ in reversed(ps)])
        return [(role+'l', seite(way(i0, im)), 1), (role+'r', seite(way(im, i1)), 1), (role+'o', ring(S), 0)]
    out = platte(-2.4, 26.4, -7, 7+.6, y0, 3.4, 2, 'P'+ak)
    return out+koerper(m, ISO, b, d, 1.1, (b[0]*d/2, b[1]*d/2)), '-12.8 -4.4 47 47'

def mix(a, b, t): return '#'+''.join(f'{round(int(a[i:i+2],16)*t+int(b[i:i+2],16)*(1-t)):02X}' for i in (1, 3, 5))
def farbe(k, c):
    if k[0] == 'P':
        ak, t = k[1:-1], k[-1]
        return {'o': mix(c[ak], '#FFFFFF' if c is LIGHT else '#141B24', .2 if c is LIGHT else .26), 'l': c[ak], 'r': mix(c[ak], '#000000', .74)}[t]
    if k in c: return c[k]
    r, t = k[:-1], k[-1]
    if r == 'n': return mix(c['n'], '#FFFFFF' if c is LIGHT else '#7C8796', .68 if t == 't' else .84) if c is LIGHT else (mix(c['n'], '#FFFFFF', .3) if t == 't' else '#AEB8C4')
    if r == 'w': return mix(c['w'], '#8C97A6', .9 if t == 't' else .6)
    return mix(c[r], '#FFFFFF', .62) if t == 't' else mix(c[r], '#000000', .72)
def svg(parts, vb, c=None, title='', attr=''):
    s = ''
    for k, d, st in parts:
        q = farbe(k, c) if c else f'var(--{k})'
        s += f'<path fill="{q}" fill-rule="evenodd"'+(f' stroke="{q}" stroke-width=".12" stroke-linejoin="round"' if st else '')+f' d="{d}"/>' if c else \
             f'<path class="{k}{" s" if st else ""}" d="{d}"/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}"{attr}>'+(f'<title>{title}</title>' if title else '')+s+'</svg>'
VAR = {'flach': lambda k: flach(M[k]), 'podest': lambda k: podest(M[k], AKZENT[k])}
TITEL = {'eduksx': 'EduKSX', 'ai': 'EduKSX-AI', 'api': 'EduKSX-API', 'mcp': 'EduKSX-MCP', 'aiconverter': 'EduKSX-AIConverter', 'websnapshot': 'EduKSX-WebSnapshot'}
if __name__ == '__main__':
    ziel = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.abspath(__file__))
    for v, fn in VAR.items():
        for name, c in (('', LIGHT), ('-dark', DARK)):
            os.makedirs(f'{ziel}/{v}{name}', exist_ok=True)
            for k in M:
                n = k if k == 'eduksx' else 'eduksx-'+k
                open(f'{ziel}/{v}{name}/{n}-color.svg', 'w', encoding='utf-8').write(svg(*fn(k), c, TITEL.get(k, 'EduKSX-' + k.capitalize())) + '\n')
    print(len(M), 'Motive')
