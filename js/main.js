// ============ 自定义鼠标跟随光标 ============
const dot = document.getElementById('cursor-dot');
const ring = document.getElementById('cursor-ring');

let mouseX = window.innerWidth / 2;
let mouseY = window.innerHeight / 2;
let ringX = mouseX;
let ringY = mouseY;

document.addEventListener('mousemove', (e) => {
  mouseX = e.clientX;
  mouseY = e.clientY;
  dot.style.transform = `translate(${mouseX}px, ${mouseY}px) translate(-50%, -50%)`;
});

// 光标环用 requestAnimationFrame 平滑跟随，产生拖尾效果
function animateRing() {
  ringX += (mouseX - ringX) * 0.15;
  ringY += (mouseY - ringY) * 0.15;
  ring.style.transform = `translate(${ringX}px, ${ringY}px) translate(-50%, -50%)`;
  requestAnimationFrame(animateRing);
}
animateRing();

// 鼠标悬停在可交互元素上时，光标环放大
document.querySelectorAll('a, button, .card, .note-item, .skill-tag, .gallery-item').forEach(el => {
  el.addEventListener('mouseenter', () => ring.classList.add('hover'));
  el.addEventListener('mouseleave', () => ring.classList.remove('hover'));
});

// ============ 导航栏滚动效果 ============
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  if (window.scrollY > 50) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }
});

// ============ 移动端菜单 ============
const menuToggle = document.getElementById('menuToggle');
const navLinks = document.getElementById('navLinks');
menuToggle.addEventListener('click', () => {
  navLinks.classList.toggle('open');
});
navLinks.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => navLinks.classList.remove('open'));
});

// ============ 滚动入场动画 ============
const revealElements = document.querySelectorAll('.reveal');
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry, index) => {
    if (entry.isIntersecting) {
      setTimeout(() => {
        entry.target.classList.add('active');
      }, (index % 3) * 100);
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });
revealElements.forEach(el => revealObserver.observe(el));

// ============ 平滑滚动（兼容锚点）============
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function(e) {
    const target = document.querySelector(this.getAttribute('href'));
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});

// ============ Hero 视差微动效 ============
const heroVisual = document.querySelector('.hero-visual');
window.addEventListener('mousemove', (e) => {
  if (!heroVisual) return;
  const x = (e.clientX / window.innerWidth - 0.5) * 12;
  const y = (e.clientY / window.innerHeight - 0.5) * 12;
  heroVisual.style.transform = `translate(${x}px, ${y}px)`;
});

// ============ 记忆档案：文件夹点击展开 ============
const folders = document.querySelectorAll('.folder');
const folderHint = document.getElementById('folderHint');
const folderNames = {
  photo: '照片簿', notes: '文字录', project: '项目册', love: '热爱集'
};

folders.forEach(folder => {
  folder.addEventListener('click', () => {
    const isOpen = folder.classList.contains('open');
    // 先收起所有文件夹
    folders.forEach(f => f.classList.remove('open'));
    if (!isOpen) {
      folder.classList.add('open');
      if (folderHint) folderHint.textContent = `✦ 已打开「${folderNames[folder.dataset.folder]}」· 再次点击收起`;
    } else {
      if (folderHint) folderHint.textContent = '↑ 点击任意文件夹，展开回忆';
    }
  });
});

console.log('澜语 · 个人网站已加载 ✦');
