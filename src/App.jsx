import { useEffect, useState } from 'react'
import { createClient } from '@supabase/supabase-js'

const db = createClient('https://lzasxptjduyttmpkpupz.supabase.co','sb_publishable_uSv1zuuNuA1i1-v38cWycA_hxyueq1A')
const url = p => db.storage.from('videos').getPublicUrl(p).data.publicUrl
const go = h => { location.hash = h }
const run = async q => { const r = await q; if (r.error) alert(r.error.message); return !r.error }
const form = e => { e.preventDefault(); return Object.fromEntries(new FormData(e.target)) }
const CATS = ['Music','Gaming','Comedy','Education','News','Sports','General']

function useData(fn, key) {
  const [data, set] = useState(), [n, setN] = useState(0)
  useEffect(() => { let on = true; fn().then(d => on && set(d)); return () => { on = false } }, [key, n])
  return [data, () => setN(x => x + 1)]
}
const rows = async q => { const { data, error } = await q; if (error) console.error(error); return data || [] }
const one = async q => (await q.maybeSingle()).data

function Grid({ q, id, shorts }) {
  const [v] = useData(() => rows(q(db.from('feed').select('*').eq('hidden', false)).limit(24)), id)
  if (!v) return <p>Loading…</p>
  if (!v.length) return <p>No videos here yet. <a href="#/upload">Upload one.</a></p>
  return <div className={shorts ? 'grid shorts' : 'grid'}>{v.map(x => <a key={x.id} href={'#/v/' + x.id} className="card">
    <video src={url(x.path) + '#t=0.5'} preload="metadata" muted playsInline />
    <b>{x.title}</b><small>{x.channel}, {x.views} views, {x.likes} likes</small></a>)}</div>
}

function Cats() {
  return <div className="row"><a href="#/">All</a>{CATS.map(c => <a key={c} href={'#/cat/' + c}>{c}</a>)}</div>
}

function Privacy() {
  return <article><h1>Privacy Policy</h1>
    <p>NextTube is a video sharing website. This page explains what information we collect and how we use it.</p>
    <h2>Information we collect</h2>
    <p>When you create an account, we collect your email address and the username you choose. When you upload a video, comment, like a video, or subscribe to a channel, we store that activity so the website can work.</p>
    <h2>How we use it</h2>
    <p>We use this information only to run NextTube: to show your videos and comments, count views and likes, and keep your account secure. We do not sell your personal information to anyone.</p>
    <h2>Cookies and local storage</h2>
    <p>NextTube uses your browser storage to keep you logged in and to remember settings like dark mode. Advertising partners, if ads are shown in future, may use cookies to show relevant ads. You can turn off cookies in your browser settings.</p>
    <h2>Your content</h2>
    <p>Videos and comments you post are public and can be seen by anyone. Do not upload videos that belong to someone else. We may remove content that breaks the law or harms others.</p>
    <h2>Deleting your data</h2>
    <p>You can delete your own videos and comments at any time. To delete your account and its data, contact us and we will remove it.</p>
    <h2>Contact</h2>
    <p>For any question about this policy, contact the NextTube owner through the channel page.</p></article>
}

function About() {
  return <article><h1>About NextTube</h1>
    <p>NextTube ek video sharing website hai jahan koi bhi apna channel bana kar video aur Shorts daal sakta hai, dusron ke video dekh sakta hai, like, dislike aur comment kar sakta hai, aur apne pasandeeda channel ko subscribe kar sakta hai.</p>
    <p>Hamara maksad hai ki har creator ko apni baat, apna talent aur apni kahani duniya tak pahunchane ka aasan mauka mile.</p>
    <h2>NextTube par kya kar sakte ho</h2>
    <p>Video aur Shorts upload karo, Music, Gaming, Comedy, Education, News aur Sports jaise topic ke video dekho, Trending page par sabse zyada dekhe jaane wale video pao, aur dark mode me aaram se dekho.</p>
    <h2>Contact</h2>
    <p>Koi sawal, sujhav ya shikayat ho to hamein email karo:</p>
    <p><a href="mailto:rudra11yk@gmail.com">rudra11yk@gmail.com</a></p>
    <p>Agar kisi video par aapatti hai, to us video ke neeche diye gaye <b>Report</b> button se hamein batao, hum use jald dekhenge.</p></article>
}

