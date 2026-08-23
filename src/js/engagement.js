/**
 * IKUJI SEN WORLD — Engagement Features
 * Scroll reveal, count-up stats, screening quiz, exit-intent popup, carousel
 */
(function () {
  'use strict';

  /* ============================================================
     1. SCROLL REVEAL — fade-in sections on scroll
     ============================================================ */
  function initScrollReveal() {
    var reveals = document.querySelectorAll('.reveal');
    if (!reveals.length) return;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

    reveals.forEach(function (el) { observer.observe(el); });
  }

  /* ============================================================
     2. COUNT-UP ANIMATION — animate numbers when visible
     ============================================================ */
  function initCountUp() {
    var counters = document.querySelectorAll('[data-count-to]');
    if (!counters.length) return;

    function animateCounter(el) {
      var target = parseInt(el.getAttribute('data-count-to'), 10);
      var suffix = el.getAttribute('data-count-suffix') || '';
      var prefix = el.getAttribute('data-count-prefix') || '';
      var duration = 1800;
      var start = 0;
      var startTime = null;

      function step(timestamp) {
        if (!startTime) startTime = timestamp;
        var progress = Math.min((timestamp - startTime) / duration, 1);
        // easeOutExpo
        var eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
        var current = Math.floor(eased * target);
        el.textContent = prefix + current.toLocaleString('en-IN') + suffix;
        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          el.textContent = prefix + target.toLocaleString('en-IN') + suffix;
        }
      }
      requestAnimationFrame(step);
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });

    counters.forEach(function (el) { observer.observe(el); });
  }

  /* ============================================================
     3. EXIT-INTENT POPUP — show on mouse-leave (desktop) / scroll (mobile)
     ============================================================ */
  function initExitPopup() {
    var overlay = document.getElementById('exit-popup-overlay');
    if (!overlay) return;

    var STORAGE_KEY = 'ikuji_exit_shown';
    var SHOWN_FOR_DAYS = 7;

    function shouldShow() {
      try {
        var last = localStorage.getItem(STORAGE_KEY);
        if (last) {
          var elapsed = Date.now() - parseInt(last, 10);
          if (elapsed < SHOWN_FOR_DAYS * 86400000) return false;
        }
      } catch (e) { /* localStorage unavailable */ }
      return true;
    }

    function markShown() {
      try { localStorage.setItem(STORAGE_KEY, Date.now().toString()); } catch (e) {}
    }

    function openPopup() {
      if (!shouldShow()) return;
      // Don't show during automated tests (Playwright sets navigator.webdriver)
      if (navigator.webdriver) return;
      overlay.classList.add('is-open');
      overlay.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      markShown();
    }

    function closePopup() {
      overlay.classList.remove('is-open');
      overlay.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }

    // Desktop: mouse leaves viewport from top
    document.addEventListener('mouseleave', function (e) {
      if (e.clientY <= 0) openPopup();
    });

    // Mobile: after scrolling past 60% of page
    var mobileShown = false;
    window.addEventListener('scroll', function () {
      if (mobileShown) return;
      var scrollPct = (window.scrollY + window.innerHeight) / document.documentElement.scrollHeight;
      if (scrollPct > 0.6) {
        mobileShown = true;
        openPopup();
      }
    }, { passive: true });

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay || e.target.closest('.exit-popup-close')) closePopup();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && overlay.classList.contains('is-open')) closePopup();
    });
  }

  /* ============================================================
     4. TESTIMONIALS CAROUSEL — horizontal scroll with nav
     ============================================================ */
  function initCarousel() {
    var carousel = document.getElementById('testimonials-carousel');
    if (!carousel) return;
    var cards = carousel.querySelectorAll('.g-review-card');
    if (cards.length <= 3) return; // no need on desktop

    var dotsContainer = document.getElementById('carousel-dots');
    var visibleCount = Math.round(carousel.offsetWidth / (cards[0].offsetWidth + 20));
    var dotCount = Math.ceil(cards.length / Math.max(visibleCount, 1));

    if (dotsContainer) {
      for (var d = 0; d < dotCount; d++) {
        var dot = document.createElement('button');
        dot.className = 'carousel-dot' + (d === 0 ? ' active' : '');
        dot.setAttribute('aria-label', 'Go to slide ' + (d + 1));
        dot.addEventListener('click', (function (idx) {
          return function () {
            var cardWidth = cards[0].offsetWidth + 20;
            var scrollTarget = idx * cardWidth * Math.max(visibleCount, 1);
            carousel.scrollTo({ left: scrollTarget, behavior: 'smooth' });
          };
        })(d));
        dotsContainer.appendChild(dot);
      }
    }

    carousel.addEventListener('scroll', function () {
      var scrollLeft = carousel.scrollLeft;
      var cardWidth = cards[0].offsetWidth + 20;
      var activeIdx = Math.round(scrollLeft / cardWidth);
      var dots = dotsContainer ? dotsContainer.querySelectorAll('.carousel-dot') : [];
      dots.forEach(function (dot, i) {
        dot.classList.toggle('active', i === Math.min(activeIdx, dots.length - 1));
      });
    }, { passive: true });
  }

  /* ============================================================
     5. SCREENING QUIZ — interactive developmental milestone checker
     ============================================================ */
  function initQuiz() {
    var quizEl = document.getElementById('ikuji-quiz');
    if (!quizEl) return;

    // Milestone data by age group (based on CDC developmental milestones — updated 2022)
    var milestones = {
      '6months': {
        title: '6 Months',
        questions: [
          { q: 'Does your child take turns making sounds with you?', hint: 'CDC milestone: Back-and-forth vocal play shows early communication.' },
          { q: 'Does your child know familiar people and laugh?', hint: 'CDC milestone: Recognizing familiar faces and showing joy.' },
          { q: 'Does your child roll from tummy to back?', hint: 'CDC milestone: Rolling over shows growing motor control.' },
          { q: 'Does your child reach to grab a toy they want?', hint: 'CDC milestone: Reaching shows hand-eye coordination developing.' }
        ]
      },
      '9months': {
        title: '9 Months',
        questions: [
          { q: 'Does your child look when you call their name?', hint: 'CDC milestone: Responding to their name shows hearing and social awareness.' },
          { q: 'Does your child make sounds like "mamama" or "bababa"?', hint: 'CDC milestone: Repetitive sounds (babbling) are early language building blocks.' },
          { q: 'Does your child look for objects when dropped out of sight?', hint: 'CDC milestone: Object permanence — understanding things exist even when hidden.' },
          { q: 'Does your child sit without support?', hint: 'CDC milestone: Independent sitting shows core strength and balance.' }
        ]
      },
      '1year': {
        title: '12 Months',
        questions: [
          { q: 'Does your child wave "bye-bye" or call you "mama" or "dada"?', hint: 'CDC milestone: Waving and calling a parent by name.' },
          { q: 'Does your child understand "no" and briefly pause or stop?', hint: 'CDC milestone: Understanding and responding to "no".' },
          { q: 'Does your child pull up to stand or walk holding on to furniture?', hint: 'CDC milestone: Pulls up to stand and cruises along furniture.' },
          { q: 'Does your child put things in a container (e.g., a block in a cup)?', hint: 'CDC milestone: Shows problem-solving by placing objects in containers.' }
        ]
      },
      '18months': {
        title: '18 Months',
        questions: [
          { q: 'Does your child try to say 3 or more words besides "mama" or "dada"?', hint: 'CDC milestone: First words emerging beyond mama/dada.' },
          { q: 'Does your child follow simple one-step instructions without gestures?', hint: 'CDC milestone: Understanding "Give it to me" without pointing or showing.' },
          { q: 'Does your child walk without holding on to anyone or anything?', hint: 'CDC milestone: Independent walking shows confidence and balance.' },
          { q: 'Does your child point to show you something interesting?', hint: 'CDC milestone: Pointing to share experiences shows social communication.' }
        ]
      },
      '2years': {
        title: '2 Years',
        questions: [
          { q: 'Does your child say at least 2 words together (e.g., "more milk")?', hint: 'CDC milestone: Combining 2 words into simple phrases.' },
          { q: 'Does your child point to things in a book when you ask "Where is it?"', hint: 'CDC milestone: Points to objects in a book when named.' },
          { q: 'Does your child point to at least 2 body parts when you ask?', hint: 'CDC milestone: Knows and points to body parts on request.' },
          { q: 'Does your child run or kick a ball?', hint: 'CDC milestone: Running and kicking show motor development.' }
        ]
      },
      '3years': {
        title: '3 Years',
        questions: [
          { q: 'Does your child ask "who," "what," "where," or "why" questions?', hint: 'CDC milestone: Asking questions shows growing curiosity.' },
          { q: 'Does your child talk with you in back-and-forth conversations?', hint: 'CDC milestone: 2+ exchanges in a conversation.' },
          { q: 'Does your child draw a circle when you show them how?', hint: 'CDC milestone: Early drawing skills show cognitive growth.' },
          { q: 'Does your child put on some clothes by themselves (e.g., loose pants)?', hint: 'CDC milestone: Beginning self-care and independence.' }
        ]
      },
      '4years': {
        title: '4 Years',
        questions: [
          { q: 'Does your child say sentences with 4 or more words?', hint: 'CDC milestone: Speaking in longer, more complete sentences.' },
          { q: 'Does your child draw a person with 3 or more body parts?', hint: 'CDC milestone: Drawing shows fine motor and body awareness.' },
          { q: 'Does your child name some colors of items?', hint: 'CDC milestone: Identifying colors shows cognitive development.' },
          { q: 'Does your child talk about something that happened during their day?', hint: 'CDC milestone: Recalling events shows memory and language skills.' }
        ]
      },
      '5years': {
        title: '5 Years',
        questions: [
          { q: 'Does your child tell a story with at least 2 events?', hint: 'CDC milestone: "A cat was stuck in a tree and a firefighter saved it."' },
          { q: 'Does your child count to 10 or name numbers 1–5?', hint: 'CDC milestone: Early numeracy shows cognitive development.' },
          { q: 'Does your child keep a conversation going with 3+ back-and-forth exchanges?', hint: 'CDC milestone: Sustained conversation shows social and language skills.' },
          { q: 'Does your child hop on one foot or button some buttons?', hint: 'CDC milestone: Gross and fine motor skills for school readiness.' }
        ]
      }
    };

    var currentAge = null;
    var currentQ = 0;
    var score = 0;
    var totalQ = 0;

    function showSection(id) {
      quizEl.querySelectorAll('.quiz-step').forEach(function (s) { s.classList.remove('active'); });
      document.getElementById(id).classList.add('active');
    }

    function updateProgress(current, total) {
      quizEl.querySelectorAll('.quiz-progress-dot').forEach(function (dot, i) {
        dot.classList.remove('active', 'done');
        if (i < current) dot.classList.add('done');
        if (i === current) dot.classList.add('active');
      });
    }

    // Age selection
    quizEl.querySelectorAll('.quiz-age-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        currentAge = btn.getAttribute('data-age');
        quizEl.querySelectorAll('.quiz-age-btn').forEach(function (b) { b.classList.remove('selected'); });
        btn.classList.add('selected');
        var data = milestones[currentAge];
        totalQ = data.questions.length;
        currentQ = 0;
        score = 0;
        renderQuestion();
        showSection('quiz-questions');
      });
    });

    function renderQuestion() {
      var data = milestones[currentAge];
      var q = data.questions[currentQ];
      document.getElementById('quiz-question-text').textContent = q.q;
      document.getElementById('quiz-question-hint').textContent = q.hint;
      document.getElementById('quiz-q-counter').textContent = (currentQ + 1) + ' of ' + totalQ;
      updateProgress(currentQ, totalQ);

      var optionsEl = document.getElementById('quiz-options');
      optionsEl.innerHTML = '';
      var opts = ['Yes', 'Not yet', 'Not sure'];
      opts.forEach(function (opt) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'quiz-option';
        btn.textContent = opt;
        btn.addEventListener('click', function () {
          if (btn.disabled) return;
          // Disable all options to prevent rapid double-clicks
          optionsEl.querySelectorAll('.quiz-option').forEach(function (b) { b.disabled = true; b.classList.remove('selected'); });
          btn.classList.add('selected');
          if (opt === 'Yes') score++;
          setTimeout(function () {
            currentQ++;
            if (currentQ >= totalQ) {
              showResult();
            } else {
              renderQuestion();
            }
          }, 400);
        });
        optionsEl.appendChild(btn);
      });
    }

    function showResult() {
      var pct = Math.round((score / totalQ) * 100);
      var icon, title, text;

      if (pct >= 75) {
        icon = '🎉';
        title = 'Great progress!';
        text = 'Your child is meeting most milestones for their age. If you have any concerns, a free consultation can help you understand your child\'s strengths and areas to watch.';
      } else if (pct >= 50) {
        icon = '💡';
        title = 'Some areas to watch';
        text = 'Some milestones may be developing at their own pace. Every child grows differently, but if you\'re concerned, our team can help you understand what to look for and when to act.';
      } else {
        icon = '🤝';
        title = 'We\'re here to help';
        text = 'Early intervention makes a real difference. Based on your responses, we recommend a free consultation with our team. There\'s no commitment — it\'s a chance to understand your child\'s needs.';
      }

      var resultEl = document.getElementById('quiz-result');
      resultEl.querySelector('.quiz-result-icon').textContent = icon;
      resultEl.querySelector('.quiz-result-title').textContent = title;
      resultEl.querySelector('.quiz-result-text').textContent = text;
      updateProgress(totalQ, totalQ);
      showSection('quiz-result');
    }

    // Restart
    var restartBtn = document.getElementById('quiz-restart');
    if (restartBtn) {
      restartBtn.addEventListener('click', function () {
        currentAge = null;
        currentQ = 0;
        score = 0;
        quizEl.querySelectorAll('.quiz-age-btn').forEach(function (b) { b.classList.remove('selected'); });
        showSection('quiz-age-select');
        updateProgress(0, 4);
      });
    }
  }

  /* ============================================================
     6. SCROLL PROGRESS BAR
     ============================================================ */
  function initScrollProgress() {
    var bar = document.getElementById('scroll-progress');
    if (!bar) return;
    window.addEventListener('scroll', function () {
      var scrollTop = window.scrollY;
      var docHeight = document.documentElement.scrollHeight - window.innerHeight;
      var pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
      bar.style.width = pct + '%';
    }, { passive: true });
  }

  /* ============================================================
     8. BACK TO TOP BUTTON
     ============================================================ */
  function initBackToTop() {
    var btn = document.getElementById('back-to-top');
    if (!btn) return;
    window.addEventListener('scroll', function () {
      btn.classList.toggle('visible', window.scrollY > 600);
    }, { passive: true });
    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ============================================================
     9. URGENCY MESSAGE ROTATION
     ============================================================ */
  function initUrgencyRotation() {
    var el = document.getElementById('urgency-text');
    if (!el) return;
    var messages = [
      'Early intervention changes lives — every month matters',
      'Free consultation available this week — no waitlist',
      '20+ years of trusted care right here in Indirapuram',
      'Families across Ghaziabad trust IKUJI — see our 5.0★ reviews'
    ];
    var idx = 0;
    setInterval(function () {
      idx = (idx + 1) % messages.length;
      el.style.opacity = '0';
      setTimeout(function () {
        el.textContent = messages[idx];
        el.style.opacity = '1';
      }, 300);
    }, 4000);
  }

  /* ============================================================
     11. BUTTON MICRO-INTERACTIONS
     ============================================================ */
  function initButtonRipple() {
    document.querySelectorAll('.btn-primary-custom, .btn-secondary-custom').forEach(function (btn) {
      btn.addEventListener('mousedown', function (e) {
        var rect = btn.getBoundingClientRect();
        var x = ((e.clientX - rect.left) / rect.width * 100) + '%';
        var y = ((e.clientY - rect.top) / rect.height * 100) + '%';
        btn.style.setProperty('--ripple-x', x);
        btn.style.setProperty('--ripple-y', y);
      });
    });
  }

  /* ============================================================
     INIT ALL
     ============================================================ */
  document.addEventListener('DOMContentLoaded', function () {
    initScrollReveal();
    initCountUp();
    initExitPopup();
    initCarousel();
    initQuiz();
    initScrollProgress();
    initBackToTop();
    initUrgencyRotation();
    initButtonRipple();
  });
})();
