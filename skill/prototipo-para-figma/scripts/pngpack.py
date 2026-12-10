import zlib,struct,sys,math
def pack(data:bytes, path, W=1024):
    # 4-byte length prefix
    payload=struct.pack('>I',len(data))+data
    H=max(1,math.ceil(len(payload)/W))
    payload=payload+b'\0'*(W*H-len(payload))
    raw=b''.join(b'\0'+payload[i*W:(i+1)*W] for i in range(H))
    comp=zlib.compress(raw,9)
    def ch(t,d): return struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
    png=b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('>IIBBBBB',W,H,8,0,0,0,0))+ch(b'IDAT',comp)+ch(b'IEND',b'')
    open(path,'wb').write(png); return W,H,len(png)
if __name__=='__main__':
    d=open(sys.argv[1],'rb').read(); print(pack(d,sys.argv[2]))