function Settings({ me, dark, setDark }) {
  const [p, reload] = useData(() => one(db.from('profiles').select('*').eq('id', me.id)), me.id)
  if (!p) return <p>Loading…</p>
  return <><h1>⚙️ Settings</h1>
    <h2>Profile</h2>
    <form onSubmit={async e => { if (await run(db.from('profiles').update(form(e)).eq('id', me.id))) { reload(); alert('Save ho gaya') } }}>
      <label>Naam<input name="username" defaultValue={p.username} minLength="3" maxLength="30" required /></label>
      <label>Bio<textarea name="bio" defaultValue={p.bio} maxLength="300" placeholder="Apne baare me likho" /></label>
      <button>Save karo</button></form>
    <h2>Dikhawat</h2>
    <p><button className="plain" onClick={() => setDark(!dark)}>{dark ? '☀️ Light mode karo' : '🌙 Dark mode karo'}</button></p>
    <h2>Account</h2>
    <p>Email: {me.email}</p>
    <p><a href="#/privacy">Privacy Policy</a></p>
    <p><button onClick={() => db.auth.signOut().then(() => go('/'))}>Log out</button></p></>
}

function Auth() {
  const [join, setJoin] = useState(false)
  const submit = async e => {
    const f = form(e)
    const ok = await run(join ? db.auth.signUp({ ...f, options: { emailRedirectTo: location.origin } }) : db.auth.signInWithPassword(f))
    if (ok) { if (join) alert('Account created. If asked, confirm your email.'); go('/') }
  }
  return <form onSubmit={submit}><h1>{join ? 'Create account' : 'Log in'}</h1>
    <input name="email" type="email" placeholder="Email" required />
    <input name="password" type="password" placeholder="Password" minLength="8" required />
    <button>{join ? 'Create account' : 'Log in'}</button>
    <button type="button" className="plain" onClick={() => setJoin(!join)}>{join ? 'I have an account' : 'I’m new here'}</button></form>
}

function Upload({ me }) {
  const [ch, reload] = useData(() => one(db.from('channels').select('*').eq('owner', me.id)), me.id)
  const [busy, setBusy] = useState(false)
  if (ch === undefined) return <p>Loading…</p>
  if (!ch) return <form onSubmit={async e => { if (await run(db.from('channels').insert(form(e)))) reload() }}>
    <h1>Create your channel</h1><input name="name" placeholder="Channel name" minLength="3" maxLength="50" required />
    <textarea name="about" placeholder="What is it about?" /><button>Create channel</button></form>
  const submit = async e => {
    const { file, title, description, category, is_short } = form(e)
    if (!['video/mp4', 'video/webm'].includes(file.type) || file.size > 52428800) return alert('Choose an MP4 or WebM up to 50 MB.')
    setBusy(true)
    const path = `${me.id}/${crypto.randomUUID()}.${file.type.split('/')[1]}`
    if (await run(db.storage.from('videos').upload(path, file, { cacheControl: '31536000' }))) {
      if (await run(db.from('videos').insert({ channel_id: ch.id, title, description, path, category, is_short: is_short === 'on' }))) go('/c/' + ch.id)
      else await db.storage.from('videos').remove([path])
    }
    setBusy(false)
  }
  return <form onSubmit={submit}><h1>Upload to {ch.name}</h1>
    <input name="file" type="file" accept="video/mp4,video/webm" required />
    <input name="title" placeholder="Title" maxLength="100" required />
    <textarea name="description" placeholder="Description" />
    <select name="category">{CATS.map(c => <option key={c}>{c}</option>)}</select>
    <label><input name="is_short" type="checkbox" /> This is a Short</label>
    <button disabled={busy}>{busy ? 'Uploading…' : 'Upload video'}</button></form>
}

function Sub({ id, me }) {
  const [s, reload] = useData(async () => ({
    n: (await db.rpc('sub_count', { c: id })).data,
    mine: me && await one(db.from('subscriptions').select('*').match({ channel_id: id, user_id: me.id }))
  }), id + me?.id)
  const toggle = async () => {
    if (!me) return go('/login')
    await run(s.mine ? db.from('subscriptions').delete().match({ channel_id: id, user_id: me.id }) : db.from('subscriptions').insert({ channel_id: id }))
    reload()
  }
  return s ? <button onClick={toggle}>{s.mine ? 'Subscribed' : 'Subscribe'} ({s.n})</button> : null
}

