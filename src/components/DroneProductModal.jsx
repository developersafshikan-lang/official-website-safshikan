import React, { useEffect, useRef, useState } from 'react';
import './DroneProductModal.css';

const civilianIds = new Set(['agron-10l','agron-30l','agron-50l','dji-agras-t50','dji-agras-t70p','dji-agras-t100','building-cleaning','fire-extinguisher','heavy-lifting','water-rescue','sentinel-vigilance','grim-reaper','bvlos-network','sovraan-1','sovraan-2','sovraan-3','7inch-digital','7inch-analog','5inch-digital','5inch-analog' ]);
export const hasProductExplorer = product => Boolean(product?.id);
const label = key => key.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[_-]/g,' ');
const tabs = ['Overview','Specifications','Features','Gallery'];
export default function DroneProductModal({ product, onClose, onRequest }) {
  const fullDetails = civilianIds.has(product.id);
  const availableTabs = fullDetails ? tabs : ['Overview','Gallery',];
  const dialog = useRef(null);
  const closeRef = useRef(null);
  const [tab,setTab] = useState('Overview');
  const [zoom,setZoom] = useState(false);
  const [index,setIndex] = useState(0);
  const [failed,setFailed] = useState(false);
  const images = [...new Set([product.image, ...(fullDetails && Array.isArray(product.gallery) ? product.gallery.filter(x=>typeof x==='string') : [])].filter(Boolean))];
  useEffect(()=>{
    const el=dialog.current, previous=document.activeElement, old=document.body.style.overflow;
    el.showModal(); document.body.style.overflow='hidden'; closeRef.current?.focus({preventScroll:true});
    return ()=>{if(el.open)el.close();document.body.style.overflow=old;previous?.focus?.({preventScroll:true});};
  },[]);
  const choose = i => {setIndex(i);setZoom(false);setFailed(false);};
  return <dialog ref={dialog} className="sf-product-explorer" aria-labelledby="sf-explorer-title" onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===dialog.current)onClose();}}>
    <div className="sf-explorer-shell">
      <header className="sf-explorer-header"><span>SAFSHIKAN <i/> PRODUCT EXPLORER</span><button ref={closeRef} type="button" aria-label="Close product details" onClick={onClose}>×</button></header>
      <div className="sf-explorer-content">
        <div className="sf-explorer-grid">
          <div className="sf-explorer-visual">
            <button type="button" className="sf-explorer-image" disabled={!images.length||failed} aria-label={zoom?'Zoom out':'Zoom in'} onClick={()=>setZoom(v=>!v)}>
              {images.length&&!failed?<img src={images[index]} alt={product.name} className={zoom?'is-zoomed':''} onError={()=>setFailed(true)}/>:<span>Product image unavailable</span>}
              {images.length>0&&!failed&&<span className="sf-explorer-zoom">{zoom?'− Zoom out':'+ Zoom in'}</span>}
            </button>
            {images.length>1&&<div className="sf-explorer-thumbs">{images.map((src,i)=><button type="button" key={src} aria-label={'View image '+(i+1)} aria-pressed={index===i} onClick={()=>choose(i)}><img src={src} alt="" loading="lazy"/></button>)}</div>}
          </div>
          <div className="sf-explorer-summary"><p className="sf-explorer-kicker">{fullDetails ? product.category : 'Product imagery'}</p><h2 id="sf-explorer-title">{product.name}</h2><p className="sf-explorer-tagline">{fullDetails ? product.tagline : 'Image preview'}</p>
            {fullDetails && <><div className="sf-explorer-highlights">{(product.cardHighlights?.length?product.cardHighlights:Object.entries(product.specs||{}).map(([key,value])=>({label:label(key),value}))).slice(0,4).map((item,i)=><div key={i}><small>{item.label}</small><strong>{item.value}</strong></div>)}</div>
            <button type="button" className="sf-explorer-primary" onClick={()=>onRequest(product)}>Request information &amp; quotation <span aria-hidden="true">↗</span></button></>}
          </div>
        </div>
        <nav className="sf-explorer-tabs" aria-label="Product information">{availableTabs.map(t=><button key={t} type="button" aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</nav>
        <section className="sf-explorer-detail" aria-label={tab}>
          {tab==='Overview'&&<><h3>Platform overview</h3><p>{fullDetails ? product.description : 'View the product photograph and available gallery images.'}</p></>}
          {fullDetails&&tab==='Specifications'&&<><h3>{product.sector==='Industry Application'?'Configuration & equipment options':'Technical specifications'}</h3><dl>{Object.entries(product.specs||{}).map(([key,value])=><div key={key}><dt>{label(key)}</dt><dd>{value}</dd></div>)}</dl>{product.sector==='Industry Application'&&<p>Custom-built platform: listed equipment describes configurable design options, not a certified standard model. Final specifications, availability and operational limits require project assessment and validation.</p>}{product.officialSpecsUrl&&<a href={product.officialSpecsUrl} target="_blank" rel="noopener noreferrer">Official manufacturer specifications ↗</a>}</>}
          {fullDetails&&tab==='Features'&&<><h3>Equipment & key features</h3><ul>{(product.features||[]).map((f,i)=><li key={i}>{f}</li>)}</ul></>}
          {tab==='Gallery'&&<><h3>Product gallery</h3>{images.length?<div className="sf-explorer-gallery">{images.map((src,i)=><button type="button" key={src} onClick={()=>{choose(i);setTab('Overview');dialog.current.querySelector('.sf-explorer-content').scrollTop=0;}}><img src={src} alt={product.name+' — image '+(i+1)} loading="lazy"/></button>)}</div>:<p>No images available.</p>}{images.length===1&&<p>Additional viewing angles have not yet been supplied.</p>}</>}
        </section>
      </div>
      <footer className="sf-explorer-footer"><span>SAFSHIKAN / PLATFORM INFORMATION</span><button type="button" onClick={onClose}>Close explorer ×</button></footer>
    </div>
  </dialog>;
}
