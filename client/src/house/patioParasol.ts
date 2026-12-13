import * as T from "three";
import type { Materials } from "./materials";
type P=[number,number,number];

export function teaParasolFabric(m:Materials,x:number,z:number,yFloor:number){
  const group=new T.Group();group.name="garden_parasol_ivory_ruffle";
  group.position.set(x,yFloor,z);
  const cloth=m.windowTrim.clone();cloth.color.setHex(0xfff7ea);cloth.side=T.DoubleSide;
  const roseCloth=cloth.clone();roseCloth.color.setHex(0xe8bcc8);
  const ruffle=cloth.clone();ruffle.color.setHex(0xf3e2c8);
  const tassels=cloth.clone();tassels.color.setHex(0xead6b6);
  const p:number[]=[],pRose:number[]=[],v:number[]=[],t:number[]=[];
  const tri=(buffer:number[],a:P,b:P,c:P)=>buffer.push(...a,...b,...c);
  const N=36;
  const at=(j:number,f:number,y:number):P=>[Math.cos(j/N*2*Math.PI)*f,y,Math.sin(j/N*2*Math.PI)*f];
  const seam=(j:number)=>Math.cos(j/4*Math.PI*2);
  const peak:P=[0,2.34,0];
  for(let i=0;i<N;i++){
    const k=i+1;
    const a=at(i,.94+seam(i)*.030,1.965+seam(i)*.011);
    const b=at(k,.94+seam(k)*.030,1.965+seam(k)*.011);
    const a1=at(i,.48,2.235), b1=at(k,.48,2.235);
    const hemA=at(i,.96+seam(i)*.028,1.89+seam(i)*.034);
    const hemB=at(k,.96+seam(k)*.028,1.89+seam(k)*.034);
    const gore=Math.floor(i/3)%2===0?p:pRose;
    tri(gore,peak,b1,a1);tri(gore,a1,b1,b);tri(gore,a1,b,a);
    tri(v,b,a,hemA);tri(v,b,hemA,hemB);
    if(i%2===0){
      const thread=(u:number,d:number):P=>[
        T.MathUtils.lerp(hemA[0],hemB[0],u)*1.001,
        T.MathUtils.lerp(hemA[1],hemB[1],u)+.004-d,
        T.MathUtils.lerp(hemA[2],hemB[2],u)*1.001,
      ];
      const a=thread(.38,0),b=thread(.62,0),c=thread(.58,.058),d=thread(.41,.056);
      tri(t,b,a,d);tri(t,b,d,c);
    }
  }
  for(const [name,points,mat] of [["ivory_canopy",p,cloth],["rose_canopy",pRose,roseCloth],["scalloped_hem",v,ruffle],["tassel_fringe",t,tassels]] as const){
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(points,3));
    g.setAttribute("uv",new T.Float32BufferAttribute(new Float32Array(points.length/3*2),2));
    g.computeVertexNormals();
    const mesh=new T.Mesh(g,mat);mesh.name=name;mesh.castShadow=false;mesh.receiveShadow=true;
    group.add(mesh);
  }
  return {group,materials:[cloth,roseCloth,ruffle,tassels]};
}
