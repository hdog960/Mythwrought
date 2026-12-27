import assert from'node:assert/strict';import{writeFile,rename,lstat}from'node:fs/promises';
export async function atomicProof(path,document){
 const absent=await lstat(path).then(()=>false,e=>{if(e.code==='ENOENT')return true;throw e;});assert(absent,'Refuse existing proof');
 const tmp=path+'.tmp';await writeFile(tmp,JSON.stringify(document,null,2)+'\n',{flag:'wx'});await rename(tmp,path);
}
