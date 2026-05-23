/**
 * IKUJI SEN WORLD — Smart Intake Form
 * Multi-step form with Google Sheets backend integration
 */
document.addEventListener('DOMContentLoaded', function() {
  const form = document.getElementById('smart-intake-form');
  if (!form) return;

  let currentStep = 1;
  const TOTAL_STEPS = 3;

  // --- Progress Bar ---
  function updateProgress() {
    const bar = document.getElementById('sf-progress-bar');
    if (bar) {
      bar.style.width = ((currentStep - 1) / (TOTAL_STEPS - 1) * 100) + '%';
    }
  }

  // --- Step Navigation ---
  function showStep(step) {
    document.querySelectorAll('.sf-step').forEach(function(el) {
      el.classList.remove('sf-active');
    });
    var target = document.getElementById('sf-step-' + step);
    if (target) {
      target.classList.add('sf-active');
    }
    currentStep = step;
    updateProgress();
  }

  function nextStep(step) {
    var prevDiv = document.getElementById('sf-step-' + (step - 1));
    if (!prevDiv) return;

    var inputs = prevDiv.querySelectorAll('input[required]');
    for (var i = 0; i < inputs.length; i++) {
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
    var btn = e.target.closest('[data-sf-next], [data-sf-prev]');
    if (!btn) return;

    var nextVal = btn.getAttribute('data-sf-next');
    var prevVal = btn.getAttribute('data-sf-prev');

    if (nextVal) {
      nextStep(parseInt(nextVal, 10));
    } else if (prevVal) {
      prevStep(parseInt(prevVal, 10));
    }
  });

  // Keep global functions for backward compatibility with existing onclick attributes
  window.nextStep = nextStep;
  window.prevStep = prevStep;

  // --- Google Sheets Form Submission ---
  var scriptURL = 'https://script.google.com/macros/s/AKfycby8CzJ9b5I-3VtYUWKzXvRXLN06Ri6UWBdmWJXEYJFFjwWwnVmrFs8R4vjBLMcT2WsYKA/exec';
  var submitBtn = document.getElementById('sf-submit-btn');

  form.addEventListener('submit', function(e) {
    e.preventDefault();

    // Honeypot check — if the hidden field has a value, it's a bot
    var honeypot = form.querySelector('[name="website_url"]');
    if (honeypot && honeypot.value) {
      // Silently show success to the bot
      showStep('success');
      return;
    }

    // Validate Step 3 fields before submitting
    var step3 = document.getElementById('sf-step-3');
    if (step3) {
      var inputs = step3.querySelectorAll('input[required]');
      for (var i = 0; i < inputs.length; i++) {
        if (!inputs[i].checkValidity()) {
          inputs[i].reportValidity();
          return;
        }
      }
    }

    // Loading state
    var originalBtnHtml = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Submitting...';
    submitBtn.disabled = true;

    // Collect form data (exclude honeypot)
    var requestBody = new FormData(form);
    requestBody.delete('website_url');

    // Submit with timeout for reliability
    var controller = new AbortController();
    var timeoutId = setTimeout(function() { controller.abort(); }, 15000);

    fetch(scriptURL, {
      method: 'POST',
      body: requestBody,
      mode: 'no-cors',
      signal: controller.signal
    })
    .then(function() {
      clearTimeout(timeoutId);
      showStep('success');
      document.getElementById('sf-progress-bar').style.width = '100%';
    })
    .catch(function(error) {
      clearTimeout(timeoutId);
      if (error.name === 'AbortError') {
        console.error('Form submission timed out');
        alert('The request timed out. Please try calling us at +91 8076738496.');
      } else {
        console.error('Form submission error:', error.message);
        alert('There was an error submitting your form. Please try calling us at +91 8076738496.');
      }
      submitBtn.innerHTML = originalBtnHtml;
      submitBtn.disabled = false;
    });
  });
});
