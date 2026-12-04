import React, {useEffect, useRef, useState} from 'react'

export type ProfileUser = {
 id:number; username:string; nombre?:string|null; apellido?:string|null;
 escuderia:string; correo?:string|null; foto_perfil?:string|null
}

function imageSource(photo?:string|null) {
 const value=(photo||'').trim()
 if(!value)return ''
 if(value.startsWith('data:')||/^https?:\/\//.test(value))return value
 const raw=value.replace(/\s/g,'')
 const mime=raw.startsWith('/9j/')?'image/jpeg':
   raw.startsWith('UklGR')?'image/webp':
   raw.startsWith('R0lGOD')?'image/gif':'image/png'
 return `data:${mime};base64,${raw}`
}

export function Photo({photo,name,onEdit}:{
 photo?:string|null;name:string;onEdit?:()=>void
}) {
 const dialog=useRef<HTMLDialogElement>(null)
 const [failed,setFailed]=useState(false)
 const src=imageSource(photo)
 useEffect(()=>setFailed(false),[photo])
 return <>
  <button type="button" className="photo-trigger"
   aria-label={`Ver foto de ${name}`}
   onClick={()=>dialog.current?.showModal()}>
   {src&&!failed
    ?<img className="profile-avatar" src={src} alt={name}
       onError={()=>setFailed(true)}/>
    :<span className="profile-avatar profile-initial">{name.slice(0,1).toUpperCase()}</span>}
  </button>
  <dialog ref={dialog} className="photo-dialog" aria-label={`Foto de ${name}`}
   onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close()}}>
   <div className="photo-dialog-head">
    <strong>{name}</strong>
    <button type="button" autoFocus aria-label="Cerrar foto"
     onClick={()=>dialog.current?.close()}>✕</button>
   </div>
   <div className="photo-square">
    {src&&!failed
     ?<img src={src} alt={name} onError={()=>setFailed(true)}/>
     :<span>{src?'No se pudo cargar la foto':'Sin foto de perfil'}</span>}
   </div>
   {onEdit&&<button type="button" className="cta"
    onClick={()=>{dialog.current?.close();onEdit()}}>CAMBIAR FOTO</button>}
  </dialog>
 </>
}

export function Profile({onSaved,onLogout}:{
 onSaved:(user:ProfileUser)=>void;onLogout:()=>void
}) {
 const [form,setForm]=useState<ProfileUser|null>(null)
 const [pendingPhoto,setPendingPhoto]=useState<string|null>(null)
 const [error,setError]=useState('')
 const [message,setMessage]=useState('')
 const [busy,setBusy]=useState(false)
 const input=useRef<HTMLInputElement>(null)

 useEffect(()=>{
  let active=true
  fetch('/api/me/profile').then(async r=>{
   if(!r.ok)throw Error('No se pudo cargar el perfil')
   return r.json()
  }).then(d=>{if(active)setForm(d.user)})
   .catch(e=>{if(active)setError(e.message)})
  return ()=>{active=false}
 },[])

 function choose(file?:File) {
  setError('');setMessage('')
  if(!file)return
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)){
   setError('Selecciona una imagen PNG, JPG o WEBP');return
  }
  if(file.size>2*1024*1024){setError('La imagen debe pesar como máximo 2 MB');return}
  const reader=new FileReader()
  reader.onerror=()=>setError('No se pudo leer la imagen')
  reader.onload=()=>{
   const value=String(reader.result)
   const img=new Image()
   img.onload=()=>setPendingPhoto(value)
   img.onerror=()=>setError('No se pudo abrir esa imagen')
   img.src=value
  }
  reader.readAsDataURL(file)
 }

 async function save(e:React.FormEvent) {
  e.preventDefault()
  if(!form||busy)return
  setBusy(true);setError('');setMessage('')
  try{
   const r=await fetch('/api/me/profile',{
    method:'PUT',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({
     nombre:form.nombre||'',apellido:form.apellido||'',
     escuderia:form.escuderia,correo:form.correo||'',
     foto_perfil:pendingPhoto
    })
   })
   const d=await r.json()
   if(!r.ok)throw Error(typeof d.detail==='string'?d.detail:'Revisa los datos del perfil')
   setForm(d.user);setPendingPhoto(null);onSaved(d.user)
   setMessage('Perfil guardado')
  }catch(e){setError(e instanceof Error?e.message:'No se pudo guardar')}
  finally{setBusy(false)}
 }

 if(!form)return <p role="status">{error||'Cargando perfil…'}</p>
 return <form className="profile-panel" onSubmit={save}>
  <div className="profile-photo-row">
   <Photo photo={pendingPhoto||form.foto_perfil}
    name={form.escuderia||form.username} onEdit={()=>input.current?.click()}/>
   <div>
    <button className="cta" type="button" disabled={busy}
     onClick={()=>input.current?.click()}>CAMBIAR FOTO</button>
    <small>PNG, JPG o WEBP · hasta 2 MB</small>
    {pendingPhoto&&<button className="profile-link" type="button"
      disabled={busy} onClick={()=>setPendingPhoto(null)}>Descartar foto seleccionada</button>}
   </div>
  </div>
  <input hidden ref={input} type="file" accept="image/png,image/jpeg,image/webp"
   onChange={e=>{choose(e.target.files?.[0]);e.target.value=''}}/>
  <fieldset disabled={busy} className="profile-fields">
   <label>Usuario<input value={form.username} readOnly/></label>
   <label>Escudería<input required maxLength={120} value={form.escuderia||''}
    onChange={e=>setForm({...form,escuderia:e.target.value})}/></label>
   <label>Nombre<input maxLength={120} autoComplete="given-name"
    value={form.nombre||''} onChange={e=>setForm({...form,nombre:e.target.value})}/></label>
   <label>Apellido<input maxLength={120} autoComplete="family-name"
    value={form.apellido||''} onChange={e=>setForm({...form,apellido:e.target.value})}/></label>
   <label>Correo<input type="email" maxLength={254} autoComplete="email"
    value={form.correo||''} onChange={e=>setForm({...form,correo:e.target.value})}/></label>
  </fieldset>
  {error&&<p className="error" role="alert">{error}</p>}
  {message&&<p className="profile-success" role="status">{message}</p>}
  <div className="profile-actions">
   <button className="cta" disabled={busy} type="submit">
    {busy?'GUARDANDO…':'GUARDAR CAMBIOS'}</button>
   <button type="button" className="profile-link" disabled={busy}
    onClick={onLogout}>Cerrar sesión</button>
  </div>
 </form>
}