function Watch({ id, me, admin }) {
  const [d, reload] = useData(async () => {
    const v = await one(db.from('feed').select('*').eq('id', id))
    if (!v) return null
    return { v, c: await one(db.from('channels').select('*').eq('id', v.channel_id)),
      comments: await rows(db.from('comments').select('*,profiles(username)').eq('video_id', id).order('created_at', { ascending: false })),
      liked: me && await one(db.from('likes').select('*').match({ video_id: id, user_id: me.id })),
      disliked: me && await one(db.from('dislikes').select('*').match({ video_id: id, user_id: me.id })) }
  }, id + me?.id)
  const [seen, setSeen] = useState(false)
  if (d === undefined) return <p>Loading…</p>
  if (!d) return <p>This video isn’t available.</p>
  const { v, c, comments, liked, disliked } = d
  const act = async q => { if (!me) return go('/login'); if (await run(q())) reload() }
  const like = () => act(async () => {
    if (disliked) await db.from('dislikes').delete().match({ video_id: id, user_id: me.id })
    return liked ? db.from('likes').delete().match({ video_id: id, user_id: me.id }) : db.from('likes').insert({ video_id: id })
  })
  const dislike = () => act(async () => {
    if (liked) await db.from('likes').delete().match({ video_id: id, user_id: me.id })
    return disliked ? db.from('dislikes').delete().match({ video_id: id, user_id: me.id }) : db.from('dislikes').insert({ video_id: id })
  })
  const remove = async () => {
    if (!confirm('Delete this video for good?')) return
    if (await run(db.storage.from('videos').remove([v.path])) && await run(db.from('videos').delete().eq('id', id))) go('/')
  }
  return <div className="watch-layout"><article className="watch">
    <video src={url(v.path)} controls playsInline onPlay={() => { if (!seen) { setSeen(true); db.rpc('add_view', { v: id }).then() } }} />
    <h1>{v.title}</h1>
    <p className="row">{c.avatar_url && <img src={c.avatar_url} alt="" className="avatar" />}<a href={'#/c/' + c.id}><b>{c.name}</b></a><span>{v.views} views</span></p>
    <div className="row"><Sub id={c.id} me={me} />
      <button onClick={like}>{liked ? '👍 Liked' : '👍 Like'} ({v.likes})</button>
      <button onClick={dislike}>{disliked ? '👎 Disliked' : '👎 Dislike'} ({v.dislikes})</button>
      <button className="plain" onClick={() => { navigator.clipboard.writeText(location.href); alert('Link copy ho gaya, kahin bhi bhej do') }}>🔗 Share</button>
      <button className="plain" onClick={() => { const reason = prompt('Why are you reporting this video?'); if (reason) act(() => db.from('reports').insert({ video_id: id, reason })) }}>Report</button>
      {(admin || c.owner === me?.id) && <button className="plain" onClick={remove}>Delete</button>}</div>
    <p>{v.description}</p><h2>Comments</h2>
    <form onSubmit={e => { const el = e.target, f = form(e); act(() => db.from('comments').insert({ video_id: id, ...f })).then(() => el.reset()) }}>
      <input name="body" placeholder="Add a comment" maxLength="1000" required /><button>Post comment</button></form>
    {comments.map(m => <p key={m.id}><a href={'#/u/' + m.user_id}>{m.profiles.username}</a>: {m.body}
      {(admin || m.user_id === me?.id) && <button className="plain" onClick={() => act(() => db.from('comments').delete().eq('id', m.id))}>Delete</button>}</p>)}
  </article>
  <aside><h2>Dusre video</h2><Grid id={'rel' + id} q={q => q.neq('id', id).eq('is_short', false).order('created_at', { ascending: false })} /></aside></div>
}

