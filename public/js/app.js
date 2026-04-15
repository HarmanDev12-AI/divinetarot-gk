/**
 * DivineTarot.Gk — Client App
 */
(function () {
  'use strict';
  let allCards = [];
  let selectedSpread = 'single';
  let testimonials = [];
  let currentSlide = 0;
  let autoSlideTimer = null;

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);

  const navbar = $('#navbar');
  const hamburger = $('#hamburger');
  const navLinks = $('#navLinks');
  const spreadBtns = $$('.spread-btn');
  const drawBtn = $('#drawBtn');
  const readingResults = $('#readingResults');
  const cardModal = $('#cardModal');
  const chatModal = $('#chatModal');
  const carouselTrack = $('#carouselTrack');
  const carouselDots = $('#carouselDots');
  const prevBtn = $('#prevBtn');
  const nextBtn = $('#nextBtn');
  const copyBtn = $('#copyBtn');
  const upiIdBox = $('#upiIdBox');
  const copyLabel = $('#copyLabel');
  const toast = $('#toast');

  // Navbar
  window.addEventListener('scroll', () => navbar.classList.toggle('scrolled', window.scrollY > 50));
  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('open');
    navLinks.classList.toggle('open');
  });
  navLinks.addEventListener('click', (e) => {
    if (e.target.tagName === 'A') {
      hamburger.classList.remove('open');
      navLinks.classList.remove('open');
      $$('.nav-links a').forEach(a => a.classList.remove('active'));
      e.target.classList.add('active');
    }
  });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        $$('.nav-links a').forEach(a => {
          a.classList.toggle('active', a.getAttribute('href') === `#${id}`);
        });
      }
    });
  }, { rootMargin: '-40% 0px -60% 0px' });
  $$('section[id], .hero[id]').forEach(s => observer.observe(s));

  // Toast
  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2200);
  }

  // Copy to clipboard
  copyBtn.addEventListener('click', async () => {
    const text = upiIdBox.textContent.trim();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    copyBtn.classList.add('copied');
    copyLabel.textContent = 'Copied!';
    showToast('UPI ID copied to clipboard ✓');
    setTimeout(() => {
      copyBtn.classList.remove('copied');
      copyLabel.textContent = 'Copy';
    }, 2000);
  });

  // Cards
  async function loadCards() {
    try {
      const res = await fetch('/api/cards');
      allCards = await res.json();
    } catch (err) { console.error('Cards load failed', err); }
  }

  function showCardModal(card) {
    $('#modalImg').src = card.image;
    $('#modalName').textContent = `${card.numeral} — ${card.name}`;
    $('#modalUpright').textContent = card.upright;
    $('#modalReversed').textContent = card.reversed;
    $('#modalDesc').textContent = card.description;
    cardModal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeCardModal() { cardModal.classList.remove('open'); document.body.style.overflow = ''; }
  $('#modalClose').addEventListener('click', closeCardModal);
  cardModal.addEventListener('click', (e) => { if (e.target === cardModal) closeCardModal(); });

  function showChatModal(src) {
    $('#chatImg').src = src;
    chatModal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeChatModal() { chatModal.classList.remove('open'); document.body.style.overflow = ''; }
  $('#chatClose').addEventListener('click', closeChatModal);
  chatModal.addEventListener('click', (e) => { if (e.target === chatModal) closeChatModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeCardModal(); closeChatModal(); } });

  // Reading
  spreadBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      spreadBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedSpread = btn.dataset.spread;
    });
  });

  drawBtn.addEventListener('click', async () => {
    drawBtn.disabled = true;
    drawBtn.textContent = '✦  Consulting the Cards...  ✦';
    readingResults.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
    try {
      const res = await fetch('/api/reading', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ spread: selectedSpread })
      });
      const data = await res.json();
      renderReadingResults(data);
    } catch {
      readingResults.innerHTML = '<p style="text-align:center;color:var(--text-muted);">Something went wrong. Please try again.</p>';
    }
    drawBtn.disabled = false;
    drawBtn.textContent = '✦  Reveal the Cards  ✦';
  });

  function renderReadingResults(data) {
    readingResults.innerHTML = data.cards.map((card, i) => `
      <div class="reading-card" data-id="${card.id}" style="animation-delay:${i*0.12}s">
        <div class="position-label">${card.position}</div>
        <div class="card-image-wrap"><img src="${card.image}" alt="${card.name}" class="${card.isReversed ? 'reversed' : ''}" loading="lazy" /></div>
        <div class="card-name">${card.name}</div>
        ${card.isReversed ? '<div class="reversed-badge">Reversed</div>' : ''}
        <div class="card-meaning">${card.isReversed ? card.reversed : card.upright}</div>
      </div>
    `).join('');
    $$('#readingResults .reading-card').forEach(el => {
      el.style.cursor = 'pointer';
      el.addEventListener('click', () => {
        const id = parseInt(el.dataset.id);
        const card = allCards.find(c => c.id === id);
        if (card) showCardModal(card);
      });
    });
    readingResults.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ═══════════════════════════════════════════════════════
  // CAROUSEL
  // ═══════════════════════════════════════════════════════
  async function loadTestimonials() {
    try {
      const res = await fetch('/api/testimonials');
      testimonials = await res.json();
      renderCarousel();
    } catch {
      carouselTrack.innerHTML = '<p style="text-align:center;color:var(--text-muted);padding:2rem;">Failed to load testimonials.</p>';
    }
  }

  function renderCarousel() {
    carouselTrack.innerHTML = testimonials.map(t => `
      <div class="t-slide">
        <div class="t-card">
          <div class="t-avatar">
            ${t.avatar ? `<img src="${t.avatar}" alt="${t.name}" />` : `<div style="display:flex;align-items:center;justify-content:center;width:100%;height:100%;background:var(--purple-pale);color:var(--purple-deep);font-family:var(--font-display);font-weight:700;border-radius:50%;">${t.initials}</div>`}
          </div>
          <div class="t-name">${t.name}</div>
          <div class="t-stars">${'★'.repeat(t.rating)}${'☆'.repeat(5 - t.rating)}</div>
          <p class="t-quote">${t.quote}</p>
          ${t.chatImage ? `<button class="chat-proof-btn" data-chat="${t.chatImage}">View Chat Proof</button>` : ''}
        </div>
      </div>
    `).join('');

    carouselDots.innerHTML = testimonials.map((_, i) => `<button class="dot${i === 0 ? ' active' : ''}" data-slide="${i}"></button>`).join('');

    $$('.chat-proof-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        showChatModal(btn.dataset.chat);
      });
    });
    $$('#carouselDots .dot').forEach(d => {
      d.addEventListener('click', () => goToSlide(parseInt(d.dataset.slide)));
    });

    goToSlide(0);
    startAutoSlide();
  }

  function goToSlide(idx) {
    currentSlide = ((idx % testimonials.length) + testimonials.length) % testimonials.length;
    carouselTrack.style.transform = `translateX(-${currentSlide * 100}%)`;
    $$('#carouselDots .dot').forEach((d, i) => d.classList.toggle('active', i === currentSlide));
  }

  function startAutoSlide() {
    if (autoSlideTimer) clearInterval(autoSlideTimer);
    autoSlideTimer = setInterval(() => goToSlide(currentSlide + 1), 5500);
  }

  function pauseAutoSlide() {
    if (autoSlideTimer) clearInterval(autoSlideTimer);
    setTimeout(startAutoSlide, 8000);
  }

  prevBtn.addEventListener('click', () => { goToSlide(currentSlide - 1); pauseAutoSlide(); });
  nextBtn.addEventListener('click', () => { goToSlide(currentSlide + 1); pauseAutoSlide(); });

  // Touch swipe support
  let touchStartX = 0;
  carouselTrack.addEventListener('touchstart', (e) => { touchStartX = e.touches[0].clientX; }, { passive: true });
  carouselTrack.addEventListener('touchend', (e) => {
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      goToSlide(currentSlide + (diff > 0 ? 1 : -1));
      pauseAutoSlide();
    }
  }, { passive: true });

  document.addEventListener('DOMContentLoaded', () => {
    loadCards();
    loadTestimonials();
  });
})();
