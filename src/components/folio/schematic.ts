// Reads the block subset of Sponge Schematic v2/v3.
// https://github.com/SpongePowered/Schematic-Specification/tree/master/versions
// This importer never executes or exposes NBT entity/block-entity content.
export type SchematicPoint = { x: number; y: number; z: number };
export type SchematicBlock = SchematicPoint & { id: string; properties?: Record<string,string> };
export type Schematic = {
  version: 2 | 3;
  width: number;
  height: number;
  length: number;
  offset: [number, number, number];
  blocks: SchematicBlock[];
  targets: SchematicPoint[];
};

export const schematicLimits = {
  compressedBytes: 2 * 1024 * 1024,
  inflatedBytes: 8 * 1024 * 1024,
  axis: 128,
  volume: 262144,
  solidBlocks: 50000,
  targetBlocks: 128,
} as const;

type Value = number | Uint8Array | number[] | Compound;
type Compound = Map<string, Value>;
type Scope = 'root' | 'schematic' | 'blocks' | 'palette' | 'skip';

function fail(message = 'This schematic is truncated or malformed.'): never {
  throw new Error(message);
}

class Reader {
  private pos = 0;
  private readonly view: DataView;
  private readonly decoder = new TextDecoder();
  private work = 0;
  constructor(private readonly bytes: Uint8Array) {
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }
  private take(length: number) {
    const offset = this.pos;
    this.pos += length;
    if (length < 0 || this.pos > this.bytes.length) fail();
    return offset;
  }
  private byte() { return this.view.getUint8(this.take(1)); }
  private short() { return this.view.getUint16(this.take(2)); }
  private int() { return this.view.getInt32(this.take(4)); }
  private string(keep = true) {
    const n = this.short(), start = this.take(n);
    return keep ? this.decoder.decode(this.bytes.subarray(start, start + n)) : '';
  }
  private payload(type: number, depth: number, scope: Scope, keep: boolean): Value {
    if (++this.work > 300000 || depth > 24)
      fail('This schematic has too much nested data to preview.');
    switch(type) {
      case 1: return this.byte();
      case 2: return this.short();
      case 3: return this.int();
      case 4: this.take(8); return 0;
      case 5: this.take(4); return 0;
      case 6: this.take(8); return 0;
      case 7: {
        const n = this.int(), start = this.take(n);
        return keep ? this.bytes.subarray(start, start + n) : 0;
      }
      case 8: this.string(false); return 0;
      case 9: {
        const child = this.byte(), n = this.int();
        if (n < 0 || child > 12 || (child === 0 && n > 0)) fail();
        const stride = ([0, 1, 2, 4, 8, 4, 8] as const)[child];
        if (stride) this.take(stride * n);
        else for (let i = 0; i < n; i++) this.payload(child, depth + 1, 'skip', false);
        return 0;
      }
      case 10: return this.compound(scope, depth);
      case 11: {
        const n = this.int();
        if (n < 0) fail();
        if (keep) {
          if (n !== 3) fail('The schematic offset must contain three coordinates.');
          return [this.int(), this.int(), this.int()];
        }
        this.take(n * 4); return 0;
      }
      case 12: this.take(this.int() * 8); return 0;
      default: return fail();
    }
  }
  private compound(scope: Scope, depth: number): Compound {
    const result: Compound = new Map();
    for (;;) {
      const type = this.byte();
      if (!type) return result;
      const name = this.string(scope !== 'skip');
      let expected = 0;
      let childScope: Scope = 'skip';
      if (scope === 'root' || scope === 'schematic') {
        if (name === 'Schematic' && scope === 'root') { expected = 10; childScope = 'schematic'; }
        else if (name === 'Version' || name === 'DataVersion') expected = 3;
        else if (name === 'Width' || name === 'Height' || name === 'Length') expected = 2;
        else if (name === 'Offset') expected = 11;
        else if (name === 'Blocks') { expected = 10; childScope = 'blocks'; }
        else if (name === 'Palette') { expected = 10; childScope = 'palette'; }
        else if (name === 'BlockData') expected = 7;
      } else if (scope === 'blocks') {
        if (name === 'Palette') { expected = 10; childScope = 'palette'; }
        else if (name === 'Data') expected = 7;
      } else if (scope === 'palette') {
        expected = 3;
        if (result.size >= 4096 || name.length > 512) fail('This block palette is too large.');
      }
      if (expected && (expected !== type || result.has(name))) fail();
      const value = this.payload(type, depth + 1, childScope, !!expected);
      if (expected) result.set(name, value);
    }
  }
  read() {
    if (this.byte() !== 10) fail();
    this.string(false);
    const result = this.compound('root', 0);
    if (this.pos !== this.bytes.length) fail();
    return result;
  }
}

