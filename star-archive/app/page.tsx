'use client';

import { useEffect, useMemo, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Search, UploadCloud, Image as ImageIcon, Video, Radio, Gamepad2, Heart, LogIn, LogOut, X, FileVideo, Sparkles, Menu } from 'lucide-react';

type Category = { id: string; title: string; subtitle: string; icon: any; accept: string; kind: string };
type Asset = { id: string; title: string; category: string; description?: string; file_path?: string; file_url?: string; created_at?: string; uploader?: string; file_name?: string; mime_type?: string; size_bytes?: number };

const categories: Category[] = [
  { id:'vertical', title:'竖屏素材', subtitle:'竖屏视频 · 手机直拍', icon:Video, accept:'video/*,image/*', kind:'视频 / 图片' },
  { id:'horizontal', title:'横屏素材', subtitle:'横屏视频 · 比赛及活动', icon:FileVideo, accept:'video/*,image/*', kind:'视频 / 图片' },
  { id:'gameplay', title:'个人游戏录屏', subtitle:'青稚游戏过程 · 操作集锦', icon:Gamepad2, accept:'video/*', kind:'视频' },
  { id:'livephoto', title:'Live 图素材', subtitle:'动态照片 · Live Photo 原文件', icon:Sparkles, accept:'.jpg,.jpeg,.heic,.heif,.mov,.mp4,.zip', kind:'图片 / 视频 / 配对文件' },
  { id:'photos', title:'静止图片素材', subtitle:'高清照片 · 比赛图 · 活动图', icon:ImageIcon, accept:'image/*', kind:'图片' },
  { id:'livestream', title:'明星直播素材', subtitle:'直播回放 · 直播录屏 · 截图', icon:Radio, accept:'video/*,image/*', kind:'视频 / 图片' },
];

const demo: Asset[] = [
  {id:'demo-1',title:'素材展示位 · 横屏比赛片段',category:'horizontal',description:'这里会展示已获授权并由社区成员上传的素材。',uploader:'STAR ARCHIVE'},
  {id:'demo-2',title:'素材展示位 · 游戏录屏',category:'gameplay',description:'个人游戏录屏分类示例。',uploader:'STAR ARCHIVE'},
  {id:'demo-3',title:'素材展示位 · 静止图片',category:'photos',description:'高清图片分类示例。',uploader:'STAR ARCHIVE'},
];

function formatSize(bytes?: number) { if (!bytes) return ''; const mb=bytes/1024/1024; return mb>=1024 ? `${(mb/1024).toFixed(2)} GB` : `${mb.toFixed(1)} MB`; }

