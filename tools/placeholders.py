import cairocffi as cairo, random, math, json, os
from PIL import Image
random.seed(4)
PAPER=(0.945,0.929,0.894); INK=(0.11,0.11,0.11); RED=(0.78,0.27,0.17)
def canvas(w,h):
    s=cairo.ImageSurface(cairo.FORMAT_RGB24,w,h); c=cairo.Context(s); c.set_source_rgb(*PAPER); c.paint(); return s,c
def label(c,w,h,txt):
    c.select_font_face('monospace'); c.set_font_size(h*0.014); c.set_source_rgba(*INK,0.55)
    c.move_to(w*0.06,h*0.965); c.show_text(txt)
def strata(w,h,k):
    s,c=canvas(w,h); c.set_source_rgb(*INK); c.set_line_width(w*0.0012)
    y=h*0.12
    while y<h*0.88:
        c.move_to(w*0.06,y)
        for x in range(0,101): c.line_to(w*0.06+x*w*0.0088, y+math.sin(x*0.08+y*0.01+k)*h*0.003)
        c.stroke(); y+=random.choice([6,9,14,22,35])*h/1000
    for _ in range(18):
        x=random.uniform(.1,.9)*w; y0=random.uniform(.15,.8)*h
        c.move_to(x,y0); c.line_to(x+random.uniform(-.02,.02)*w,y0+random.uniform(.03,.1)*h); c.stroke()
    return s,c
def sunset(w,h,k):
    s,c=canvas(w,h); c.set_line_width(w*0.0013); cy=h*(0.3+0.08*k); r=w*0.12
    c.set_source_rgb(*RED); c.arc(w/2,cy,r,0,2*math.pi); c.stroke()
    c.set_source_rgb(*INK)
    for i in range(46):
        y=h*0.36+i*h*0.012
        c.move_to(w*0.06,y)
        for x in range(0,101): c.line_to(w*0.06+x*w*0.0088, y+math.sin(x*0.15+i*0.4+k)*h*0.006*(1+i/30))
        c.stroke()
    return s,c
def birch(w,h,k):
    s,c=canvas(w,h); c.set_source_rgb(*INK)
    for t in range(5+k%3):
        x=random.uniform(.15,.85)*w; c.set_line_width(w*random.uniform(.001,.0025))
        c.move_to(x,h*0.92); c.curve_to(x+w*random.uniform(-.05,.05),h*0.6,x+w*random.uniform(-.08,.08),h*0.35,x+w*random.uniform(-.1,.1),h*0.08); c.stroke()
        for _ in range(8):
            y=random.uniform(.2,.85)*h; c.move_to(x,y); c.line_to(x+random.choice([-1,1])*w*random.uniform(.02,.06),y-h*random.uniform(.01,.03)); c.stroke()
    return s,c
series=[('strata','Strata',strata,['p','p','l','p','p','p']),('sunset','Sunset',sunset,['p','p','p','l','p','p']),('birch','Birch',birch,['p','p','p','p','l'])]
data=[]
for sid,name,fn,kinds in series:
    os.makedirs(f'images/{sid}',exist_ok=True); works=[]
    for i,k in enumerate(kinds):
        w,h=(1600,2000) if k=='p' else (2400,1600)
        s,c=fn(w,h,i); label(c,w,h,f'{name} · placeholder {i+1} · replace in the portal')
        wid=f'w{i+1:02d}'; png=f'/tmp/{sid}{wid}.png'; s.write_to_png(png)
        im=Image.open(png).convert('RGB'); im.save(f'images/{sid}/{wid}.jpg',quality=82)
        t=im.copy(); t.thumbnail((800,800)); t.save(f'images/{sid}/{wid}-t.jpg',quality=80)
        works.append({'id':wid,'file':f'images/{sid}/{wid}.jpg','thumb':f'images/{sid}/{wid}-t.jpg','w':w,'h':h,'caption':'','alt':f'{name}, placeholder {i+1}'})
    data.append({'id':sid,'name':name,'year':'2026','medium':'Pen plot','sheet':'A1','edition':'','intro':f'[Placeholder. Three or four lines introducing {name}: where it was made, what it looks at, and how the plots and the photographs relate.]','published':True,'works':works})
site={'site':{'name':'Michal Wojtkiewicz','description':'Photographs and drawings by Michal Wojtkiewicz.','about':'[Placeholder. A short statement about the work: photographs, pen plots and the tools behind them.]\n\n[A second paragraph: background, education, exhibitions.]','email':'','instagram':''},'series':data}
os.makedirs('content',exist_ok=True)
json.dump(site,open('content/site.json','w'),indent=2,ensure_ascii=False)
print('ok', sum(len(s['works']) for s in data))
