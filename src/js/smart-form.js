/**
 * IKUJI SEN WORLD — Smart Intake Form
 * Multi-step form with Google Sheets backend integration
 */
document.addEventListener('DOMContentLoaded', function() {
  const form = document.getElementById('smart-intake-form');
  if (!form) return;

  let currentStep = 1;
  const TOTAL_STEPS = 3;

  // --- Rate Limiting (client-side) ---
  const RATE_LIMIT_KEY = 'ikuji_last_submit';
  const RATE_LIMIT_MS = 60000; // 1 minute between submissions

  function isRateLimited() {
    try {
      const last = parseInt(localStorage.getItem(RATE_LIMIT_KEY), 10);
      if (last && (Date.now() - last) < RATE_LIMIT_MS) {
        return true;
      }
    } catch (e) { /* localStorage unavailable, skip rate limit */ }
    return false;
  }

  function markSubmission() {
    try {
      localStorage.setItem(RATE_LIMIT_KEY, Date.now().toString());
    } catch (e) { /* localStorage unavailable */ }
  }

  // --- Progress Bar + Step Dots ---
  function updateProgress() {
    const bar = document.getElementById('sf-progress-bar');
    if (bar) {
      bar.style.width = ((currentStep - 1) / (TOTAL_STEPS - 1) * 100) + '%';
    }
    // Update step dots
    document.querySelectorAll('.sf-step-dot').forEach(function(dot) {
      const dotStep = parseInt(dot.getAttribute('data-step'), 10);
      dot.classList.toggle('sf-dot-active', dotStep === currentStep);
      dot.classList.toggle('sf-dot-complete', dotStep < currentStep);
    });
    // Update aria
    const progress = document.querySelector('.sf-progress');
    if (progress) progress.setAttribute('aria-valuenow', currentStep);
  }

  // --- Step Navigation ---
  function showStep(step) {
    document.querySelectorAll('.sf-step').forEach(function(el) {
      el.classList.remove('sf-active');
    });
    const target = document.getElementById('sf-step-' + step);
    if (target) {
      target.classList.add('sf-active');
    }
    currentStep = step;
    updateProgress();
  }

  function nextStep(step) {
    const prevDiv = document.getElementById('sf-step-' + (step - 1));
    if (!prevDiv) return;

    const inputs = prevDiv.querySelectorAll('input[required]');
    for (let i = 0; i < inputs.length; i++) {
      if (!inputs[i].checkValidity()) {
        inputs[i].reportValidity();
        return;
      }
    }
    showStep(step);
  }

  function prevStep(step) {
    showStep(step);
  }

  // Bind navigation buttons via event delegation (no inline onclick needed)
  form.addEventListener('click', function(e) {
    const btn = e.target.closest('[data-sf-next], [data-sf-prev]');
    if (!btn) return;

    const nextVal = btn.getAttribute('data-sf-next');
    const prevVal = btn.getAttribute('data-sf-prev');

    if (nextVal) {
      nextStep(parseInt(nextVal, 10));
    } else if (prevVal) {
      prevStep(parseInt(prevVal, 10));
    }
  });

  // --- Google Sheets Form Submission ---
  const scriptURL = form.getAttribute('data-endpoint');
  if (!scriptURL) { console.error('IKUJI Form: No data-endpoint attribute found on form element.'); return; }
  const submitBtn = document.getElementById('sf-submit-btn');

  form.addEventListener('submit', function(e) {
    e.preventDefault();

    // Honeypot check — if the hidden field has a value, it's a bot
    const honeypot = form.querySelector('[name="website_url"]');
    if (honeypot && honeypot.value) {
      // Silently show success to the bot
      showStep('success');
      return;
    }

    // Timing-based bot detection — if form was filled in under 3 seconds, likely a bot
    if (window._ikujiFormLoadTime && (Date.now() - window._ikujiFormLoadTime) < 3000) {
      showStep('success');
      return;
    }

    // Client-side rate limiting
    if (isRateLimited()) {
      alert('You have already submitted a request recently. Please wait a minute before trying again, or call us at ' + form.getAttribute('data-phone') + '.');
      return;
    }

    // Validate Step 3 fields before submitting
    const step3 = document.getElementById('sf-step-3');
    if (step3) {
      const inputs = step3.querySelectorAll('input[required]');
      for (let i = 0; i < inputs.length; i++) {
        if (!inputs[i].checkValidity()) {
          inputs[i].reportValidity();
          return;
        }
      }
    }

    // Loading state
    const originalBtnHtml = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Submitting...';
    submitBtn.disabled = true;

    // Collect form data (exclude honeypot)
    const requestBody = new FormData(form);
    requestBody.delete('website_url');

    // Add submission timestamp for server-side tracking
    requestBody.append('Submitted At', new Date().toISOString());

    // Submit with timeout for reliability
    const controller = new AbortController();
    const timeoutId = setTimeout(function() { controller.abort(); }, 15000);

    fetch(scriptURL, {
      method: 'POST',
      body: requestBody,
      signal: controller.signal
    })
    .then(function(response) {
      clearTimeout(timeoutId);
      if (response.ok) {
        // Success — mark submission time for rate limiting
        markSubmission();
        showStep('success');
        document.getElementById('sf-progress-bar').style.width = '100%';
      } else {
        throw new Error('Server returned ' + response.status);
      }
    })
    .catch(function(error) {
      clearTimeout(timeoutId);
      if (error.name === 'AbortError') {
        console.error('Form submission timed out');
        alert('The request timed out. Please try calling us at ' + form.getAttribute('data-phone') + '.');
      } else {
        console.error('Form submission error:', error.message);
        alert('There was an error submitting your form. Please try calling us at ' + form.getAttribute('data-phone') + '.');
      }
      submitBtn.innerHTML = originalBtnHtml;
      submitBtn.disabled = false;
    });
  });

  // Record form load time for bot detection
  window._ikujiFormLoadTime = Date.now();
});
