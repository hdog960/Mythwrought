import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const axes = [[1, 2], [0, 2], [0, 1]];

// Independent exact per-unit appearance census. UV is affine on each
// original quad; reconstruct its value at each unit face center.
export function appearanceCells(row){
  const m=new Map(),v=row.values;
  assert.equal(v.length % 54, 0);
  for(let i=0;i<v.length;i+=54){
    const p=v.slice(i,i+3),q=v.slice(i+9,i+12),r=v.slice(i+18,i+21);
    const a=q.map((n,j)=>n-p[j]),b=r.map((n,j)=>n-p[j]);
    const n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const axis=n.findIndex(k=>k!==0),[u,w]=axes[axis],plane=p[axis];
    const loU=Math.min(p[u],q[u],r[u]),hiU=Math.max(p[u],q[u],r[u]);
    const loV=Math.min(p[w],q[w],r[w]),hiV=Math.max(p[w],q[w],r[w]);
    const color=v.slice(i+3,i+6),tag=v[i+8];
    const sample=(a,b,k)=>{
      // Solve the affine map from the first triangle's two edge vectors.
      const det=(q[u]-p[u])*(r[w]-p[w])-(q[w]-p[w])*(r[u]-p[u]);
      const aa=((a-p[u])*(r[w]-p[w])-(b-p[w])*(r[u]-p[u]))/det;
      const bb=((q[u]-p[u])*(b-p[w])-(q[w]-p[w])*(a-p[u]))/det;
      const value=v[i+k]+aa*(v[i+9+k]-v[i+k])+bb*(v[i+18+k]-v[i+k]);
      // Canonical UV is integral/half-integral here. Normalize only floating
      // arithmetic noise in the independent barycentric reconstruction.
      assert.ok(Math.abs(value*2-Math.round(value*2))<1e-8);
      return Math.round(value*2)/2;
    };
    for(let a=loU;a<hiU;a++)for(let b=loV;b<hiV;b++){
      const k=[axis,Math.sign(n[axis]),plane,a,b,tag,...color,
        sample(a+.5,b+.5,6),sample(a+.5,b+.5,7)].join('|');
      m.set(k,(m.get(k)??0)+1);
    }
  }
  return m;
}

export function atlasAppearance(rows) {
  const digest = createHash('sha256');
  let unitFaces = 0, vegetationFaces = 0;
  for (const row of rows.toSorted((a, b) => a.key.localeCompare(b.key))) {
    digest.update(row.key + '\n');
    const faces = [...appearanceCells(row)].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
    for (const [face, count] of faces) {
      digest.update(face + '=' + count + '\n');
      unitFaces += count;
      if ([516, 530].includes(Number(face.split('|')[5]))) vegetationFaces += count;
    }
  }
  return { owners: rows.length, unitFaces, vegetationFaces, sha256: digest.digest('hex') };
}
