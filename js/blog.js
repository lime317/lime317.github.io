// ============ 云博客：澜语手记（真实云端读写）============
// 由 WorkBuddy 云服务提供数据库与存储能力

const CLOUD_CONFIG = {
  endpoint: 'https://lanyu-blog.app.workbuddy.host',
  oauthRelayBaseUrl: 'https://www.workbuddy.cn/v2/as/genie-baas/oauth',
  publishableKey: 'wbpk_3ofIybL0Vt3dZ0ckCaGr5c_HZIX6mRV8szVRXdSw6F5HoWqq9mobHv6'
};

let cloud = null;
if (window.WorkBuddyCloud) {
  cloud = WorkBuddyCloud.createWorkBuddyCloud(CLOUD_CONFIG);
}

let allPosts = [];
let currentSession = null;
let pendingEmailOtp = null;
let selectedPhotos = []; // [{ name, dataUrl }]

const MONTHS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];

function esc(str) {
  return String(str == null ? '' : str).replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[c]));
}

function fmtDate(dateStr) {
  const d = new Date(dateStr);
  return { day: String(d.getDate()).padStart(2, '0'), month: MONTHS[d.getMonth()] };
}

function fmtDateCN(dateStr) {
  const d = new Date(dateStr);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

// 正文纯文本转段落 HTML（保留换行）
function contentToHtml(text) {
  return String(text || '')
    .split(/\n+/)
    .map(line => line.trim() ? `<p>${esc(line)}</p>` : '')
    .join('');
}

// ============ 加载文章列表（公开可读）============
async function loadPosts() {
  const listEl = document.getElementById('notesList');
  if (!cloud || !listEl) return;
  try {
    const { data, error } = await cloud.database
      .from('journal_posts')
      .select('*')
      .order('post_date', { ascending: false })
      .order('created_at', { ascending: false });
    if (error) throw error;
    allPosts = data || [];
    renderPosts();
    updateCounts();
  } catch (e) {
    listEl.innerHTML = '<div class="notes-loading">手记暂时无法加载，请稍后刷新重试。</div>';
    console.warn('[blog] loadPosts failed', e && e.message);
  }
}

function renderPosts() {
  const listEl = document.getElementById('notesList');
  if (!listEl) return;
  if (!allPosts.length) {
    listEl.innerHTML = '<div class="notes-loading">还没有手记，登录作者账号写下第一篇吧 ✦</div>';
    return;
  }
  listEl.innerHTML = allPosts.map(p => {
    const { day, month } = fmtDate(p.post_date);
    return `<a href="#" class="note-item reveal active" data-post-id="${p.id}">
      <div class="note-date"><span class="day">${day}</span><span class="month">${month}</span></div>
      <div class="note-content"><h3>${esc(p.title)}</h3><p>${esc(p.summary || '')}</p></div>
      <span class="note-arrow">→</span>
    </a>`;
  }).join('');

  // 重新应用 hover 光标效果 + 点击打开全文
  listEl.querySelectorAll('.note-item').forEach(el => {
    el.addEventListener('mouseenter', () => document.getElementById('cursor-ring')?.classList.add('hover'));
    el.addEventListener('mouseleave', () => document.getElementById('cursor-ring')?.classList.remove('hover'));
    el.addEventListener('click', (e) => {
      e.preventDefault();
      openArticle(el.dataset.postId);
    });
  });
}

function updateCounts() {
  const n = allPosts.length;
  const stat = document.getElementById('statPosts');
  const desk = document.getElementById('deskPostCount');
  const folder = document.getElementById('folderNotesCount');
  const idx = document.getElementById('indexNotesSmall');
  if (stat) stat.textContent = n;
  if (desk) desk.innerHTML = `${n} <small>篇</small>`;
  if (folder) folder.textContent = `${n} 篇`;
  if (idx) idx.textContent = `${n} 篇手记 · 云端实时同步`;

  const folderPages = document.getElementById('folderNotesPages');
  if (folderPages && allPosts.length) {
    folderPages.innerHTML = allPosts.slice(0, 3).map(p =>
      `<div class="mini-page text-page"><span class="mp-title">${esc(p.title)}</span><span class="mp-date">${fmtDateCN(p.post_date).slice(5)}</span></div>`
    ).join('');
  }
}

// ============ 打开文章全文 ============
function openArticle(id) {
  const post = allPosts.find(p => String(p.id) === String(id));
  if (!post) return;
  const { day, month } = fmtDate(post.post_date);
  const photos = Array.isArray(post.photos) ? post.photos : [];
  const coverHtml = post.cover
    ? `<div class="article-cover"><img src="${esc(post.cover)}" alt="${esc(post.title)}"></div>` : '';
  const photosHtml = photos.length
    ? `<div class="article-photos">${photos.map(ph =>
        `<figure><img src="${esc(ph.dataUrl)}" alt="${esc(ph.name)}"><figcaption>${esc(ph.name)}</figcaption></figure>`
      ).join('')}</div>`
    : '';

  document.getElementById('articleModalBody').innerHTML = `
    <div class="article-meta">
      <span class="article-date-badge"><b>${day}</b> ${month}</span>
      <span class="article-author">✦ ${esc(post.owner_name || '澜语')}</span>
    </div>
    <h1 class="article-title">${esc(post.title)}</h1>
    ${post.summary ? `<p class="article-lead">${esc(post.summary)}</p>` : ''}
    ${coverHtml}
    <div class="article-text">${contentToHtml(post.content)}</div>
    ${photosHtml}
    <div class="article-footer">— 写于 ${fmtDateCN(post.post_date)} —</div>
  `;
  showModal('articleModal');
}

// ============ 弹窗控制 ============
function showModal(id) {
  const m = document.getElementById(id);
  if (m) { m.classList.add('open'); document.body.classList.add('modal-open'); }
}
function hideModal(id) {
  const m = document.getElementById(id);
  if (m) m.classList.remove('open');
  if (!document.querySelector('.modal.open')) document.body.classList.remove('modal-open');
}
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-close]').forEach(el => {
    el.addEventListener('click', () => hideModal(el.dataset.close));
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') document.querySelectorAll('.modal.open').forEach(m => hideModal(m.id));
  });
  document.querySelectorAll('.js-write-trigger').forEach(btn => {
    btn.addEventListener('click', () => { openWritePanel(); });
  });
  const indexAdd = document.getElementById('indexAdd');
  if (indexAdd) indexAdd.addEventListener('click', openWritePanel);
});