function Channel({ id, me }) {
  const [c, reload] = useData(() => one(db.from('channels').select('*').eq('id', id)), id)
  if (!c) return <p>{c === null ? 'Channel not found.' : 'Loading…'}</p>
  const photo = async e => {
    const file = e.target.files[0]
    if (!file) return
    const path = `${me.id}/avatar-${Date.now()}.${file.name.split('.').pop()}`
    if (await run(db.storage.from('videos').upload(path, file))) {
      if (await run(db.from('channels').update({ avatar_url: url(path) }).eq('id', id))) reload()
    }
  }
  return <>{c.avatar_url && <img src={c.avatar_url} alt="" className="avatar big" />}
    <h1>{c.name}</h1><p>{c.about}</p><Sub id={id} me={me} />
    {me?.id === c.owner && <p><label>Channel photo badlo: <input type="file" accept="image/*" onChange={photo} /></label></p>}
    <Grid id={id} q={q => q.eq('channel_id', id).order('created_at', { ascending: false })} /></>
}

function SubsPage({ me }) {
  const [ids] = useData(async () => (await rows(db.from('subscriptions').select('channel_id').eq('user_id', me.id))).map(s => s.channel_id), me.id)
  if (!ids) return <p>Loading…</p>
  if (!ids.length) return <><h1>Subscriptions</h1><p>You have not subscribed to any channel yet.</p></>
  return <><h1>Subscriptions</h1><Grid id="subs" q={q => q.in('channel_id', ids).order('created_at', { ascending: false })} /></>
}

function Profile({ id, me }) {
  const [d, reload] = useData(async () => ({
    p: await one(db.from('profiles').select('*').eq('id', id)),
    c: await one(db.from('channels').select('*').eq('owner', id)),
    subs: me?.id === id ? await rows(db.from('subscriptions').select('channels(id,name)').eq('user_id', id)) : []
  }), id + me?.id)
  if (!d?.p) return <p>Loading…</p>
  const { p, c, subs } = d
  return <><h1>{p.username}</h1><p>{p.bio}</p>{c && <p><a href={'#/c/' + c.id}>Visit channel: {c.name}</a></p>}
    {me?.id === id && <><form onSubmit={async e => { if (await run(db.from('profiles').update(form(e)).eq('id', id))) reload() }}>
      <input name="username" defaultValue={p.username} minLength="3" maxLength="30" required />
      <textarea name="bio" defaultValue={p.bio} maxLength="300" placeholder="About you" /><button>Save profile</button></form>
      <h2>Your subscriptions</h2>{subs.map(s => <p key={s.channels.id}><a href={'#/c/' + s.channels.id}>{s.channels.name}</a></p>)}
      <button onClick={() => db.auth.signOut().then(() => go('/'))}>Log out</button></>}</>
}

function Admin() {
  const [d, reload] = useData(async () => ({
    reports: await rows(db.from('reports').select('*,videos(title,hidden)').eq('resolved', false)),
    users: await rows(db.from('profiles').select('*').order('username').limit(100)),
    videos: await rows(db.from('videos').select('*').order('created_at', { ascending: false }).limit(100))
  }), 'admin')
  if (!d) return <p>Loading…</p>
  const mod = async (kind, target, val) => { if (await run(db.rpc('moderate', { kind, target, val }))) reload() }
  return <><h1>Admin</h1><p>{d.reports.length} open reports, {d.users.length} users, {d.videos.length} videos (lists show up to 100)</p>
    <h2>Reports</h2>{d.reports.map(r => <div className="row" key={r.id}><a href={'#/v/' + r.video_id}>{r.videos.title}</a><span>{r.reason}</span>
      <button onClick={() => mod('video', r.video_id, true)}>Hide video</button><button className="plain" onClick={() => mod('report', r.id, true)}>Close report</button></div>)}
    <h2>Videos</h2>{d.videos.map(v => <div className="row" key={v.id}><a href={'#/v/' + v.id}>{v.title}</a><button className="plain" onClick={() => mod('video', v.id, !v.hidden)}>{v.hidden ? 'Restore' : 'Hide'}</button></div>)}
    <h2>Users</h2>{d.users.map(u => <div className="row" key={u.id}><a href={'#/u/' + u.id}>{u.username}</a>{!u.is_admin && <button className="plain" onClick={() => mod('user', u.id, !u.banned)}>{u.banned ? 'Unban' : 'Ban'}</button>}</div>)}</>
}

