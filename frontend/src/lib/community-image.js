import {sniffKind,imageDims} from './media-sniff.js'

export const MAX_NOTICE_IMAGE_BYTES=384*1024
export async function prepareNoticeImage(file){
 const {decodeImage,MediaError}=await import('./media-ingest.js')
 if(!file||file.size>25*1024*1024)throw new MediaError('photo-too-big')
 const bytes=new Uint8Array(await file.arrayBuffer()),kind=sniffKind(bytes)
 if(!kind||!['image','gif'].includes(kind.kind))throw new MediaError('unreadable')
 const dims=imageDims(bytes)
 if(dims&&dims.width*dims.height>40e6)throw new MediaError('photo-too-big')
 const pic=await decodeImage(file,kind.mime),canvas=document.createElement('canvas')
 try{
  if(!pic.width||!pic.height||pic.width*pic.height>40e6)throw new MediaError('photo-too-big')
  for(const [edge,quality] of [[1600,.85],[1280,.75],[960,.65],[720,.6]]){
   const scale=Math.min(1,edge/Math.max(pic.width,pic.height))
   canvas.width=Math.max(1,Math.round(pic.width*scale));canvas.height=Math.max(1,Math.round(pic.height*scale))
   const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(pic.source,0,0,canvas.width,canvas.height)
   const data=canvas.toDataURL('image/jpeg',quality)
   if(data.startsWith('data:image/jpeg;base64,')&&data.length<=524288&&(data.length-23)*3/4<=MAX_NOTICE_IMAGE_BYTES)return data
  }
  throw new MediaError('photo-too-big')
 }finally{pic.close();canvas.width=0;canvas.height=0}
}
