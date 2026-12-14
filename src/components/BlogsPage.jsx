import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Search } from 'lucide-react';
import Navbar from './Navbar';
import './BlogsPage.css';

// Phase 1: a public read-only contract for the future CMS. Never include secrets here.
const api = import.meta.env.VITE_BLOG_API_URL || '/api/blogs';
const preview = import.meta.env.DEV && new URLSearchParams(window.location.search).get('preview') === '1';
const samples = [
  { slug: 'precision-agriculture', title: 'A new perspective on precision agriculture', category: 'Agriculture', excerpt: 'How aerial data and modern workflows can support better-informed decisions in the field.', content: [{type:'paragraph', text:'Aerial imagery can help agricultural teams observe crop conditions and plan field visits. Responsible deployment starts with clear objectives, appropriate permissions and an understanding of local conditions.'}], featured: true, date: '2026-12-01', readMinutes: 3 },
  { slug: 'industrial-inspection', title: 'Aerial inspection and the connected worksite', category: 'Industry', excerpt: 'Exploring the role of aerial imagery in infrastructure assessment and maintenance.', content: [{type:'paragraph', text:'Aerial inspection can complement existing maintenance workflows by providing imagery for qualified specialists to review. Every inspection should be planned around safety, access and applicable regulations.'}], date: '2026-12-01', readMinutes: 2 },
  { slug: 'responsible-innovation', title: 'Engineering with safety at the centre', category: 'Innovation', excerpt: 'Why testing, documentation and responsible design matter in aerospace development.', content: [{type:'paragraph', text:'Responsible engineering requires documented requirements, careful validation and a commitment to continuous improvement.'}], date: '2026-12-01', readMinutes: 2 }
];
const staticPosts = [
  {
    slug: 'sentinel-vigilance-pro-crowd-inspection-monitoring-surveillance',
    title: 'Sentinel Vigilance Pro: Law Enforcement, Crowd Inspection, and Thermal Surveillance Drone',
    category: 'Crowd Monitoring & Public Safety',
    excerpt: 'Purpose-built crowd inspection surveillance drone combining a 48MP/4K zoom optical feed, 640x480 thermal crowd density analysis, public announcement speaker, 1,200m laser rangefinder, 60-min endurance, and 4G/LTE geo-tagged telemetry.',
    cover: '/assets/blogs/usecases/sentinel-vigilance-pro-crowd-control-infographic.jpg',
    coverAlt: 'Sentinel Vigilance Pro — SENTINEL CONTROL Crowd Monitoring System',
    containCover: true,
    featured: true,
    status: 'published',
    date: '2026-12-07',
    readMinutes: 10,
    href: '/blogs/sentinel-vigilance-pro-crowd-inspection-monitoring-surveillance'
  }
];
const dateLabel = value => { const d = new Date(value); return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric', timeZone:'UTC' }); };
const blogUrl = post => (typeof post === 'string' ? '/blogs/' + encodeURIComponent(post) + (preview ? '?preview=1' : '') : post.href || ('/blogs/' + encodeURIComponent(post.slug) + (preview ? '?preview=1' : '')));
const listUrl = '/blogs' + (preview ? '?preview=1' : '');
function safeUrl(value) { try { const u = new URL(value, window.location.origin); return ['https:', 'http:'].includes(u.protocol) ? u.href : undefined; } catch { return undefined; } }
function Cover({ post }) { const url = post.cover ? safeUrl(post.cover) : null; return <div className={`sb-cover${post.containCover ? ' sb-cover--contain' : ''}`}>{url ? <img src={url} alt={post.coverAlt || ''} loading="lazy" /> : <div className="sb-abstract" aria-hidden="true"><span/><span/><span/><span/></div>}<div className="sb-cover-label">{post.category || 'Insights'}</div></div>; }
function Meta({ post }) { return <div className="sb-meta">{dateLabel(post.date)}{post.readMinutes > 0 && <><span aria-hidden="true">·</span>{post.readMinutes} min read</>}</div>; }
function Block({ block }) {
  if (block.type === 'heading') return <h2>{block.text}</h2>;
  if (block.type === 'image' && block.src && safeUrl(block.src)) return <figure><img src={safeUrl(block.src)} alt={block.alt || ''} loading="lazy"/>{block.caption && <figcaption>{block.caption}</figcaption>}</figure>;
  if (block.type === 'quote') return <blockquote>{block.text}</blockquote>;
  if (block.type === 'list' && Array.isArray(block.items)) return <ul>{block.items.map((item,i)=><li key={i}>{item}</li>)}</ul>;
  return <p>{block.text}</p>;
}
export default function BlogsPage() {
  const [posts,setPosts] = useState(preview ? samples : staticPosts);
  const [loading,setLoading] = useState(Boolean(api && !preview));
  const [error,setError] = useState(false);
  const [query,setQuery] = useState('');
  const [category,setCategory] = useState('All');
  const slug = (()=>{try{return decodeURIComponent(window.location.pathname.split('/').filter(Boolean)[1] || '');}catch{return 'invalid';}})();
  const post = posts.find(item=>item.slug===slug);
  useEffect(()=>{
    if (!api || preview) return;
    const controller = new AbortController();
    fetch(api, {signal:controller.signal, headers:{Accept:'application/json'}}).then(r=>{if(!r.ok) throw new Error('Request failed'); return r.json();}).then(data=>{
      if(!Array.isArray(data)) throw new Error('Invalid response');
      const live = data.filter(p=>p && typeof p.slug==='string' && typeof p.title==='string' && p.status==='published');
      const seen = new Set(live.map(p=>p.slug));
      const merged = [...live, ...staticPosts.filter(p=>!seen.has(p.slug))].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
      setPosts(merged);
    }).catch(e=>{if(e.name!=='AbortError' && !staticPosts.length) setError(true);}).finally(()=>{if(!controller.signal.aborted) setLoading(false);});
    return ()=>controller.abort();
  },[]);
  useEffect(()=>{document.title=post ? `${post.title} | SAFSHIKAN` : 'Blogs | SAFSHIKAN';},[post]);
  const categories=useMemo(()=>['All',...new Set(posts.map(p=>p.category).filter(Boolean))],[posts]);
  const filtered=posts.filter(p=>(category==='All'||p.category===category)&&`${p.title} ${p.excerpt||''} ${p.category||''}`.toLowerCase().includes(query.trim().toLowerCase()));
  const featured=!query.trim()&&category==='All' ? filtered.find(p=>p.featured) : null;
  const remaining=featured ? filtered.filter(p=>p.slug!==featured.slug) : filtered;
  return <div className="safshikan-site sb-site"><Navbar/><main id="blog-content" className="sb-main">
    {preview && <div className="sb-preview">LOCAL DESIGN PREVIEW · Sample content, not published</div>}
    {slug ? <article className="home-container sb-article">
      <a className="sb-back" href={listUrl}><ArrowLeft size={16}/> All blogs</a>
      {loading ? <p role="status">Loading article…</p> : error ? <p role="alert">Articles are temporarily unavailable. Please try again later.</p> : !post ? <div className="sb-empty"><BookOpen size={32}/><h1>Article not found</h1><p>This article may have been moved or is not published.</p><a href={listUrl}>Return to blogs <ArrowRight size={16}/></a></div> : <><p className="sb-kicker">{post.category || 'Insights'}</p><h1>{post.title}</h1><p className="sb-intro">{post.excerpt}</p><Meta post={post}/><Cover post={post}/><div className="sb-prose">{Array.isArray(post.content) && post.content.map((block,i)=><Block key={i} block={block}/>)}</div></>}
    </article> : <><div className="sb-hero"><div className="home-container sb-hero-inner"><p className="sb-kicker"><span/> SAFSHIKAN / JOURNAL</p><h1>Ideas that move<br/> <em>technology forward.</em></h1><p className="sb-intro">Explore perspectives, engineering insights and the evolving world of aerospace technology.</p><div className="sb-hero-foot"><span>INSIGHTS &amp; STORIES</span><span>BUILT FOR WHAT’S NEXT.</span></div></div></div>
    <div className="home-container sb-library"><div className="sb-controls"><div className="sb-categories" aria-label="Filter articles">{categories.map(c=><button key={c} type="button" aria-pressed={category===c} onClick={()=>setCategory(c)}>{c}</button>)}</div><label className="sb-search"><Search size={17}/><input aria-label="Search blogs" placeholder="Search articles" value={query} onChange={e=>setQuery(e.target.value)}/></label></div>
    {loading ? <p className="sb-status" role="status">Loading articles…</p> : error ? <p className="sb-status" role="alert">Articles are temporarily unavailable. Please try again later.</p> : <>{featured && <a className="sb-featured" href={blogUrl(featured)}><Cover post={featured}/><div className="sb-feature-copy"><p className="sb-kicker">Featured insight</p><h2>{featured.title}</h2><p>{featured.excerpt}</p><Meta post={featured}/><span className="sb-read">Read article <ArrowUpRight size={18}/></span></div></a>}
    <div className="sb-section-title"><h2>{query.trim()||category!=='All'?'Search results':'Latest articles'}</h2><span>{remaining.length} {remaining.length===1?'article':'articles'}</span></div>
    {remaining.length ? <div className="sb-grid">{remaining.map(p=><a key={p.slug} className="sb-card" href={blogUrl(p)}><Cover post={p}/><div className="sb-card-copy"><Meta post={p}/><h3>{p.title}</h3><p>{p.excerpt}</p><span className="sb-read">Read article <ArrowRight size={16}/></span></div></a>)}</div> : !featured && <div className="sb-empty"><BookOpen size={32}/><h3>{posts.length?'No matching articles':'Our journal is coming soon.'}</h3><p>{posts.length?'Try another search or category.':'New insights and stories will appear here when published.'}</p>{posts.length>0&&<button onClick={()=>{setQuery('');setCategory('All');}}>Clear filters</button>}</div>}</>}
    </div></>}
  </main><footer className="sb-footer"><div className="home-container"><a href="/#home">SAFSHIKAN</a><span>Built for what’s next.</span><a href="/#contact">Get in touch <ArrowUpRight size={14}/></a></div></footer></div>;
}
