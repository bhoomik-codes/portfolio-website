'use client';
import {useRef} from 'react';
type Media = {src:string;caption:string};
export default function ProjectMedia({name,images,video,videoCaption}:{name:string;images:Media[];video?:string;videoCaption?:string}){
 const dialog=useRef<HTMLDialogElement>(null);
 const opener=useRef<HTMLButtonElement>(null);
 return <div className="ex-media">
  <button ref={opener} className="ex-media-open" onClick={()=>dialog.current?.showModal()} aria-label={'Inspect '+name+' screenshots'}>
   <img src={images[0].src} alt={images[0].caption} loading="lazy" decoding="async"/>
   <span className="ex-inspect">View {images.length>1?'gallery':'capture'} <svg className="ex-arrow" aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12 12 4M5 4h7v7"/></svg></span>
  </button>
  <div className="ex-caption"><span>{images[0].caption}</span>{video&&<span className="ex-has-video">▶ Demo clip</span>}</div>
  <dialog ref={dialog} className="ex-dialog" onClose={()=>{dialog.current?.querySelectorAll('video').forEach(v=>v.pause());opener.current?.focus()}} onClick={e=>{if(e.target===dialog.current)dialog.current?.close()}}>
   <div className="ex-dialog-content"><div className="ex-dialog-top"><h2>{name} / Media</h2><button onClick={()=>dialog.current?.close()} aria-label="Close gallery">✕</button></div>
    {video&&<figure><video controls playsInline preload="metadata" poster={images[0].src}><source src={video} type="video/mp4"/></video><figcaption>{videoCaption??'Recorded interaction in the running project.'}</figcaption></figure>}
    {images.map((m,i)=><figure key={m.src}><img src={m.src} alt={m.caption} loading="lazy"/><figcaption>{String(i+1).padStart(2,'0')} / {m.caption}</figcaption></figure>)}
   </div>
  </dialog>
 </div>
}