// ============ 创作面板：登录态检查 ============
async function openWritePanel() {
  showModal('writeModal');
  if (!cloud) {
    setLoginMsg('云服务尚未就绪，请稍后重试。', 'err');
    return;
  }
  try {
    const { data: session } = await cloud.auth.getSession();
    currentSession = session || null;
    updateAuthUI();
  } catch (e) {
    currentSession = null;
    updateAuthUI();
  }
}

function updateAuthUI() {
  const loginView = document.getElementById('writeLogin');
  const editorView = document.getElementById('writeEditor');
  const userEl = document.getElementById('editorUser');
  if (currentSession) {
    loginView.hidden = true;
    editorView.hidden = false;
    const u = currentSession.user || {};
    const name = u.name || (u.email ? u.email.split('@')[0] : '作者');
    userEl.textContent = '✦ ' + name;
  } else {
    loginView.hidden = false;
    editorView.hidden = true;
  }
}

function setLoginMsg(text, type) {
  const el = document.getElementById('loginMsg');
  if (!el) return;
  el.textContent = text || '';
  el.className = 'login-msg' + (type ? ' ' + type : '');
}

function setEditorMsg(text, type) {
  const el = document.getElementById('editorMsg');
  if (!el) return;
  el.textContent = text || '';
  el.className = 'editor-msg' + (type ? ' ' + type : '');
}

// ============ 邮箱验证码登录 ============
document.addEventListener('DOMContentLoaded', () => {
  const btnSend = document.getElementById('btnSendCode');
  const btnLogin = document.getElementById('btnLogin');

  if (btnSend) btnSend.addEventListener('click', async () => {
    const emailEl = document.getElementById('loginEmail');
    const email = (emailEl.value || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setLoginMsg('请输入有效的邮箱地址', 'err');
      return;
    }
    btnSend.disabled = true;
    btnSend.textContent = '发送中…';
    setLoginMsg('');
    try {
      const sent = await cloud.auth.sendOtp({ email });
      if (sent.error) throw sent.error;
      pendingEmailOtp = {
        email,
        verificationId: sent.data.verificationId,
        isExistingUser: sent.data.isExistingUser
      };
      document.getElementById('loginCodeRow').hidden = false;
      setLoginMsg('验证码已发送，请查收邮箱并填入', 'ok');
      btnSend.textContent = '重新发送';
    } catch (e) {
      setLoginMsg('发送失败：' + (e && e.message ? e.message : '请稍后重试'), 'err');
      btnSend.textContent = '获取验证码';
    } finally {
      btnSend.disabled = false;
    }
  });

  if (btnLogin) btnLogin.addEventListener('click', async () => {
    const code = (document.getElementById('loginCode').value || '').trim();
    if (!pendingEmailOtp) { setLoginMsg('请先获取验证码', 'err'); return; }
    if (!code) { setLoginMsg('请输入验证码', 'err'); return; }
    btnLogin.disabled = true;
    btnLogin.textContent = '登录中…';
    setLoginMsg('');
    try {
      const done = await cloud.auth.verifyOtp({
        email: pendingEmailOtp.email,
        verificationId: pendingEmailOtp.verificationId,
        isExistingUser: pendingEmailOtp.isExistingUser,
        token: code
      });
      if (done.error) throw done.error;
      const { data: session } = await cloud.auth.getSession();
      currentSession = session || null;
      pendingEmailOtp = null;
      updateAuthUI();
      setLoginMsg('登录成功，开始创作吧 ✦', 'ok');
    } catch (e) {
      setLoginMsg('登录失败：' + (e && e.message ? e.message : '验证码可能有误'), 'err');
      btnLogin.textContent = '登录并创作';
    } finally {
      btnLogin.disabled = false;
    }
  });

  const btnLogout = document.getElementById('btnLogout');
  if (btnLogout) btnLogout.addEventListener('click', async () => {
    try { await cloud.auth.signOut(); } catch (e) { /* ignore */ }
    currentSession = null;
    updateAuthUI();
  });
});