export default function App() {
  const [hash, setHash] = useState(location.hash), [me, setMe] = useState()
  const [dark, setDark] = useState(localStorage.dark === '1')
  useEffect(() => { document.body.classList.toggle('dark', dark); localStorage.dark = dark ? '1' : '0' }, [dark])
  useEffect(() => {
    const f = () => setHash(location.hash); addEventListener('hashchange', f)
    const { data } = db.auth.onAuthStateChange((_, s) => setMe(s?.user ?? null))
    return () => { removeEventListener('hashchange', f); data.subscription.unsubscribe() }
  }, [])
  const [profile] = useData(async () => me ? one(db.from('profiles').select('*').eq('id', me.id)) : null, me?.id)
  const [, page = '', arg = ''] = hash.split('/'), admin = profile?.is_admin
  let view
  if (page === 'v') view = <Watch key={arg} id={arg} me={me} admin={admin} />
  else if (page === 'c') view = <Channel key={arg} id={arg} me={me} />
  else if (page === 'u') view = <Profile key={arg} id={arg} me={me} />
  else if (page === 'login') view = <Auth />
  else if (page === 'privacy') view = <Privacy />
  else if (page === 'about') view = <About />
  else if (page === 'settings') view = me ? <Settings me={me} dark={dark} setDark={setDark} /> : <Auth />
  else if (page === 'upload') view = me ? <Upload me={me} /> : <Auth />
  else if (page === 'admin') view = admin ? <Admin /> : <p>Admins only.</p>
  else if (page === 'shorts') view = <><h1>Shorts</h1><Grid key="sh" id="sh" shorts q={q => q.eq('is_short', true).order('created_at', { ascending: false })} /></>
  else if (page === 'subs') view = me ? <SubsPage me={me} /> : <Auth />
  else if (page === 'cat') view = <><Cats /><h1>{arg}</h1><Grid key={arg} id={arg} q={q => q.eq('category', arg).order('created_at', { ascending: false })} /></>
  else if (page === 'trending') view = <><h1>Trending</h1><Grid key="t" id="t" q={q => q.order('score', { ascending: false })} /></>
  else {
    const s = page === 'search' ? decodeURIComponent(arg) : ''
    view = <><Cats /><h1>{s ? `Results for “${s}”` : 'Latest videos'}</h1>
      <Grid key={'h' + s} id={s} q={q => (s ? q.ilike('title', `%${s}%`) : q.eq('is_short', false)).order('created_at', { ascending: false })} />
      {!s && <><h2>Shorts</h2><Grid key="hsh" id="hsh" shorts q={q => q.eq('is_short', true).order('created_at', { ascending: false })} /></>}</>
  }
  return <><header><a href="#/" className="logo"><img src="https://raw.githubusercontent.com/rudra10yk-cmyk/Next-Tube/main/logo.png" alt="" className="logo-img" />NextTube</a>
    <form onSubmit={e => go('/search/' + encodeURIComponent(form(e).s))}><input name="s" placeholder="Search videos" /></form>
    <nav><a href="#/">Home</a><a href="#/shorts">Shorts</a><a href="#/subs">Subscriptions</a><a href="#/trending">Trending</a><a href="#/upload">Upload</a>{admin && <a href="#/admin">Admin</a>}
      <button className="plain" onClick={() => setDark(!dark)}>{dark ? '☀️' : '🌙'}</button>
      <a href="#/settings">⚙️ Settings</a>
      <a href={me ? '#/u/' + me.id : '#/login'}>{me ? 'Profile' : 'Log in'}</a></nav></header>
    <main>{view}</main>
    <footer style={{ padding: '24px 16px', textAlign: 'center' }}><a href="#/about">About</a>{' · '}<a href="#/about">Contact</a>{' · '}<a href="#/privacy">Privacy Policy</a></footer>
  <nav className="bottomnav">
  <a href="#/">🏠<small>Home</small></a>
  <a href="#/shorts">⚡<small>Shorts</small></a>
  <a href="#/upload" className="plus">＋</a>
  <a href="#/subs">📺<small>Subs</small></a>
  <a href={me ? '#/u/' + me.id : '#/login'}>👤<small>You</small></a>
</nav></>}
