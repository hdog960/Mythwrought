// Exact private cold intake for the two detached roof controls. Only invoked by the source producer.
const owners=new WeakMap()
const pins=[
 ["r2:temple:enchanted-forest:medium:05","20d2cc6aed51dabcf02c02dbfd949bec172a85d7550d9380b623d66d98c873c7","225d57a3b127cfb82b9e9f9f76925be111195afb50b51fb0d6e3c382d195757f","pack3:026",7482,[-107,2,-2]],
 ["r2:pet-shop:temperate:small:05","4bd45bc0ccf46bd2a9f6f9fe98edaa1deebd70eecae88e2a86dba81c78c8fb8b","65e397391bbe06783ffa2bd834ddd2801e6b0418e905998deb137ebe9f04e52f","pack3:023",7511,[-45,4,-7]],
 ["r2:potion-shop:temperate:small:01","2ad1201ead0bf8dc065459703a909eeaf70393249d0709b250b4bfe7bad10ecc","473e130f4b0b4254299c828e776ec15b8982eedcd8ad476a30a604371537dbc8","pack3:023",9616,[-12,3,-26]],
 ['r2:general-store:snow:medium:05','b731c6f8a2fb205894e87ba876614e030c17a56b7961729dbc9ed38d2b5f91e7','725d2c3b68081ad0f9ed884c4c988c4fb53402f7828a834c573d479de6150797','pack3:025',9137,[469,17,470]],
 ['r2:general-store:enchanted-forest:large:05','67e5f821481bf6060c37f244e6f65e673f1afeef9be9c631b884f61c8eb31496','e9aefbc053ac5bb5b6100dcd2e4978441400133875a9c6424b4b40b11674c242','pack3:026',8712,[455,21,458]]
]
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const digest=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(x)))),v=>v.toString(16).padStart(2,'0')).join('')
export async function openNorthControl(world,b,c,origin){
 const p=pins.find(t=>t[0]===b.id)
 if(!p||owners.has(world)||world.seed!==1417612859||world.base?.generationProfile?.generator!=='mythwrought-world-ascension-v120'||!same(p[5],origin))throw Error('Foreign control')
 const source=structuredClone(b),contract=structuredClone(c)
 if(await digest(source)!==p[1]||contract.canonicalId!==p[0]||contract.sourceVersion!==p[1]||await digest(contract)!==p[2])throw Error('Foreign source or contract')
 const cells=source.voxels.filter(t=>t.kind==='roof').map(t=>{
  if(t.material!==p[3]||t.orientation!==undefined||t.physicalVariant!==undefined)throw Error('Changed stock roof')
  return {asset:t.material,orientation:0,at:[t.x,t.y,t.z].map((n,i)=>p[5][i]+n)}
 })
 const points=new Set(cells.map(t=>String(t.at)))
 if(points.size!==p[4]||cells.length!==p[4]||owners.has(world))throw Error('Bad roof ownership')
 owners.set(world,{points,asset:p[3]})
 return cells
}
export function exactNorthWorld(world,doc){
 const p=owners.get(world)
 if(!p||doc.worldId!=='seed-'+world.seed||doc.seed!==world.seed||doc.entries.length!==p.points.size)return false
 const check=new Set(p.points)
 return doc.entries.every(r=>r.asset===p.asset&&r.orientation===0&&r.authoredRoof===undefined&&r.cleared===undefined&&check.delete(String(r.at)))&&!check.size
}
