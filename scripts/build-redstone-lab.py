"""Generate the original BIXPURR Redstone Lab as a deterministic Sponge v3 .schem."""
from pathlib import Path
from struct import pack
import gzip

W, H, L = 43, 13, 53
palette = ['air', 'deepslate_bricks', 'polished_deepslate', 'stone_bricks',
           'waxed_cut_copper', 'waxed_oxidized_cut_copper', 'redstone_block',
           'redstone_lamp[lit=true]', 'glass', 'lantern[hanging=true,waterlogged=false]',
           'target', 'spruce_planks', 'smooth_stone', 'chiseled_deepslate']
AIR, BRICK, STONE, TRIM, COPPER, OXIDE, RED, LAMP, GLASS, LANTERN, TARGET, WOOD, SLAB, CHISEL = range(len(palette))
data = bytearray(W*H*L)
def put(x,y,z,b):
    assert 0 <= x < W and 0 <= y < H and 0 <= z < L
    data[(y*L+z)*W+x] = b
def fill(x0,x1,y0,y1,z0,z1,b):
    for z in range(z0,z1+1):
        for y in range(y0,y1+1):
            for x in range(x0,x1+1):
                put(x,y,z,b)

# Broad central runway, three bays across each side, and a sealed shell.
fill(0,42,0,0,0,52,STONE)
fill(17,25,0,0,1,51,TRIM)
for x in (16,26):
    fill(x,x,0,0,1,51,COPPER)
for x in (0,42):
    fill(x,x,1,10,0,52,BRICK)
for z in (0,52):
    fill(0,42,1,10,z,z,BRICK)
for x in range(43):
    y = 8 + min(4, (21-abs(x-21))//4)
    fill(x,x,y,y,0,52,BRICK)
    for z in (0,52):
        fill(x,x,9,y,z,z,BRICK) if y >= 9 else None
for z in (6,16,26,36,46):
    for x in (3,12,16,26,30,39):
        fill(x,x,1,8,z,z,CHISEL)
        put(x,2,z,OXIDE)
        put(x,7,z,LAMP)
    for x in range(3,40):
        y = 7 + min(4, (21-abs(x-21))//4)
        put(x,y,z,OXIDE if x%4 else COPPER)
    for x in (9,18,24,33):
        y = 7 + min(4, (21-abs(x-21))//4)
        put(x,y-1,z,LANTERN)
for z in range(3,51):
    for x in (4,38):
        put(x,0,z,LAMP if z%5==0 else OXIDE)
    for x in (19,23):
        put(x,0,z,RED if z%7==0 else SLAB)
# Copper-framed rear reactor behind glass; purely architectural.
fill(15,27,1,1,2,5,CHISEL)
for x in range(15,28):
    for y in range(2,8):
        put(x,y,4,COPPER if x in (15,27) or y in (2,7) else GLASS)
        if 18<=x<=24:
            put(x,y,2,LAMP if (x+y)%2==0 else RED)
for x in (5,11,31,37):
    fill(x,x+1,1,1,8,11,WOOD)
    fill(x,x+1,1,1,41,44,WOOD)
# (x,z) order matches lab exhibits: Archive, live builds, upstream gallery.
stations=[(7,19),(12,19),(7,25),(12,25),(7,31),
          (31,31),(36,31),(31,38),(36,38),(31,23),(36,23),
          (18,13),(24,13)]
for i,(x,z) in enumerate(stations):
    fill(x-1,x+1,0,0,z-1,z+1,(OXIDE,COPPER,SLAB)[0 if i<5 else 1 if i<11 else 2])
    put(x,1,z,CHISEL)
    put(x,2,z,TARGET)

def name(s):
    q=s.encode()
    return pack('>H',len(q))+q
def tag(t,n,p):
    return bytes([t])+name(n)+p
def integer(n,v):
    return tag(3,n,pack('>i',v))
def short(n,v):
    return tag(2,n,pack('>h',v))
def compound(n,*parts):
    return tag(10,n,b''.join(parts)+b'\0')

nbt=compound('Schematic',integer('Version',3),integer('DataVersion',3955),
             short('Width',W),short('Height',H),short('Length',L),
             tag(11,'Offset',pack('>iiii',3,0,0,0)),
             compound('Blocks',compound('Palette',*(integer('minecraft:'+b,i) for i,b in enumerate(palette))),
                      tag(7,'Data',pack('>i',len(data))+data)))
dest=Path(__file__).resolve().parents[1]/'public/folio/worlds/bixpurr-redstone-lab.schem'
dest.write_bytes(gzip.compress(nbt,mtime=0))
print(f'{W} x {H} x {L}; {sum(bool(b) for b in data)} non-air; {data.count(TARGET)} exhibit markers')

