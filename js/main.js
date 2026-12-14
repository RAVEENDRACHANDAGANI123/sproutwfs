// ===== MAIN SITE JS =====
const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';
const DEFAULT_ACCESS_KEY = '22f3c2df-e822-40c3-bc1c-982c0713f75e';
const SPROUT_API_BASE =
  window.SPROUT_API_BASE ||
  (['localhost', '127.0.0.1'].includes(window.location.hostname)
    ? 'http://localhost:8000/api/v1'
    : '');

document.addEventListener('DOMContentLoaded', () => {
  initMobileNav();
  initHeaderScroll();
  initActiveNavLink();
  initRevealAnimations();
  initCounters();
  initEnquiryModeTabs();
  initContactForm();
  initJobAlertsForm();
});

function initMobileNav() {
  const menuBtn = document.getElementById('menuBtn');
  const nav = document.getElementById('nav');
  if (!menuBtn || !nav) return;

  menuBtn.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open');
    menuBtn.classList.toggle('open', isOpen);
    menuBtn.setAttribute('aria-expanded', String(isOpen));
  });

  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      menuBtn.classList.remove('open');
      nav.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      menuBtn.classList.remove('open');
      nav.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
      menuBtn.focus();
    }
  });
}

function initHeaderScroll() {
  const header = document.querySelector('.header');
  if (!header) return;
  const onScroll = () => {
    header.classList.toggle('scrolled', window.scrollY > 20);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

function initActiveNavLink() {
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav a').forEach((link) => {
    const href = link.getAttribute('href');
    if (href === currentPage || (currentPage === '' && href === 'index.html')) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });
}

function initRevealAnimations() {
  const reveals = document.querySelectorAll('.reveal');
  if (!reveals.length) return;

  if (!('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
  );

  reveals.forEach((el) => observer.observe(el));
}

function initCounters() {
  const counters = document.querySelectorAll('[data-count]');
  if (!counters.length) return;

  if (!('IntersectionObserver' in window)) {
    counters.forEach(animateCounter);
    return;
  }

  const counterObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          counterObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.4 }
  );
  counters.forEach((el) => counterObserver.observe(el));
}

function animateCounter(el) {
  const target = parseInt(el.getAttribute('data-count'), 10);
  if (Number.isNaN(target)) return;
  const suffix = el.getAttribute('data-suffix') || '';
  const prefix = el.getAttribute('data-prefix') || '';
  const duration = 1200;
  const start = performance.now();

  function update(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.floor(eased * target);
    el.textContent = prefix + current + suffix;
    if (progress < 1) requestAnimationFrame(update);
    else el.textContent = prefix + target + suffix;
  }
  requestAnimationFrame(update);
}

function initEnquiryModeTabs() {
  const tabs = document.querySelectorAll('.enquiry-tab');
  if (!tabs.length) return;

  const params = new URLSearchParams(window.location.search);
  const initialType = params.get('type');
  const initialService = params.get('service');

  const serviceSelect = document.getElementById('service');
  if (serviceSelect && initialService) {
    const match = Array.from(serviceSelect.options).find(
      (opt) => opt.value.toLowerCase() === initialService.toLowerCase()
    );
    if (match) serviceSelect.value = match.value;
  }

  const applyMode = (mode) => {
    tabs.forEach((tab) => {
      const active = tab.dataset.enquiryMode === mode;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    const modeField = document.getElementById('enquiryType');
    if (modeField) modeField.value = mode;

    const hiringRow = document.getElementById('hiringDetailsGroup');
    const companyLabel = document.getElementById('companyLabel');
    const serviceGroup = document.getElementById('serviceSelectGroup');
    const subjectField = document.getElementById('formSubject');

    if (mode === 'candidate') {
      if (hiringRow) hiringRow.style.display = 'none';
      if (serviceGroup) serviceGroup.style.display = 'none';
      if (companyLabel) companyLabel.textContent = 'Current / Most Recent Organisation (Optional)';
      if (subjectField) subjectField.value = 'Candidate Support Query — Sprout Workforce Solutions';
    } else {
      if (hiringRow) hiringRow.style.display = '';
      if (serviceGroup) serviceGroup.style.display = '';
      if (companyLabel) companyLabel.textContent = 'Company / Organisation';
      if (subjectField) subjectField.value = 'New Client / Service Enquiry — Sprout Workforce Solutions';
    }
  };

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => applyMode(tab.dataset.enquiryMode || 'employer'));
  });

  if (initialType === 'candidate' || initialType === 'support') {
    applyMode('candidate');
  } else {
    applyMode('employer');
  }
}