export default function Home() {
  const [active, setActive] = useState('all');
  const [assets, setAssets] = useState<Asset[]>(demo);
  const [query, setQuery] = useState('');
  const [user, setUser] = useState<any>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState<'login'|'signup'>('signup');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File|null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState('vertical');
  const [uploadDescription, setUploadDescription] = useState('');
  const [acceptedRights, setAcceptedRights] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getUser().then(({data}) => setUser(data.user));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    supabase.from('assets').select('*').eq('status','approved').order('created_at',{ascending:false}).limit(60).then(({data,error}) => {
      if (!error && data) setAssets(data as Asset[]);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const visible = useMemo(() => assets.filter(a => (active==='all' || a.category===active) && `${a.title} ${a.description||''}`.toLowerCase().includes(query.toLowerCase())), [assets,active,query]);
  const activeCategory = categories.find(c=>c.id===active);

  async function authenticate() {
    if (!supabase) { setNotice('请先配置 Supabase，完成网站账号系统连接。'); return; }
    setLoading(true); setNotice('');
    const result = authMode==='signup' ? await supabase.auth.signUp({email,password}) : await supabase.auth.signInWithPassword({email,password});
    setLoading(false);
    if (result.error) setNotice(result.error.message);
    else { setNotice(authMode==='signup' ? '注册请求已提交。如启用了邮箱验证，请检查邮箱。' : '登录成功。'); setAuthOpen(false); }
  }

  async function logout() { if (supabase) await supabase.auth.signOut(); setUser(null); }

  async function uploadAsset() {
    if (!supabase || !user) { setNotice('请先登录后再上传。'); return; }
    if (!selectedFile || !uploadTitle.trim() || !acceptedRights) { setNotice('请填写标题、选择文件，并确认拥有上传及分享授权。'); return; }
    if (selectedFile.size > 250*1024*1024) { setNotice('单个文件暂时不能超过 250 MB。'); return; }
    setLoading(true); setNotice('');
    const safeName = selectedFile.name.replace(/[^\w.\-\u4e00-\u9fa5]/g,'_');
    const path = `${user.id}/${Date.now()}-${safeName}`;
    const {error: storageError} = await supabase.storage.from('fan-assets').upload(path,selectedFile,{upsert:false,contentType:selectedFile.type || 'application/octet-stream'});
    if (storageError) { setLoading(false); setNotice(storageError.message); return; }
    const {error: dbError} = await supabase.from('assets').insert({title:uploadTitle.trim(),category:uploadCategory,description:uploadDescription,file_path:path,file_name:selectedFile.name,mime_type:selectedFile.type,size_bytes:selectedFile.size,uploader_id:user.id,status:'pending'});
    setLoading(false);
    if (dbError) { setNotice(`文件已上传，但素材记录保存失败：${dbError.message}`); return; }
    setUploadOpen(false); setSelectedFile(null); setUploadTitle(''); setUploadDescription(''); setAcceptedRights(false);
    setNotice('上传成功！素材进入待审核状态，审核通过后会公开展示。');
  }

  async function downloadAsset(asset: Asset) {
    if (!user) { setNotice('注册并登录后即可下载素材。'); setAuthOpen(true); return; }
    if (!supabase || !asset.file_path) { setNotice('这是页面示例卡片，尚无可下载文件。'); return; }
    const {data,error} = await supabase.storage.from('fan-assets').createSignedUrl(asset.file_path,60);
    if (error || !data?.signedUrl) { setNotice('暂时无法生成下载链接，请稍后再试。'); return; }
    window.open(data.signedUrl,'_blank','noopener,noreferrer');
  }

  return <main>
    <header className="topbar"><a className="brand" href="#top"><span className="brand-mark">✦</span><span>STAR <b>ARCHIVE</b><small>QINGZHI FAN MEDIA LIBRARY</small></span></a><nav><a href="#categories">素材分类</a><a href="#library">素材库</a><a href="#about">关于本站</a></nav><div className="top-actions">{user ? <><span className="user-label">{user.email}</span><button className="ghost-btn" onClick={logout}><LogOut size={15}/>退出</button></> : <button className="login-btn" onClick={()=>setAuthOpen(true)}><LogIn size={16}/>登录 / 注册</button>}<button className="upload-btn" onClick={()=>user?setUploadOpen(true):setAuthOpen(true)}><UploadCloud size={16}/>上传素材</button></div><button className="mobile-menu" onClick={()=>document.body.classList.toggle('show-nav')}><Menu/></button></header>
    <section className="hero" id="top"><div className="hero-glow"/><div className="hero-content"><div className="eyebrow"><span/> FAN-MADE MEDIA ARCHIVE <span className="line"/></div><h1>留住每一帧<br/><em>关于青稚的热爱。</em></h1><p>青稚 · 张庆波<br/>一个由粉丝共同整理、分享与珍藏的公共素材档案馆。</p><div className="hero-buttons"><a href="#categories" className="primary-link">探索六大板块 <span>↗</span></a><button className="text-link" onClick={()=>user?setUploadOpen(true):setAuthOpen(true)}>分享你的素材 <span>＋</span></button></div><div className="hero-note">UNOFFICIAL FAN PROJECT <span>·</span> NOT AFFILIATED WITH THE PLAYER OR ANY TEAM</div></div><div className="hero-orbit"><div className="orbit-ring ring-one"/><div className="orbit-ring ring-two"/><div className="orbit-core"><span>QZ</span><small>ARCHIVE<br/>EST. 2026</small></div><div className="orbit-label label-a">MOMENTS</div><div className="orbit-label label-b">MEMORIES</div><div className="orbit-label label-c">FOREVER</div></div><div className="hero-index">01 / 06 <span>THE ARCHIVE BEGINS</span></div></section>
    <section className="intro-strip"><div><span className="strip-number">01</span><p>COLLECT</p><small>收集每一个值得珍藏的瞬间</small></div><div><span className="strip-number">02</span><p>ORGANIZE</p><small>让素材有序归档、轻松查找</small></div><div><span className="strip-number">03</span><p>SHARE</p><small>让热爱在粉丝之间自由流动</small></div></section>
    <section className="section categories-section" id="categories"><div className="section-heading"><div><div className="eyebrow dark">EXPLORE THE ARCHIVE</div><h2>六大素材板块<span> / CATEGORIES</span></h2></div><p>从游戏录屏到每一张珍藏照片，<br/>把关于青稚的瞬间，放进同一个档案馆。</p></div><div className="category-grid">{categories.map((cat,i)=>{const Icon=cat.icon;return <button key={cat.id} className={`category-card ${active===cat.id?'selected':''}`} onClick={()=>{setActive(cat.id);document.getElementById('library')?.scrollIntoView({behavior:'smooth'});}}><div className="category-top"><span>0{i+1}</span><Icon size={21}/></div><div><h3>{cat.title}</h3><p>{cat.subtitle}</p></div><div className="category-bottom"><span>{cat.kind}</span><span className="arrow">↗</span></div></button>})}</div></section>
    <section className="library-section" id="library"><div className="section library-inner"><div className="section-heading library-heading"><div><div className="eyebrow">THE COLLECTION</div><h2>素材档案<span> / LIBRARY</span></h2></div><div className="search-box"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="搜索素材名称、关键词..."/></div></div><div className="filter-row"><button className={active==='all'?'active':''} onClick={()=>setActive('all')}>全部素材</button>{categories.map(c=><button key={c.id} className={active===c.id?'active':''} onClick={()=>setActive(c.id)}>{c.title}</button>)}<span className="result-count">{visible.length} ITEMS</span></div><div className="asset-grid">{visible.length ? visible.map(asset=><article className="asset-card" key={asset.id}><div className="asset-preview">{asset.file_path && asset.mime_type?.startsWith('image/') ? <AssetImage asset={asset}/> : <div className="preview-placeholder"><span className="preview-icon">{categories.find(c=>c.id===asset.category)?.id==='gameplay'?'🎮':'✦'}</span><span>{categories.find(c=>c.id===asset.category)?.title || '素材档案'}</span></div>}<span className="asset-type">{categories.find(c=>c.id===asset.category)?.title||'素材'}</span></div><div className="asset-info"><h3>{asset.title}</h3><p>{asset.description||'青稚相关粉丝共享素材'}</p><div className="asset-meta"><span>{asset.uploader||'社区成员'}</span><span>{formatSize(asset.size_bytes)||'FAN ARCHIVE'}</span></div><button className="download-btn" onClick={()=>downloadAsset(asset)}>查看 / 下载 <span>↗</span></button></div></article>) : <div className="empty-state"><Sparkles size={25}/><h3>这里暂时还没有素材</h3><p>{activeCategory?`成为第一个分享「${activeCategory.title}」的人吧。`:'试试其他关键词，或成为第一个上传素材的人。'}</p><button className="upload-btn" onClick={()=>user?setUploadOpen(true):setAuthOpen(true)}>上传第一份素材</button></div>}</div></div></section>
    <section className="upload-banner"><div><div className="eyebrow">YOUR MOMENT MATTERS</div><h2>每一份分享，<br/><em>都让档案更加完整。</em></h2><p>如果你也保存着青稚的珍贵瞬间，欢迎加入这个共享档案馆。</p></div><button onClick={()=>user?setUploadOpen(true):setAuthOpen(true)}>贡献一份素材 <span>↗</span></button></section>
    <section className="about-section section" id="about"><div className="about-title"><div className="eyebrow dark">ABOUT THIS PROJECT</div><h2>因热爱而收集，<br/>因分享而完整。</h2></div><div className="about-copy"><p>STAR ARCHIVE 是一个由粉丝自发建立的非官方素材整理项目，专注于青稚（张庆波）相关的公开视频、游戏录屏、Live Photo 与图片资料。</p><p>本站不代表选手本人、所属俱乐部或赛事组织方。请仅上传你拥有版权或已取得明确分享授权的内容；未经授权的赛事转播、直播内容及他人摄影作品请勿上传。若发现侵权或不当内容，请联系站点管理员处理。</p><div className="about-tags"><span>FAN-MADE</span><span>COMMUNITY ARCHIVE</span><span>RESPECT COPYRIGHT</span></div></div></section>
    <footer><a className="brand footer-brand" href="#top"><span className="brand-mark">✦</span><span>STAR <b>ARCHIVE</b><small>QINGZHI FAN MEDIA LIBRARY</small></span></a><span>MADE WITH LOVE · FOR ARCHIVE & MEMORY</span><span>© 2026 STAR ARCHIVE · UNOFFICIAL FAN PROJECT</span></footer>
    {notice && <div className="toast" role="status">{notice}<button onClick={()=>setNotice('')}><X size={15}/></button></div>}
    {authOpen && <div className="modal-backdrop" onClick={()=>setAuthOpen(false)}><div className="modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setAuthOpen(false)}><X/></button><div className="eyebrow dark">JOIN THE ARCHIVE</div><h2>{authMode==='signup'?'加入素材档案馆':'欢迎回来'}</h2><p>注册后即可上传与下载社区素材。</p><label>邮箱地址<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@example.com"/></label><label>密码<input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="至少 6 位"/></label><button className="modal-primary" disabled={loading} onClick={authenticate}>{loading?'处理中...':authMode==='signup'?'创建账号':'登录'}</button><button className="switch-mode" onClick={()=>setAuthMode(authMode==='signup'?'login':'signup')}>{authMode==='signup'?'已有账号？登录':'还没有账号？立即注册'}</button>{!isSupabaseConfigured && <small className="config-hint">网站后台尚未连接。完成 Supabase 配置后即可启用真实账号。</small>}</div></div>}
    {uploadOpen && <div className="modal-backdrop" onClick={()=>setUploadOpen(false)}><div className="modal upload-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setUploadOpen(false)}><X/></button><div className="eyebrow dark">CONTRIBUTE TO ARCHIVE</div><h2>上传一份珍藏</h2><p>上传后将进入审核队列，通过后公开展示。</p><label>素材标题<input value={uploadTitle} onChange={e=>setUploadTitle(e.target.value)} placeholder="给这份素材起个名字"/></label><label>所属板块<select value={uploadCategory} onChange={e=>setUploadCategory(e.target.value)}>{categories.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label><label>素材说明<textarea value={uploadDescription} onChange={e=>setUploadDescription(e.target.value)} placeholder="可填写时间、赛事、来源、拍摄者等信息" rows={3}/></label><label className="file-picker"><UploadCloud size={22}/><span>{selectedFile?selectedFile.name:'选择要上传的文件'}</span><small>单文件最大 250 MB</small><input type="file" accept={categories.find(c=>c.id===uploadCategory)?.accept} onChange={e=>setSelectedFile(e.target.files?.[0]||null)}/></label><label className="rights-check"><input type="checkbox" checked={acceptedRights} onChange={e=>setAcceptedRights(e.target.checked)}/>我确认拥有该素材的版权或明确分享授权，且不会侵犯他人隐私及相关权益。</label><button className="modal-primary" disabled={loading} onClick={uploadAsset}>{loading?'上传中...':'提交审核'}</button></div></div>}
  </main>;
}

function AssetImage({asset}:{asset:Asset}) { const [url,setUrl]=useState(''); useEffect(()=>{ if(!supabase||!asset.file_path)return; supabase.storage.from('fan-assets').createSignedUrl(asset.file_path,300).then(({data})=>setUrl(data?.signedUrl||'')); },[asset.file_path]); return url?<img src={url} alt={asset.title}/>:<div className="preview-placeholder"><ImageIcon/><span>图片预览</span></div>; }
