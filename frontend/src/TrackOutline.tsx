import React from 'react'

export default function TrackOutline({points,name}:{
 points?:number[][]|null;name:string
}) {
 if(!points||points.length<2)return null
 const valid=points.filter(p=>p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1]))
 if(valid.length<2)return null
 const xs=valid.map(p=>p[0]),ys=valid.map(p=>p[1])
 const minX=Math.min(...xs),maxX=Math.max(...xs)
 const minY=Math.min(...ys),maxY=Math.max(...ys)
 const width=maxX-minX,height=maxY-minY
 if(!width&&!height)return null
 const scale=Math.min(280/(width||1e-9),180/(height||1e-9))
 const offsetX=(320-width*scale)/2,offsetY=(220-height*scale)/2
 const path=valid.map((p,i)=>`${i?'L':'M'}${((p[0]-minX)*scale+offsetX).toFixed(2)},${((maxY-p[1])*scale+offsetY).toFixed(2)}`).join(' ')
 return <svg className="track-outline" viewBox="0 0 320 220"
  role="img" aria-label={`Trazado de ${name}`}>
  <path d={path} fill="none" stroke="currentColor" strokeWidth="3.5"
   strokeLinecap="round" strokeLinejoin="round"/>
 </svg>
}