function initContactForm() {
  const contactForm = document.getElementById('contactForm');
  if (!contactForm) return;

  const feedbackEl = document.getElementById('formFeedback');

  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (feedbackEl) {
      feedbackEl.className = 'form-feedback';
      feedbackEl.innerHTML = '';
    }

    if (!contactForm.reportValidity()) return;

    const consent = document.getElementById('privacyConsent');
    if (consent && !consent.checked) {
      showFormFeedback(
        feedbackEl,
        'error',
        'Please confirm that you have read and agree to our Privacy Policy before submitting.'
      );
      consent.focus();
      return;
    }

    const btn = contactForm.querySelector('button[type="submit"]');
    const origHtml = btn ? btn.innerHTML : '';
    if (btn) {
      btn.innerHTML = 'Sending...';
      btn.disabled = true;
    }

    const serviceSelect = document.getElementById('service');
    const enquiryMode = document.getElementById('enquiryType')?.value || 'employer';
    const serviceName =
      enquiryMode === 'candidate'
        ? 'Candidate Support / Application Query'
        : serviceSelect && serviceSelect.selectedIndex >= 0 && serviceSelect.value
          ? serviceSelect.options[serviceSelect.selectedIndex].text
          : 'General Client Enquiry';

    const firstName = document.getElementById('firstName')?.value.trim() || '';
    const lastName = document.getElementById('lastName')?.value.trim() || '';
    const email = document.getElementById('email')?.value.trim() || '';
    const phone = document.getElementById('phone')?.value.trim() || '';
    const company = document.getElementById('company')?.value.trim() || 'Not specified';
    const positions = document.getElementById('positionsCount')?.value.trim() || '';
    const message = document.getElementById('message')?.value.trim() || '';

    const accessKey =
      document.getElementById('formAccessKey')?.value?.trim() || DEFAULT_ACCESS_KEY;

    const formData = new FormData(contactForm);
    formData.set('access_key', accessKey);
    formData.set('service_selected', serviceName);
    formData.set('enquiry_category', enquiryMode);
    if (positions) formData.set('hiring_volume', positions);

    try {
      const response = await fetch(WEB3FORMS_ENDPOINT, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: formData
      });

      let payload = null;
      try {
        payload = await response.json();
      } catch (_) {
        payload = null;
      }

      if (!response.ok || !payload || payload.success !== true) {
        const errMsg =
          (payload && payload.message) ||
          `Delivery gateway returned status ${response.status}.`;
        throw new Error(errMsg);
      }

      // Persist confirmed submission in browser Admin Portal view
      try {
        const entry = {
          id: 'msg_' + Date.now(),
          date: new Date().toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          }),
          firstName,
          lastName,
          email,
          phone,
          company: positions ? `${company} (${positions} roles)` : company,
          service: serviceName,
          message
        };
        const stored = JSON.parse(localStorage.getItem('sprout_wfs_messages') || '[]');
        stored.unshift(entry);
        localStorage.setItem('sprout_wfs_messages', JSON.stringify(stored));
      } catch (storageErr) {
        console.warn('Local admin storage unavailable:', storageErr);
      }

      // Persist to FastAPI backend when configured/running locally
      if (SPROUT_API_BASE) {
        fetch(`${SPROUT_API_BASE}/recruitment/public/inquiries`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            first_name: firstName,
            last_name: lastName,
            email,
            phone: phone || null,
            company: company !== 'Not specified' ? company : null,
            enquiry_type: enquiryMode,
            service: serviceName,
            positions_count: positions || null,
            message
          })
        }).catch(() => {});
      }

      const routeHint =
        enquiryMode === 'candidate'
          ? 'Our HR team (hr@sproutwfs.com / careers@sproutwfs.com) will review your query.'
          : 'Your enquiry has been routed to our client team (contact@sproutwfs.com). We typically respond within 1 business day.';

      showFormFeedback(
        feedbackEl,
        'success',
        `Message delivered successfully. ${routeHint}`
      );
      showToast('Message delivered successfully.', 'success');
      contactForm.reset();
    } catch (err) {
      console.error('Contact form delivery failed:', err);
      const fallbackEmail =
        enquiryMode === 'candidate' ? 'careers@sproutwfs.com' : 'contact@sproutwfs.com';
      const mailtoSubject = encodeURIComponent(`Website Enquiry from ${firstName} ${lastName}`.trim());
      const mailtoBody = encodeURIComponent(
        `Name: ${firstName} ${lastName}\nEmail: ${email}\nPhone: ${phone}\nOrganisation: ${company}\nService: ${serviceName}\n\nMessage:\n${message}`
      );
      showFormFeedback(
        feedbackEl,
        'error',
        `We could not confirm gateway delivery (${escapeText(err.message)}). Your message was NOT lost — please retry or send directly to <a href="mailto:${fallbackEmail}?subject=${mailtoSubject}&body=${mailtoBody}" style="text-decoration:underline;color:inherit;font-weight:700;">${fallbackEmail}</a>.`
      );
      showToast('Delivery failed. Please check the message above to retry or email directly.', 'error');
    } finally {
      if (btn) {
        btn.innerHTML = origHtml;
        btn.disabled = false;
      }
    }
  });
}

