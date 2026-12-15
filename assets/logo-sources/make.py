from PIL import Image
import numpy as np
U='assets/logo-sources/'
def extract_colour(path, bg):
    a=np.array(Image.open(path).convert('RGB')).astype(np.float32)
    bg=np.array(bg,np.float32)
    d=np.sqrt(((a-bg)**2).sum(-1))
    alpha=np.clip((d-12)/(70-12),0,1)
    safe=np.maximum(alpha,1e-3)[...,None]
    rgb=np.clip((a-(1-alpha[...,None])*bg)/safe,0,255)
    rgba=np.dstack([rgb,alpha*255]).round().astype(np.uint8)
    ys,xs=np.where(rgba[...,3]>8)
    im=Image.fromarray(rgba[ys.min():ys.max()+1,xs.min():xs.max()+1],'RGBA')
    w,h=im.size; pad=int(max(w,h)*0.04)
    canvas=Image.new('RGBA',(w+2*pad,h+2*pad),(0,0,0,0)); canvas.paste(im,(pad,pad))
    s=512/max(canvas.size)
    return canvas.resize((round(canvas.size[0]*s),round(canvas.size[1]*s)),Image.LANCZOS), 'multicolour'
def extract(path, bg, out_rgb=None, crop_first_band=False):
    a=np.array(Image.open(path).convert('RGB')).astype(np.float32)
    bg=np.array(bg,np.float32)
    d=np.sqrt(((a-bg)**2).sum(-1))
    dmax=np.percentile(d,99.5)
    fg_mask=d>0.85*dmax
    fg=np.median(a[fg_mask],axis=0)
    alpha=np.clip((d-0.08*dmax)/(0.92*dmax-0.08*dmax),0,1)
    if crop_first_band:   # keep the symbol only (drop the wordmark under it)
        rows=np.where((alpha>0.5).any(1))[0]
        gaps=np.where(np.diff(rows)>20)[0]
        if len(gaps): alpha[rows[gaps[0]]+1:,:]=0
    col=np.array(out_rgb if out_rgb else fg,np.float32)
    rgba=np.zeros(a.shape[:2]+(4,),np.uint8)
    rgba[...,:3]=col; rgba[...,3]=(alpha*255).round()
    ys,xs=np.where(rgba[...,3]>8)
    y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
    im=Image.fromarray(rgba[y0:y1,x0:x1],'RGBA')
    w,h=im.size; pad=int(max(w,h)*0.04)
    canvas=Image.new('RGBA',(w+2*pad,h+2*pad),(0,0,0,0)); canvas.paste(im,(pad,pad))
    s=512/max(canvas.size)
    canvas=canvas.resize((max(1,round(canvas.size[0]*s)),max(1,round(canvas.size[1]*s))),Image.LANCZOS)
    return canvas, tuple(int(x) for x in fg)
jobs=[('cs2','cs2.png',(255,255,255),(238,238,238),False),
      ('dota2','dota2.jpg',(255,255,255),None,False),
      ('lol','league.jpg','corner','keep',False),   # League of Legends game logo (lcs.jpg is the older LCS mark)
      ('r6','r6.jpg',(255,255,255),(238,238,238),False),
      ('val','valorant.jpg',(0,0,0),None,True)]
for name,f,bg,col,crop in jobs:
    if bg=='corner': bg=tuple(int(x) for x in np.array(Image.open(U+f).convert('RGB'))[3,3])
    im,fg=extract_colour(U+f,bg) if col=='keep' else extract(U+f,bg,col,crop)
    im.save(f'public/logos/{name}.png'); print(name, im.size, 'artwork colour', fg)
# contact sheet on the site's navy to check the result
sheet=Image.new('RGBA',(5*300,300),(0,21,56,255))
for i,(name,*_) in enumerate(jobs):
    im=Image.open(f'public/logos/{name}.png'); im.thumbnail((240,240))
    sheet.alpha_composite(im,(i*300+(300-im.size[0])//2,(300-im.size[1])//2))
sheet.convert('RGB').save('/tmp/logo-sheet.png')
