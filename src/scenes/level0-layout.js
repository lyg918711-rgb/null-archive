// Fixed layout: the same corridors remain familiar across visits.
export const CELL = 12;
export const COUNT = 12;
export const HALF = CELL * COUNT / 2;
export const SPAWN = { x: -54, z: -54 };
export const PAGE = { x: -51.5, z: -54 };
export const EXIT = { x: HALF - 0.45, z: 42 };
export const CITY_WALL = { x: -30, z: -HALF + .24 };

export function createLayout() {
  let seed = 18807;
  const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  const walls = [], lamps = [], beams = [];
  const buckets = new Map();
  const index = v => Math.floor((v + HALF) / CELL);
  const key = (i, j) => j * (COUNT + 2) + i;
  function wall(x, z, w, d) {
    const box = { x, z, w, d, left: x-w/2-.24, right: x+w/2+.24, top: z-d/2-.24, bottom: z+d/2+.24 };
    walls.push(box);
    for (let j = index(box.top); j <= index(box.bottom); j++) {
      for (let i = index(box.left); i <= index(box.right); i++) {
        const id = key(i,j);
        if (!buckets.has(id)) buckets.set(id, []);
        buckets.get(id).push(box);
      }
    }
  }
  function blocked(x, z) {
    if (Math.max(Math.abs(x), Math.abs(z)) >= HALF - .41) return true;
    const nearby = buckets.get(key(index(x), index(z)));
    return nearby?.some(b => x>b.left && x<b.right && z>b.top && z<b.bottom) ?? false;
  }
  for (const side of [-HALF, HALF]) {
    wall(0, side, 2*HALF, .34);
    wall(side, 0, .34, 2*HALF);
  }
  // Each cell has at least one passage towards the north-west root.
  // Extra passages form loops. The central four-by-four hall has no partitions.
  const hall = (i,j) => i>=4 && i<8 && j>=4 && j<8;
  function divide(x,z,horizontal,open) {
    const segment = (offset,length) => horizontal
      ? wall(x+offset,z,length,.34) : wall(x,z+offset,.34,length);
    if (!open) return segment(0,CELL);
    if (rand()<.24) return;
    const gap = 2.6+rand()*2;
    const offset = (rand()-.5)*5;
    const a = (CELL-gap)/2+offset, b = CELL-gap-a;
    segment((a-CELL)/2,a);
    segment((CELL-b)/2,b);
  }
  for (let j=0;j<COUNT;j++) for (let i=0;i<COUNT;i++) {
    const x = i*CELL-HALF+6, z = j*CELL-HALF+6;
    const west = !j || (i>0 && rand()<.5);
    if (i && !(hall(i,j)&&hall(i-1,j)) && !(j===1 && i>=2 && i<=3)) {
      divide(x-6,z,false,west || rand()<.5);
    }
    if (j && !(hall(i,j)&&hall(i,j-1))) divide(x,z-6,true,!west || rand()<.5);
    const dark = i<4 && j>=7;
    const columns = hall(i,j);
    if (columns) {
      for (const dx of [-3,3]) for (const dz of [-3,3]) wall(x+dx,z+dz,.88,.88);
      for (const dx of [-3,3]) beams.push({x:x+dx,z,w:.94,d:12});
    } else if (!(j===1 && i<=3) && !(i===11 && j===9)) {
      if (i>=8 && j<5) {
        for (const dz of [-2.6,0,2.6]) wall(x+(dz===0?1:-1),z+dz,5,.28);
      } else if (rand()<.5) {
        wall(x-1,z-1,5.6,.32);
        wall(x+1.64,z+.94,.32,3.56);
      } else {
        for (const dx of [-2,2]) wall(x+dx,z,.85,.85);
      }
    }
    for (const dz of [-3,3]) for (const dx of [-3,3]) {
      const lx = columns ? x : x+dx;
      if (columns && dx<0) continue;
      if (blocked(lx,z+dz) || blocked(lx-1.2,z+dz) || blocked(lx+1.2,z+dz)) continue;
      lamps.push({x:lx,z:z+dz,lit:rand()>(dark?.68:.095)});
    }
  }
  return { walls, lamps, beams, blocked };
}

