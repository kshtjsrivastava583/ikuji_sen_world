document.addEventListener('DOMContentLoaded', function() {
  const form = document.getElementById('smart-intake-form');
  if (!form) return; // Exit if the form doesn't exist on this page

  let currentStep = 1;

  function updateProgress() {
    document.getElementById('sf-progress-bar').style.width = ((currentStep - 1) / 2 * 100) + '%';
  }

  // Make functions global so they can be called by inline onclick attributes
  window.nextStep = function(step) {
    const currentDiv = document.getElementById('sf-step-' + (step - 1));
    const inputs = currentDiv.querySelectorAll('input[required]');
    for (let input of inputs) {
      if (!input.checkValidity()) {
        input.reportValidity();
        return;
      }
    }
    document.getElementById('sf-step-' + (step - 1)).classList.remove('sf-active');
    document.getElementById('sf-step-' + step).classList.add('sf-active');
    currentStep = step;
    updateProgress();
  };

  window.prevStep = function(step) {
    document.getElementById('sf-step-' + (step + 1)).classList.remove('sf-active');
    document.getElementById('sf-step-' + step).classList.add('sf-active');
    currentStep = step;
    updateProgress();
  };

  // Google Sheets Form Submission Logic
  const scriptURL = 'https://script.google.com/macros/s/AKfycby8CzJ9b5I-3VtYUWKzXvRXLN06Ri6UWBdmWJXEYJFFjwWwnVmrFs8R4vjBLMcT2WsYKA/exec';
  const submitBtn = document.getElementById('sf-submit-btn');

  form.addEventListener('submit', e => {
    e.preventDefault();
    
    // Loading state
    const originalBtnHtml = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Submitting...';
    submitBtn.disabled = true;

    // Collect form data
    let requestBody = new FormData(form);

    fetch(scriptURL, { method: 'POST', body: requestBody, mode: 'no-cors' })
      .then(response => {
        document.getElementById('sf-step-3').classList.remove('sf-active');
        document.getElementById('sf-step-success').classList.add('sf-active');
        document.getElementById('sf-progress-bar').style.width = '100%';
      })
      .catch(error => {
        console.error('Error!', error.message);
        alert("There was an error submitting your form. Please try calling us instead.");
        submitBtn.innerHTML = originalBtnHtml;
        submitBtn.disabled = false;
      });
  });
});