function initJobAlertsForm() {
  const alertsForm = document.getElementById('jobAlertsForm');
  if (!alertsForm) return;

  const feedbackEl = document.getElementById('alertsFeedback');

  alertsForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!alertsForm.reportValidity()) return;

    const btn = alertsForm.querySelector('button[type="submit"]');
    const origHtml = btn ? btn.innerHTML : '';
    if (btn) {
      btn.innerHTML = 'Subscribing...';
      btn.disabled = true;
    }

    const emailInput = alertsForm.querySelector('input[type="email"]');
    const subscriberEmail = emailInput ? emailInput.value.trim() : '';

    const formData = new FormData();
    formData.set('access_key', DEFAULT_ACCESS_KEY);
    formData.set('from_name', 'Sprout Workforce Solutions — Job Alerts');
    formData.set('subject', 'Job Alerts & Updates Subscription — Sprout Workforce Solutions');
    formData.set('subscriber_email', subscriberEmail);
    formData.set('channel', 'jobs@sproutwfs.com');

    try {
      const response = await fetch(WEB3FORMS_ENDPOINT, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: formData
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) {
        throw new Error(payload?.message || `HTTP ${response.status}`);
      }

      if (feedbackEl) {
        feedbackEl.className = 'form-feedback show success';
        feedbackEl.textContent =
          'Subscribed! Open role alerts and newsletter updates are coordinated via jobs@sproutwfs.com.';
      }
      showToast('Subscribed to job updates.', 'success');
      alertsForm.reset();
    } catch (err) {
      if (feedbackEl) {
        feedbackEl.className = 'form-feedback show error';
        feedbackEl.innerHTML =
          'Could not complete subscription right now. You can email <a href="mailto:jobs@sproutwfs.com?subject=Job%20Alerts%20Subscription" style="text-decoration:underline;color:inherit;">jobs@sproutwfs.com</a> to receive role updates.';
      }
      showToast('Subscription failed. Please retry or email jobs@sproutwfs.com.', 'error');
    } finally {
      if (btn) {
        btn.innerHTML = origHtml;
        btn.disabled = false;
      }
    }
  });
}

function showFormFeedback(el, type, html) {
  if (!el) return;
  el.className = `form-feedback show ${type}`;
  el.innerHTML = html;
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function escapeText(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = String(str);
  return div.innerHTML;
}

function showToast(message, type = '') {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.className = 'toast' + (type ? ' ' + type : '');
  requestAnimationFrame(() => {
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 4000);
  });
}
