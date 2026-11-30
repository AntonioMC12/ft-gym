import {useEffect,useRef,useState} from 'react'
import {communityRead} from '../lib/community-api.js'
import {prepareNoticeImage} from '../lib/community-image.js'
import {useStore} from '../store/useStore.js'
import {Button} from './ui.jsx'
import {t} from '../lib/i18n.js'

// Fetch through api(), including paired-phone auth. No persistent personal cache.
export function NoticeImage({centerId,notice}){
 const uid=useStore(s=>s.user?.id),key=JSON.stringify([uid,centerId,notice.id,notice.imageKey]),[image,setImage]=useState(null),[error,setError]=useState(false),[retry,setRetry]=useState(0)
 useEffect(()=>{let alive=true;setImage(null);setError(false)
  if(notice.hasImage)communityRead(centerId,'notice-image',{id:notice.id}).then(r=>{if(alive&&useStore.getState().user?.id===uid)setImage({key,value:r.image})}).catch(()=>{if(alive)setError(true)})
  return()=>{alive=false}
 },[uid,centerId,notice.id,notice.imageKey,retry,notice.hasImage])
 return image?.key===key?<img className="community-notice-image" src={image.value} alt={notice.title}/>:error?<div role="status">{t('Could not read that image')} <Button type="button" size="sm" onClick={()=>setRetry(n=>n+1)}>{t('Retry')}</Button></div>:null
}

export function NoticeImageField({centerId,draft,set,disabled,onBusy}){
 const input=useRef(null),life=useRef(0),[busy,setBusy]=useState(false),[error,setError]=useState(null)
 useEffect(()=>()=>{life.current++},[])
 return <div className="centers-field"><span>{t('Photo')}</span>
  {draft.image?<img className="community-notice-image" src={draft.image} alt={t('Photo')}/>:draft.image!==null&&draft.hasImage?<NoticeImage centerId={centerId} notice={draft}/>:null}
  <div className="community-actions"><Button type="button" disabled={disabled||busy} onClick={()=>input.current?.click()}>{t('Choose image')}</Button>{(draft.image||draft.image!==null&&draft.hasImage)&&<Button type="button" disabled={disabled||busy} onClick={()=>{set('image',null);setError(null)}}>{t('Remove image')}</Button>}</div>
  <input ref={input} type="file" accept="image/*" aria-label={t('Choose image')} hidden disabled={disabled||busy} onChange={async e=>{
   const file=e.target.files?.[0];e.target.value='';if(!file)return
   const epoch=++life.current;setBusy(true);onBusy(true);setError(null)
   try{const image=await prepareNoticeImage(file);if(life.current===epoch)set('image',image)}catch(err){if(life.current===epoch)setError(err.code==='photo-too-big'?'That photo is too large to process on this device.':'Could not read that image')}
   finally{if(life.current===epoch){setBusy(false);onBusy(false)}}
  }}/>
  {busy&&<small role="status">{t('Loading…')}</small>}{error&&<small role="alert">{t(error)}</small>}
 </div>
}