// ============ 图片压缩为 dataURL（便于随文章一起持久化）============
function compressImage(file, maxW = 1280, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('读取图片失败'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('解析图片失败'));
      img.onload = () => {
        let w = img.width, h = img.height;
        if (w > maxW) { h = Math.round(h * maxW / w); w = maxW; }
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const input = document.getElementById('postPhotos');
  if (!input) return;
  input.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []).filter(f => f.type.startsWith('image/'));
    if (!files.length) return;
    setEditorMsg('正在处理图片…');
    selectedPhotos = [];
    const preview = document.getElementById('photoPreview');
    preview.innerHTML = '';
    for (const f of files) {
      try {
        const dataUrl = await compressImage(f);
        const item = { name: f.name || '照片', dataUrl };
        selectedPhotos.push(item);
        const fig = document.createElement('div');
        fig.className = 'photo-thumb';
        fig.innerHTML = `<img src="${dataUrl}" alt="${esc(item.name)}"><button type="button" title="移除">×</button>`;
        fig.querySelector('button').addEventListener('click', () => {
          selectedPhotos = selectedPhotos.filter(p => p !== item);
          fig.remove();
        });
        preview.appendChild(fig);
      } catch (err) {
        console.warn('[blog] image compress failed', err && err.message);
      }
    }
    setEditorMsg(`已添加 ${selectedPhotos.length} 张照片，发布后随文章保存。`, 'ok');
  });
});

// ============ 发布文章（真实写入云数据库）============
document.addEventListener('DOMContentLoaded', () => {
  const btnPublish = document.getElementById('btnPublish');
  if (!btnPublish) return;
  btnPublish.addEventListener('click', async () => {
    const title = (document.getElementById('postTitle').value || '').trim();
    const summary = (document.getElementById('postSummary').value || '').trim();
    const content = (document.getElementById('postContent').value || '').trim();
    if (!title) { setEditorMsg('请填写标题', 'err'); return; }
    if (!content) { setEditorMsg('请填写正文', 'err'); return; }
    try {
      const { data: session } = await cloud.auth.getSession();
      if (!session) { setEditorMsg('登录状态已失效，请重新登录', 'err'); updateAuthUI(); return; }
    } catch (e) {
      setEditorMsg('登录状态校验失败，请重新登录', 'err');
      return;
    }

    btnPublish.disabled = true;
    btnPublish.textContent = '发布中…';
    setEditorMsg('');
    try {
      const u = currentSession.user || {};
      const { data, error } = await cloud.database
        .from('journal_posts')
        .insert({
          title,
          summary: summary || content.replace(/\n+/g, ' ').slice(0, 60),
          content,
          cover: selectedPhotos.length ? selectedPhotos[0].dataUrl : null,
          photos: selectedPhotos,
          owner_name: u.name || (u.email ? u.email.split('@')[0] : '澜语'),
          post_date: new Date().toISOString().slice(0, 10)
        })
        .select();
      if (error) throw error;
      if (!data || !data.length) throw new Error('未能保存，请确认已登录作者账号');

      // 清空表单
      document.getElementById('postTitle').value = '';
      document.getElementById('postSummary').value = '';
      document.getElementById('postContent').value = '';
      document.getElementById('postPhotos').value = '';
      selectedPhotos = [];
      document.getElementById('photoPreview').innerHTML = '';

      setEditorMsg('发布成功！文章已保存到云端 ✦', 'ok');
      await loadPosts();
      setTimeout(() => {
        hideModal('writeModal');
        document.getElementById('notes').scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 900);
    } catch (e) {
      setEditorMsg('发布失败：' + (e && e.message ? e.message : '请重试'), 'err');
    } finally {
      btnPublish.disabled = false;
      btnPublish.textContent = '发布文章';
    }
  });
});

// ============ 启动：加载文章 + 恢复登录态 ============
document.addEventListener('DOMContentLoaded', async () => {
  await loadPosts();
  if (cloud) {
    try {
      const { data: session } = await cloud.auth.getSession();
      currentSession = session || null;
      updateAuthUI();
    } catch (e) { currentSession = null; }
  }
});