async function inflate(source: Blob) {
  if (!source.size || source.size > schematicLimits.compressedBytes)
    fail('Choose a WorldEdit .schem file smaller than 2 MB.');
  const header = new Uint8Array(await source.slice(0, 3).arrayBuffer());
  if (header[0] !== 0x1f || header[1] !== 0x8b || header[2] !== 8)
    fail('Expected a gzip-compressed WorldEdit .schem (not .schematic or .litematic).');
  if (typeof DecompressionStream === 'undefined')
    fail('This browser cannot open compressed schematics. Try a current Chrome, Firefox or Safari.');
  const stream = source.stream().pipeThrough(new DecompressionStream('gzip'));
  const reader = stream.getReader(), chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > schematicLimits.inflatedBytes) {
        await reader.cancel().catch(() => {});
        fail('This schematic expands beyond the 8 MB preview limit.');
      }
      chunks.push(value);
    }
  } catch (error) {
    if (size > schematicLimits.inflatedBytes) throw error;
    fail('Could not read the compressed schematic; export it again in WorldEdit.');
  } finally {
    reader.releaseLock();
  }
  const output = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { output.set(chunk, offset); offset += chunk.length; }
  return output;
}

const air = new Set(['minecraft:air','minecraft:cave_air','minecraft:void_air','minecraft:structure_void']);

export async function importSchematic(file: Blob): Promise<Schematic> {
  const root = new Reader(await inflate(file)).read();
  const nested = root.get('Schematic');
  const schem = nested instanceof Map ? nested : root;
  const version = schem.get('Version');
  if (version !== 2 && version !== 3)
    fail('Use a Sponge v2 or v3 .schem exported from WorldEdit.');
  const width = schem.get('Width'), height = schem.get('Height'), length = schem.get('Length');
  if (typeof width !== 'number' || typeof height !== 'number' || typeof length !== 'number' ||
      !width || !height || !length) fail();
  const layer = width * length, volume = layer * height;
  if (Math.max(width,height,length) > schematicLimits.axis || volume > schematicLimits.volume)
    fail('Selection too large. Use at most 128 blocks per axis and 262,144 total cells.');
  const container = version === 3 ? schem.get('Blocks') : schem;
  const palette = container instanceof Map ? container.get('Palette') : undefined;
  const data = container instanceof Map ? container.get(version === 3 ? 'Data' : 'BlockData') : undefined;
  if (!(palette instanceof Map) || !(data instanceof Uint8Array) || !palette.size)
    fail('This schematic has no local block palette or block data.');
  const ids = new Map<number, string>();
  const states = new Map<number,Record<string,string>>();
  for (const [state,index] of palette) {
    let id = state.split('[', 1)[0];
    if (!id.includes(':')) id = 'minecraft:' + id;
    if (!/^[a-z0-9_.-]+:[a-z0-9_./-]+$/.test(id) ||
        typeof index !== 'number' || index < 0 || ids.has(index)) fail();
    ids.set(index,id);
    const suffix=state.match(/\[([^\]]*)\]$/)?.[1];
    if(suffix)states.set(index,Object.fromEntries(suffix.split(',').map(v=>v.split('=',2)).filter(([key,value])=>key&&value&&/^[a-z0-9_]+$/.test(key)&&/^[a-z0-9_]+$/.test(value))));

  }
  const rawOffset = schem.get('Offset');
  const offset: Schematic['offset'] = Array.isArray(rawOffset)
    ? [rawOffset[0],rawOffset[1],rawOffset[2]] : [0,0,0];
  const blocks: SchematicBlock[] = [], targets: SchematicPoint[] = [];
  let cursor = 0;
  for (let i = 0; i < volume; i++) {
    let index = 0;
    for (let part = 0; ; part++) {
      if (cursor >= data.length || part === 5) fail();
      const b = data[cursor++];
      if (part === 4 && b > 7) fail();
      index += (b & 127) * 2**(part*7);
      if (!(b & 128)) break;
    }
    const id = ids.get(index);
    if (!id) fail('The schematic refers to a block missing from its palette.');
    if (air.has(id)) continue;
    const x = i % width, y = Math.floor(i / layer), z = Math.floor(i / width) % length;
    if (blocks.length >= schematicLimits.solidBlocks)
      fail('Too many solid blocks. Split this build into selections of 50,000 blocks or fewer.');
    blocks.push({x,y,z,id,properties:states.get(index)});
    if (id === 'minecraft:target') {
      if (targets.length >= schematicLimits.targetBlocks)
        fail('Use at most 128 Target Blocks in one schematic.');
      targets.push({x,y,z});
    }
  }
  if (cursor !== data.length) fail();
  if (!blocks.length) fail('The selection contains no visible blocks.');
  return {version,width,height,length,offset,blocks,targets};
}

