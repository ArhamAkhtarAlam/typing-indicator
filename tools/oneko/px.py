import zlib,struct
def read(p):
    b=open(p,'rb').read(); i=8; idat=b''; pal=trns=None
    while i<len(b):
        n,t=struct.unpack('>I4s',b[i:i+8]); d=b[i+8:i+8+n]; i+=12+n
        if t==b'IHDR': w,h,bd,ct=struct.unpack('>IIBB',d[:10])
        elif t==b'PLTE': pal=d
        elif t==b'tRNS': trns=d
        elif t==b'IDAT': idat+=d
    ch={0:1,2:3,3:1,4:2,6:4}[ct]; bpp=max(1,ch*bd//8); st=(w*ch*bd+7)//8; raw=zlib.decompress(idat); prev=bytearray(st); out=[]
    for y in range(h):
        f=raw[y*(st+1)]; l=bytearray(raw[y*(st+1)+1:(y+1)*(st+1)])
        for x in range(st):
            a=l[x-bpp] if x>=bpp else 0; u=prev[x]; c=prev[x-bpp] if x>=bpp else 0
            if f==1:l[x]=(l[x]+a)&255
            elif f==2:l[x]=(l[x]+u)&255
            elif f==3:l[x]=(l[x]+(a+u)//2)&255
            elif f==4:
                q=a+u-c; pa,pb,pc=abs(q-a),abs(q-u),abs(q-c); l[x]=(l[x]+(a if pa<=pb and pa<=pc else u if pb<=pc else c))&255
        prev=l; row=[]
        for x in range(w):
            if bd<8: v=(l[x*bd//8]>>(8-bd-(x*bd%8)))&((1<<bd)-1); p=(v,)
            else: p=tuple(l[x*bpp:x*bpp+bpp:bd//8])
            if ct==3: v=p[0]; p=tuple(pal[v*3:v*3+3])+((trns[v] if trns and v<len(trns) else 255),)
            elif ct==0: p=(p[0],)*3+(255,)
            elif ct==4: p=(p[0],)*3+(p[1],)
            elif ct==2: p=p+(255,)
            row.append(p)
        out.append(row)
    return out
def write(p,rows):
    h,w=len(rows),len(rows[0]); raw=b''.join(b'\0'+b''.join(bytes(c) for c in r) for r in rows)
    k=lambda t,d: struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d))
    open(p,'wb').write(b'\x89PNG\r\n\x1a\n'+k(b'IHDR',struct.pack('>IIBBBBB',w,h,8,6,0,0,0))+k(b'IDAT',zlib.compress(raw,9))+k(b'IEND',b''))
def load(p):   # '.' clear, 'o' white, '#' black
    return [[('.' if c[3]<128 else 'o' if c[0]>128 else '#') for c in r] for r in read(p)]
