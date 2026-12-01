import crypto from 'node:crypto';
import fs from 'node:fs';
import express from 'express';
const repo='developersafshikan-lang/safshikan-blog-content';
const indexPath='cms/posts.json';
const mediaName=/^[a-f0-9]{32}\.(webp|png|jpg)$/;
const slugPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const fail=(status,message)=>Object.assign(new Error(message),{status});
const str=(x,n)=>typeof x==='string'?x.trim().slice(0,n):'';
const imagePath=x=>typeof x==='string'&&x.startsWith('/api/blog-media/')&&mediaName.test(x.slice(16))?x:'';
const cleanPost=p=>{
  const slug=str(p.slug,100),title=str(p.title,200);
  if(!slugPattern.test(slug)||!title)throw fail(400,'A valid title and URL slug are required.');
  if(!['draft','published'].includes(p.status))throw fail(400,'Invalid status.');
  const content=(Array.isArray(p.content)?p.content:[]).slice(0,150).map(b=>{
    if(!b||typeof b!=='object')throw fail(400,'Invalid block.');
    if(b.type==='image'){const src=imagePath(b.src);if(!src)throw fail(400,'Invalid image. Upload an image first.');return {type:'image',src,alt:str(b.alt,300),caption:str(b.caption,500)}}
    if(b.type==='list')return {type:'list',items:(Array.isArray(b.items)?b.items:[]).slice(0,80).map(x=>str(x,1500)).filter(Boolean)};
    if(!['paragraph','heading','quote'].includes(b.type))throw fail(400,'Invalid block type.');
    return {type:b.type,text:str(b.text,12000)};
  });
  const words=content.map(b=>b.text||b.items?.join(' ')||'').join(' ').trim().split(/\s+/).length;
  return {slug,title,category:str(p.category,80)||'Insights',excerpt:str(p.excerpt,600),cover:imagePath(p.cover),coverAlt:str(p.coverAlt,300),featured:p.featured===true,status:p.status,date:new Date().toISOString(),readMinutes:Math.max(1,Math.ceil(words/220)),seoTitle:str(p.seoTitle,100),seoDescription:str(p.seoDescription,300),content};
};
export function mountBlogCMS(app){
  const token=process.env.BLOG_GITHUB_TOKEN||'';
  const key=process.env.BLOG_ACCESS_KEY||'';
  const route=process.env.BLOG_ADMIN_PATH||'';
  const enabled=token.length>10&&key.length>=32&&/^\/[a-zA-Z0-9_-]{12,80}$/.test(route)&&!['/api','/blogs'].includes(route);
  const secret=crypto.createHash('sha256').update(key+'\0safshikan-cms-session-v1').digest();
  const wrap=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(e=>{if(res.headersSent)return next(e);res.status(e.status||502).json({error:e.status?e.message:'Content service unavailable. Check configuration and GitHub access.'})});
  async function gh(path,opts={}){if(!token)throw fail(503,'Blog storage is not configured.');const r=await fetch('https://api.github.com/repos/'+repo+path,{...opts,headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'SAFSHIKAN-CMS',...(opts.body?{'Content-Type':'application/json'}:{}),...opts.headers},signal:AbortSignal.timeout(20000)});return r;}
  async function checked(r){if(!r.ok)throw fail(r.status===409||r.status===422?409:502,'GitHub operation failed ('+r.status+'). Check token permissions or reload and retry.');return r.json();}
  const contentUrl=p=>'/contents/'+p.split('/').map(encodeURIComponent).join('/');
  let cache=null,until=0;
  async function load(fresh=false){if(!fresh&&cache&&Date.now()<until)return cache;const r=await gh(contentUrl(indexPath)+'?ref=main');let data;if(r.status===404){await checked(await gh(''));data={posts:[],sha:null}}else{const f=await checked(r);const parsed=JSON.parse(Buffer.from(f.content,'base64').toString('utf8'));if(!Array.isArray(parsed))throw fail(502,'Invalid content index.');data={posts:parsed,sha:f.sha}}cache=data;until=Date.now()+30000;return data;}
  async function save(posts,sha){const bytes=Buffer.from(JSON.stringify(posts,null,2));if(bytes.length>750000)throw fail(413,'Content index limit reached. Contact the developer before adding more articles.');await checked(await gh(contentUrl(indexPath),{method:'PUT',body:JSON.stringify({message:'CMS: update articles',content:bytes.toString('base64'),branch:'main',...(sha?{sha}:{})})}));cache=null;}
  const published=posts=>posts.filter(p=>p.status==='published');
  const refs=posts=>new Set(posts.flatMap(p=>[p.cover,...(p.content||[]).filter(b=>b.type==='image').map(b=>b.src)]).filter(Boolean));
  const auth=(req,res,next)=>{if(!enabled)return res.status(503).json({error:'CMS not configured.'});const m=(req.headers.cookie||'').match(/(?:^|;\s*)sf_cms=([0-9]+\.[a-f0-9]{64})(?:;|$)/);if(!m)return res.status(401).json({error:'Open your private access bookmark.'});const [exp,sig]=m[1].split('.');const expected=crypto.createHmac('sha256',secret).update(exp).digest('hex');if(Number(exp)<Date.now()||!crypto.timingSafeEqual(Buffer.from(sig),Buffer.from(expected)))return res.status(401).json({error:'Access expired. Reopen your bookmark.'});next();};
  const api=express.Router();api.use((req,res,next)=>{res.set({'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer'});if(!['GET','HEAD'].includes(req.method)&&req.get('X-CMS-Request')!=='1')return res.status(403).json({error:'Invalid request.'});next()});api.use(express.json({limit:'2mb'}));
  let failures=0,windowEnd=0;
  api.post('/access',wrap(async(req,res)=>{if(!enabled)throw fail(503,'CMS not configured.');if(Date.now()>windowEnd){failures=0;windowEnd=Date.now()+60000}if(failures>=20)throw fail(429,'Too many attempts. Try again shortly.');const candidate=crypto.createHash('sha256').update(String(req.body?.key||'')).digest();const expected=crypto.createHash('sha256').update(key).digest();if(!crypto.timingSafeEqual(candidate,expected)){failures++;throw fail(401,'Invalid private access key.');}const exp=String(Date.now()+7*86400000);const sig=crypto.createHmac('sha256',secret).update(exp).digest('hex');const secure=process.env.NODE_ENV==='production'||req.secure||req.get('x-forwarded-proto')==='https';res.cookie('sf_cms',exp+'.'+sig,{httpOnly:true,secure,sameSite:'strict',path:'/api/cms',maxAge:7*86400000});res.json({ok:true});}));
  api.use(auth);
  api.post('/logout',(req,res)=>{res.clearCookie('sf_cms',{path:'/api/cms',httpOnly:true,sameSite:'strict'});res.json({ok:true})});
  api.get('/posts',wrap(async(req,res)=>res.json((await load(true)).posts)));
  api.put('/posts/:slug',wrap(async(req,res)=>{const p=cleanPost(req.body);if(p.slug!==req.params.slug)throw fail(400,'Slug mismatch.');const {posts,sha}=await load(true);const old=posts.find(x=>x.slug===p.slug);if(old&&req.body.version!==old.version)throw fail(409,'Article changed or slug already exists. Reload before saving.');if(!old&&req.body.version)throw fail(409,'Article no longer exists.');if(old&&old.status==='published'&&p.status==='published')p.date=old.date;p.version=crypto.randomUUID();await save([...posts.filter(x=>x.slug!==p.slug),p],sha);res.json(p)}));
  api.delete('/posts/:slug',wrap(async(req,res)=>{const {posts,sha}=await load(true);const old=posts.find(x=>x.slug===req.params.slug);if(!old)throw fail(404,'Article not found.');if(req.body.version!==old.version)throw fail(409,'Article changed. Reload before deleting.');await save(posts.filter(x=>x.slug!==req.params.slug),sha);res.json({ok:true})}));
  api.post('/media',wrap(async(req,res)=>{const {data,mime}=req.body||{};if(typeof data!=='string'||data.length>1100000)throw fail(413,'Image must be under 750 KB.');const b=Buffer.from(data,'base64');let ext;if(b.length<=750000&&mime==='image/png'&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))ext='png';else if(b.length<=750000&&mime==='image/jpeg'&&b[0]===255&&b[1]===216&&b[2]===255)ext='jpg';else if(b.length<=750000&&mime==='image/webp'&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP')ext='webp';else throw fail(400,'Use a valid PNG, JPEG or WebP below 750 KB.');const name=crypto.randomBytes(16).toString('hex')+'.'+ext;await checked(await gh(contentUrl('cms/media/'+name),{method:'PUT',body:JSON.stringify({message:'CMS: upload image',branch:'main',content:b.toString('base64')})}));res.json({src:'/api/blog-media/'+name})}));
  api.get('/media',wrap(async(req,res)=>{const r=await gh(contentUrl('cms/media')+'?ref=main');if(r.status===404)return res.json([]);const items=await checked(r);res.json(items.filter(x=>mediaName.test(x.name)).map(x=>'/api/blog-media/'+x.name))}));
  async function sendMedia(req,res){const name=req.params.name;if(!mediaName.test(name))throw fail(404,'Image not found.');const r=await gh(contentUrl('cms/media/'+name)+'?ref=main');if(r.status===404)throw fail(404,'Image not found.');const f=await checked(r);const b=Buffer.from(f.content,'base64');res.set({'Content-Type':name.endsWith('.jpg')?'image/jpeg':name.endsWith('.png')?'image/png':'image/webp','X-Content-Type-Options':'nosniff'}).send(b)}
  api.get('/media/:name',wrap(sendMedia));app.use('/api/cms',api);
  app.get('/api/blogs',wrap(async(req,res)=>{res.set('Cache-Control','no-store');if(!token)return res.json([]);const {posts}=await load();res.json(published(posts).map(({version,...p})=>p))}));
  app.get('/api/blog-media/:name',wrap(async(req,res)=>{const {posts}=await load();if(!refs(published(posts)).has('/api/blog-media/'+req.params.name))throw fail(404,'Image not found.');res.set('Cache-Control','public, max-age=60');await sendMedia(req,res)}));
  if(enabled)app.get(route,(req,res)=>{res.set({'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' blob: data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"});res.type('html').send(fs.readFileSync(new URL('./blog-cms-studio.html',import.meta.url),'utf8'))});
  app.use('/api',(req,res)=>res.status(404).json({error:'Not found'}));
}
