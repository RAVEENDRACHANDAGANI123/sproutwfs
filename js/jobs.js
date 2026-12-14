// ===== JOBS BOARD & APPLICATION FLOW JS =====
const STORAGE_KEY = 'sprout_wfs_jobs';
const APPLICATIONS_STORAGE_KEY = 'sprout_wfs_applications';
const JOBS_WEB3FORMS_URL = 'https://api.web3forms.com/submit';
const JOBS_ACCESS_KEY = '22f3c2df-e822-40c3-bc1c-982c0713f75e';
const JOBS_API_BASE =
  window.SPROUT_API_BASE ||
  (['localhost', '127.0.0.1'].includes(window.location.hostname)
    ? 'http://localhost:8000/api/v1'
    : '');
const MAX_RESUME_BYTES = 5 * 1024 * 1024;
const ALLOWED_RESUME_EXTS = ['.pdf', '.doc', '.docx'];

const DOMAINS = [
  'Software & Technology',
  'Design & Creative',
  'Sales & Business Development',
  'Marketing',
  'Project Management',
  'Customer Support & Success',
  'Product Management',
  'Accounts & Finance',
  'Human Resource Management',
  'Business & Strategy',
  'Education & Training',
  'Hardware Technology',
  'DevOps & Infrastructure',
  'Data & Analytics',
  'Cybersecurity'
];

const LOCATIONS = [
  'Remote',
  'Bengaluru',
  'Pune, Maharashtra',
  'Mumbai',
  'Gurugram',
  'Hyderabad',
  'Chennai',
  'Noida',
  'Ahmedabad',
  'Kolkata',
  'Delhi',
  'Navi Mumbai'
];

const EXP_RANGES = [
  { label: '0 – 2 yrs', min: 0, max: 2 },
  { label: '3 – 5 yrs', min: 3, max: 5 },
  { label: '6 – 8 yrs', min: 6, max: 8 },
  { label: '9 – 12 yrs', min: 9, max: 12 },
  { label: '12+ yrs', min: 12, max: 100 }
];

const WORK_MODES = ['Work from office', 'Remote', 'Hybrid'];

const SVG_ICONS = {
  pin: '<svg class="svg-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/></svg>',
  clock: '<svg class="svg-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  globe: '<svg class="svg-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
  building: '<svg class="svg-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 7h1m4 0h1M9 11h1m4 0h1M9 15h6"/></svg>',
  search: '<svg class="svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'
};

let allJobs = [];
let activeFilters = {
  domains: [],
  locations: [],
  experience: [],
  workMode: [],
  search: ''
};
let selectedJob = null;

document.addEventListener('DOMContentLoaded', () => {
  try {
    loadJobs();
    updateLiveJobCounts();

    if (document.getElementById('jobsGrid')) {
      renderFilters();
      applyFilters();
      setupSearch();
      setupJobModal();

      const params = new URLSearchParams(window.location.search);
      const requestedJobId = params.get('job');
      if (requestedJobId) {
        openJobModal(requestedJobId);
      }
    }

    if (document.getElementById('featuredJobs')) {
      renderFeaturedJobs();
    }

    syncJobsFromApi();
  } catch (err) {
    console.error('Jobs board initialization error:', err);
    showBoardErrorState();
  }
});

function loadJobs() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed) && parsed.length > 0) {
        allJobs = parsed;
        return;
      }
    }
  } catch (err) {
    console.warn('Resetting unreadable local job cache:', err);
  }

  allJobs = getSampleJobs();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(allJobs));
  } catch (_) {
    // Ignore storage quota / private-browsing blocks
  }
}

function updateLiveJobCounts() {
  document.querySelectorAll('[data-live-job-count]').forEach((el) => {
    el.textContent = String(allJobs.length);
  });
}

async function syncJobsFromApi() {
  if (!JOBS_API_BASE) return;
  try {
    const res = await fetch(`${JOBS_API_BASE}/recruitment/public/jobs`);
    if (!res.ok) return;
    const apiJobs = await res.json();
    if (!Array.isArray(apiJobs) || apiJobs.length === 0) return;

    allJobs = apiJobs.map((j) => ({
      id: j.id,
      isApiBacked: true,
      title: j.title,
      companyType: j.company_type,
      location: j.location,
      experience: j.experience_range,
      workMode: j.work_mode,
      applyUrl: j.apply_url || '',
      domain: j.domain,
      postedDate: (j.created_at || '').slice(0, 10),
      summary: j.summary,
      responsibilities: Array.isArray(j.responsibilities) ? j.responsibilities : [],
      requirements: Array.isArray(j.requirements) ? j.requirements : []
    }));

    updateLiveJobCounts();
    if (document.getElementById('jobsGrid')) {
      renderFilters();
      applyFilters();
    }
    if (document.getElementById('featuredJobs')) {
      renderFeaturedJobs();
    }
  } catch (_) {
    // Keep static/local fallback silently when backend is offline
  }
}

function showBoardErrorState() {
  const errorBanner = document.getElementById('boardErrorBanner');
  if (errorBanner) {
    errorBanner.style.display = 'flex';
  }
  const countEl = document.getElementById('resultsCount');
  if (countEl) {
    countEl.textContent = 'Showing verified role listings';
  }
}

function getSampleJobs() {
  return [
    {
      id: 'j1',
      title: 'Cloud Automation Architect',
      companyType: 'B2B • Service • Public',
      location: 'Hyderabad',
      experience: '8-12 yrs',
      workMode: 'Work from office',
      applyUrl: 'https://app.talentxo.com/s/012Oc',
      domain: 'Software & Technology',
      postedDate: '2026-11-22',
      summary:
        'Design resilient cloud automation frameworks and infrastructure-as-code pipelines for enterprise client environments.',
      responsibilities: [
        'Architect multi-cloud automation blueprints and CI/CD governance.',
        'Lead infrastructure provisioning, security hardening, and reliability reviews.',
        'Mentor engineering pods and collaborate with enterprise stakeholders.'
      ],
      requirements: [
        '8–12 years of enterprise cloud architecture and automation experience.',
        'Strong expertise in Terraform/Ansible, Kubernetes, and cloud networking.',
        'Proven track record delivering regulated enterprise workloads.'
      ]
    },
    {
      id: 'j2',
      title: 'Senior Developer (Ruby on Rails, Python, Agentic AI)',
      companyType: 'B2B • Service • Seed',
      location: 'Pune, Maharashtra',
      experience: '2-4 yrs',
      workMode: 'Hybrid',
      applyUrl: 'https://app.talentxo.com/s/012Od',
      domain: 'Software & Technology',
      postedDate: '2026-11-22',
      summary:
        'Build full-stack web services in Ruby on Rails and Python while integrating practical agentic AI workflows.',
      responsibilities: [
        'Develop clean APIs, background workers, and database schemas.',
        'Integrate LLM/agentic orchestration pipelines with reliable guardrails.',
        'Participate in code reviews and automated testing.'
      ],
      requirements: [
        '2–4 years building production applications in Ruby on Rails and/or Python.',
        'Familiarity with PostgreSQL, REST APIs, and modern AI tooling.',
        'Comfort working in a fast-paced hybrid engineering team.'
      ]
    },
    {
      id: 'j3',
      title: 'Lead Developer (Ruby on Rails, Python, Agentic AI)',
      companyType: 'B2B • Service • Seed',
      location: 'Pune, Maharashtra',
      experience: '4-6 yrs',
      workMode: 'Hybrid',
      applyUrl: 'https://app.talentxo.com/s/012Oe',
      domain: 'Software & Technology',
      postedDate: '2026-11-22',
      summary:
        'Own architecture decisions, sprint execution, and engineering quality across Rails, Python, and AI product modules.',
      responsibilities: [
        'Lead technical design reviews and system scalability planning.',
        'Guide developers across backend services and AI workflow integrations.',
        'Partner with founders and product leads on delivery milestones.'
      ],
      requirements: [
        '4–6 years of full-stack/backend product engineering leadership.',
        'Deep hands-on fluency in Rails, Python, and relational data modeling.',
        'Experience deploying and monitoring AI-enabled SaaS features.'
      ]
    },
    {
      id: 'j4',
      title: 'Senior Firewall Engineer (Palo Alto / Check Point)',
      companyType: 'B2B • Service • Bootstrapped',
      location: 'Navi Mumbai',
      experience: '4-7 yrs',
      workMode: 'Work from office',
      applyUrl: 'https://app.talentxo.com/s/012Of',
      domain: 'Software & Technology',
      postedDate: '2026-11-22',
      summary:
        'Manage enterprise perimeter security, firewall policy lifecycles, and network incident response across client deployments.',
      responsibilities: [
        'Configure, upgrade, and audit Palo Alto and Check Point firewall clusters.',
        'Manage VPN tunnels, segmentation rules, and threat mitigation.',
        'Produce compliance audit evidence and incident root-cause reports.'
      ],
      requirements: [
        '4–7 years in enterprise network security and firewall administration.',
        'Hands-on certifications or proven production depth with Palo Alto / Check Point.',
        'Strong troubleshooting across routing, NAT, and IPS/IDS policies.'
      ]
    },
    {
      id: 'j5',
      title: 'AWS Golden Jacket Architect (6-Month Contract)',
      companyType: 'B2B • Service • Bootstrapped',
      location: 'Remote',
      experience: '8-10 yrs',
      workMode: 'Remote',
      applyUrl: 'https://app.talentxo.com/s/012Og',
      domain: 'Software & Technology',
      postedDate: '2026-11-22',
      summary:
        'Provide senior AWS multi-account advisory, security architecture, and cost/performance optimization on a 6-month remote contract.',
      responsibilities: [
        'Lead AWS landing zone, security posture, and workload modernization reviews.',
        'Resolve high-complexity cloud networking, IAM, and resilience bottlenecks.',
        'Deliver architecture documentation and handover playbooks.'
      ],
      requirements: [
        '8–10 years of AWS architecture experience (multiple AWS certifications preferred).',
        'Experience with Well-Architected reviews and regulated cloud estates.',
        'Available for a dedicated 6-month remote engagement.'
      ]
    },
    {
      id: 'j6',
      title: 'Business Development Manager (B2B SaaS, Field Sales)',
      companyType: 'B2B • Product • Series A',
      location: 'Pune, Maharashtra',
      experience: '2-7 yrs',
      workMode: 'Work from office',
      applyUrl: 'https://app.talentxo.com/s/012Oh',
      domain: 'Sales & Business Development',
      postedDate: '2026-11-22',
      summary:
        'Drive mid-market and enterprise B2B SaaS pipeline growth through consultative discovery, demos, and commercial closures.',
      responsibilities: [
        'Generate and qualify outbound and partner enterprise opportunities.',
        'Run structured discovery meetings and coordinate product demonstrations.',
        'Manage deal cycles, proposals, and revenue targets in CRM.'
      ],
      requirements: [
        '2–7 years in B2B SaaS or enterprise technology sales.',
        'Strong presentation, negotiation, and territory planning discipline.',
        'Ability to travel for regional field meetings across Maharashtra.'
      ]
    },
    {
      id: 'j7',
      title: 'Salesforce OMS Architect (6-Month Contract)',
      companyType: 'B2B • Service • Bootstrapped',
      location: 'Remote',
      experience: '8-10 yrs',
      workMode: 'Remote',
      applyUrl: 'https://app.talentxo.com/s/012Oi',
      domain: 'Software & Technology',
      postedDate: '2026-11-22',
      summary:
        'Architect end-to-end Salesforce Order Management System workflows, fulfillment orchestration, and ERP integrations.',
      responsibilities: [
        'Design Salesforce OMS data flows, distributed order routing, and exception handling.',
        'Integrate Commerce Cloud, payment gateways, and warehouse/ERP APIs.',
        'Guide implementation engineers through UAT and go-live.'
      ],
      requirements: [
        '8–10 years in Salesforce ecosystem with specialized OMS delivery experience.',
        'Deep understanding of order lifecycle, inventory allocation, and Apex/Flow.',
        'Availability for a 6-month remote contract.'
      ]
    },
    {
      id: 'j8',
      title: 'Mid-Level Shopify Developer (Liquid, Javascript/CSS)',
      companyType: 'B2C • Product • Bootstrapped',
      location: 'Mumbai',
      experience: '2-4 yrs',
      workMode: 'Work from office',
      applyUrl: 'https://app.talentxo.com/s/012Oj',
      domain: 'Software & Technology',
      postedDate: '2026-11-22',
      summary:
        'Build fast, conversion-focused Shopify Plus storefronts, custom Liquid sections, and clean frontend interactions.',
      responsibilities: [
        'Develop responsive Shopify themes using Liquid, HTML5, CSS3, and modern JS.',
        'Optimize Core Web Vitals, checkout extensions, and third-party app scripts.',
        'Collaborate with UI designers and merchandising teams.'
      ],
      requirements: [
        '2–4 years of production Shopify theme and storefront engineering experience.',
        'Strong command of Liquid, vanilla JavaScript, and responsive CSS.',
        'Portfolio of live e-commerce stores shipped.'
      ]
    },
    {
      id: 'j9',
      title: 'Server Admin / DevOps Engineer',
      companyType: 'B2C • Product • Bootstrapped',
      location: 'Mumbai',
      experience: '3-5 yrs',
      workMode: 'Work from office',
      applyUrl: 'https://app.talentxo.com/s/012Ok',
      domain: 'DevOps & Infrastructure',
      postedDate: '2026-11-22',
      summary:
        'Maintain Linux/cloud production infrastructure, deployment pipelines, observability alerts, and backup reliability.',
      responsibilities: [
        'Manage Linux servers, reverse proxies, SSL certificates, and container runtimes.',
        'Automate CI/CD releases, log aggregation, and uptime monitoring.',
        'Execute security patching and disaster recovery drills.'
      ],
      requirements: [
        '3–5 years in Linux server administration and DevOps operations.',
        'Practical knowledge of Docker, Nginx, CI/CD, and cloud VMs.',
        'Detail-oriented troubleshooting and documentation habits.'
      ]
    },
    {
      id: 'j10',
      title: 'MIS Executive (Data management, PwD)',
      companyType: 'B2B2C • Product • Public',
      location: 'Pune, Maharashtra',
      experience: '0-3 yrs',
      workMode: 'Work from office',
      applyUrl: 'https://app.talentxo.com/s/012Ol',
      domain: 'Data & Analytics',
      postedDate: '2026-11-22',
      summary:
        'Prepare accurate daily/weekly operational MIS dashboards, reconcile datasets, and support business reporting (inclusive PwD role).',
      responsibilities: [
        'Compile, validate, and maintain structured operational trackers and MIS reports.',
        'Automate recurring spreadsheets and surface KPI variances to stakeholders.',
        'Ensure data hygiene and timely reporting cadences.'
      ],
      requirements: [
        '0–3 years in MIS reporting, data operations, or business analysis.',
        'Strong Excel / Google Sheets skills (pivot tables, lookups, formulas).',
        'High attention to accuracy and structured communication.'
      ]
    }
  ];
}

function renderFilters() {
  const sidebar = document.getElementById('filterSidebar');
  if (!sidebar) return;

  const domainCounts = {};
  const locationCounts = {};
  const expCounts = {};
  const modeCounts = {};

  allJobs.forEach((job) => {
    domainCounts[job.domain] = (domainCounts[job.domain] || 0) + 1;

    const jobLoc = normalizeLocation(job.location);
    LOCATIONS.forEach((loc) => {
      if (jobLoc.includes(normalizeLocation(loc)) || normalizeLocation(loc).includes(jobLoc)) {
        locationCounts[loc] = (locationCounts[loc] || 0) + 1;
      }
    });

    const minExp = parseMinExp(job.experience);
    EXP_RANGES.forEach((range) => {
      if (minExp >= range.min && minExp <= range.max) {
        expCounts[range.label] = (expCounts[range.label] || 0) + 1;
      }
    });

    const mode = detectWorkMode(job.workMode);
    modeCounts[mode] = (modeCounts[mode] || 0) + 1;
  });

  sidebar.innerHTML = `
    <div class="filter-header">
      <h3>Filter Roles</h3>
      <button type="button" class="clear-filters" onclick="clearAllFilters()">Clear all</button>
    </div>
    ${buildFilterGroup('Domain', 'domain', DOMAINS, domainCounts)}
    ${buildFilterGroup('Location', 'location', LOCATIONS, locationCounts)}
    ${buildFilterGroup('Experience', 'experience', EXP_RANGES.map((r) => r.label), expCounts)}
    ${buildFilterGroup('Work Mode', 'workMode', WORK_MODES, modeCounts)}
  `;
}

function buildFilterGroup(title, key, options, counts) {
  const optionsHtml = options
    .map((opt) => {
      const count = counts[opt] || 0;
      if (count === 0) return '';
      return `
      <div class="filter-option">
        <label>
          <input type="checkbox" data-filter="${key}" value="${escapeHtml(opt)}" onchange="onFilterChange()">
          <span>${escapeHtml(opt)}</span>
        </label>
        <span class="filter-count">${count}</span>
      </div>
    `;
    })
    .filter(Boolean)
    .join('');

  if (!optionsHtml) return '';

  return `
    <div class="filter-group">
      <div class="filter-group-title" onclick="toggleFilterGroup(this)" role="button" tabindex="0">
        ${escapeHtml(title)} <span class="chevron">▾</span>
      </div>
      <div class="filter-options">${optionsHtml}</div>
    </div>
  `;
}

function toggleFilterGroup(el) {
  const opts = el.nextElementSibling;
  const chevron = el.querySelector('.chevron');
  opts.classList.toggle('collapsed');
  chevron.classList.toggle('collapsed');
}

function onFilterChange() {
  activeFilters.domains = getCheckedValues('domain');
  activeFilters.locations = getCheckedValues('location');
  activeFilters.experience = getCheckedValues('experience');
  activeFilters.workMode = getCheckedValues('workMode');
  applyFilters();
}

function getCheckedValues(filterKey) {
  return Array.from(document.querySelectorAll(`input[data-filter="${filterKey}"]:checked`)).map(
    (cb) => cb.value
  );
}

function setupSearch() {
  const searchInput = document.getElementById('jobSearch');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      activeFilters.search = e.target.value.toLowerCase().trim();
      applyFilters();
    });
  }
}

function applyFilters() {
  let filtered = [...allJobs];

  if (activeFilters.search) {
    const q = activeFilters.search;
    filtered = filtered.filter(
      (job) =>
        (job.title || '').toLowerCase().includes(q) ||
        (job.domain || '').toLowerCase().includes(q) ||
        (job.location || '').toLowerCase().includes(q) ||
        (job.companyType || '').toLowerCase().includes(q)
    );
  }

  if (activeFilters.domains.length) {
    filtered = filtered.filter((job) => activeFilters.domains.includes(job.domain));
  }

  if (activeFilters.locations.length) {
    filtered = filtered.filter((job) => {
      const jobLoc = normalizeLocation(job.location);
      return activeFilters.locations.some(
        (loc) => jobLoc.includes(normalizeLocation(loc)) || normalizeLocation(loc).includes(jobLoc)
      );
    });
  }

  if (activeFilters.experience.length) {
    const selectedRanges = activeFilters.experience
      .map((label) => EXP_RANGES.find((r) => r.label === label))
      .filter(Boolean);
    filtered = filtered.filter((job) => {
      const minExp = parseMinExp(job.experience);
      return selectedRanges.some((range) => minExp >= range.min && minExp <= range.max);
    });
  }

  if (activeFilters.workMode.length) {
    filtered = filtered.filter((job) => {
      const mode = detectWorkMode(job.workMode);
      return activeFilters.workMode.includes(mode);
    });
  }

  renderJobs(filtered);
  renderActiveFilters();
  updateResultsCount(filtered.length);
}

function renderJobs(jobs) {
  const grid = document.getElementById('jobsGrid');
  if (!grid) return;

  if (jobs.length === 0) {
    grid.innerHTML = `
      <div class="no-jobs">
        <div class="no-jobs-icon">${SVG_ICONS.search}</div>
        <h3>No roles match your current filters</h3>
        <p>Try clearing one or more filters, or share your profile directly with <a href="mailto:careers@sproutwfs.com" style="color:var(--primary);font-weight:700;">careers@sproutwfs.com</a>.</p>
        <button type="button" class="button outline small" style="margin-top:16px;" onclick="clearAllFilters()">Reset All Filters</button>
      </div>
    `;
    return;
  }

  grid.innerHTML = jobs.map((job) => createJobCard(job, false)).join('');
}

function createJobCard(job, isFeatured = false) {
  const isRemote = (job.workMode || '').toLowerCase().includes('remote');
  const modeClass = isRemote ? 'remote' : '';
  const postedLabel = getDaysAgo(job.postedDate);
  const safeId = escapeHtml(job.id);

  const actionMarkup = isFeatured
    ? `<a href="jobs.html?job=${encodeURIComponent(job.id)}" class="job-apply-btn btn-animated">View &amp; Apply <span>→</span></a>`
    : `<div class="job-card-actions">
        <button type="button" class="job-detail-btn" onclick="openJobModal('${safeId}')">Details</button>
        <button type="button" class="job-apply-btn btn-animated" onclick="openJobModal('${safeId}', true)">Apply Now <span>→</span></button>
      </div>`;

  return `
    <article class="job-card">
      <div class="job-card-header">
        <div class="job-domain-badge">${escapeHtml(job.domain)}</div>
        <h3>${escapeHtml(job.title)}</h3>
        <div class="job-company">${escapeHtml(job.companyType)}</div>
      </div>
      <div class="job-meta">
        <span class="job-tag location">${SVG_ICONS.pin} ${escapeHtml(job.location)}</span>
        <span class="job-tag experience">${SVG_ICONS.clock} ${escapeHtml(job.experience)}</span>
        <span class="job-tag mode ${modeClass}">${isRemote ? SVG_ICONS.globe : SVG_ICONS.building} ${escapeHtml(job.workMode)}</span>
      </div>
      <div class="job-card-footer">
        <span class="job-date">${escapeHtml(postedLabel)}</span>
        ${actionMarkup}
      </div>
    </article>
  `;
}

function setupJobModal() {
  const modal = document.getElementById('jobModal');
  if (!modal) return;

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeJobModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('open')) {
      closeJobModal();
    }
  });

  const applyForm = document.getElementById('jobApplyForm');
  if (applyForm) {
    applyForm.addEventListener('submit', handleJobApplicationSubmit);
  }
}

function openJobModal(jobId, scrollToApply = false) {
  const modal = document.getElementById('jobModal');
  const job = allJobs.find((j) => j.id === jobId);
  if (!modal || !job) return;

  selectedJob = job;

  document.getElementById('modalJobDomain').textContent = job.domain || 'Open Role';
  document.getElementById('modalJobTitle').textContent = job.title || '';
  document.getElementById('modalJobMeta').textContent = `${job.companyType || ''} • ${job.location || ''} • ${job.experience || ''} • ${job.workMode || ''}`;
  document.getElementById('modalJobSummary').textContent =
    job.summary ||
    'Work closely with our partner hiring team to deliver high-impact outcomes across this domain.';

  const respList = document.getElementById('modalJobResponsibilities');
  const responsibilities = Array.isArray(job.responsibilities) && job.responsibilities.length
    ? job.responsibilities
    : [
        'Collaborate with engineering/business leads on key deliverables.',
        'Maintain clear communication and documentation across stakeholders.',
        'Contribute to continuous process and quality improvements.'
      ];
  respList.innerHTML = responsibilities.map((item) => `<li>${escapeHtml(item)}</li>`).join('');

  const reqList = document.getElementById('modalJobRequirements');
  const requirements = Array.isArray(job.requirements) && job.requirements.length
    ? job.requirements
    : [
        `${job.experience || 'Relevant'} hands-on experience in ${job.domain || 'the domain'}.`,
        `Available for ${job.workMode || 'assigned'} work model (${job.location || 'India'}).`,
        'Strong problem-solving skills and professional accountability.'
      ];
  reqList.innerHTML = requirements.map((item) => `<li>${escapeHtml(item)}</li>`).join('');

  const partnerLink = document.getElementById('modalPartnerApplyLink');
  if (partnerLink) {
    if (job.applyUrl) {
      partnerLink.href = job.applyUrl;
      partnerLink.style.display = 'inline-flex';
    } else {
      partnerLink.style.display = 'none';
    }
  }

  const appFeedback = document.getElementById('applyFeedback');
  if (appFeedback) {
    appFeedback.className = 'form-feedback';
    appFeedback.innerHTML = '';
  }

  modal.classList.add('open');
  document.body.style.overflow = 'hidden';

  if (scrollToApply) {
    setTimeout(() => {
      document.getElementById('jobApplySection')?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  }
}

function closeJobModal() {
  const modal = document.getElementById('jobModal');
  if (!modal) return;
  modal.classList.remove('open');
  document.body.style.overflow = '';
}

async function handleJobApplicationSubmit(e) {
  e.preventDefault();
  const form = e.target;
  if (!selectedJob || !form.reportValidity()) return;

  const feedback = document.getElementById('applyFeedback');
  if (feedback) {
    feedback.className = 'form-feedback';
    feedback.innerHTML = '';
  }

  const fullName = document.getElementById('appFullName')?.value.trim() || '';
  const email = document.getElementById('appEmail')?.value.trim() || '';
  const phone = document.getElementById('appPhone')?.value.trim() || '';
  const city = document.getElementById('appCity')?.value.trim() || '';
  const resumeLink = document.getElementById('appResumeLink')?.value.trim() || '';
  const coverNote = document.getElementById('appCoverNote')?.value.trim() || '';
  const resumeFileInput = document.getElementById('appResumeFile');
  const consent = document.getElementById('appPrivacyConsent');

  if (consent && !consent.checked) {
    showApplyFeedback(feedback, 'error', 'Please accept the candidate privacy notice before submitting.');
    consent.focus();
    return;
  }

  let selectedResumeMeta = 'Not attached locally';
  if (resumeFileInput && resumeFileInput.files && resumeFileInput.files[0]) {
    const file = resumeFileInput.files[0];
    const lowerName = file.name.toLowerCase();
    const validExt = ALLOWED_RESUME_EXTS.some((ext) => lowerName.endsWith(ext));
    if (!validExt) {
      showApplyFeedback(
        feedback,
        'error',
        'Invalid resume file format. Please select a PDF, DOC, or DOCX file (or provide a cloud link).'
      );
      return;
    }
    if (file.size > MAX_RESUME_BYTES) {
      showApplyFeedback(
        feedback,
        'error',
        'Resume file exceeds the 5 MB limit. Please upload a smaller PDF/DOCX or share a link.'
      );
      return;
    }
    selectedResumeMeta = `${file.name} (${Math.round(file.size / 1024)} KB)`;
  }

  // Duplicate application check
  let existingApps = [];
  try {
    existingApps = JSON.parse(localStorage.getItem(APPLICATIONS_STORAGE_KEY) || '[]');
  } catch (_) {
    existingApps = [];
  }

  const duplicate = existingApps.find(
    (a) =>
      a.jobId === selectedJob.id &&
      (a.email || '').toLowerCase() === email.toLowerCase()
  );
  if (duplicate) {
    showApplyFeedback(
      feedback,
      'error',
      `An application from ${escapeHtml(email)} for "${escapeHtml(selectedJob.title)}" was already recorded on ${escapeHtml(duplicate.date)}. For updates, write to hr@sproutwfs.com.`
    );
    return;
  }

  const btn = form.querySelector('button[type="submit"]');
  const origHtml = btn ? btn.innerHTML : '';
  if (btn) {
    btn.innerHTML = 'Submitting...';
    btn.disabled = true;
  }

  const formData = new FormData();
  formData.set('access_key', JOBS_ACCESS_KEY);
  formData.set('from_name', 'Sprout Workforce Solutions — Careers Portal');
  formData.set('subject', `Job Application: ${selectedJob.title} (${selectedJob.id})`);
  formData.set('job_id', selectedJob.id);
  formData.set('job_title', selectedJob.title);
  formData.set('job_location', selectedJob.location);
  formData.set('candidate_name', fullName);
  formData.set('email', email);
  formData.set('phone', phone);
  formData.set('current_city', city);
  formData.set('resume_link', resumeLink || 'Not provided');
  formData.set('resume_file_validated', selectedResumeMeta);
  formData.set('cover_note', coverNote || 'None');
  formData.set('routing_mailbox', 'careers@sproutwfs.com');

  try {
    let uploadedResumeToApi = false;
    if (JOBS_API_BASE && selectedJob.isApiBacked) {
      const apiApplyRes = await fetch(
        `${JOBS_API_BASE}/recruitment/public/jobs/${selectedJob.id}/apply`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            full_name: fullName,
            email,
            phone,
            current_city: city,
            resume_url: resumeLink || null,
            cover_note: coverNote || null
          })
        }
      );
      if (apiApplyRes.status === 409) {
        const dupJson = await apiApplyRes.json().catch(() => ({}));
        throw new Error(dupJson.detail || 'Duplicate application for this role.');
      }
      if (apiApplyRes.ok) {
        const createdApp = await apiApplyRes.json();
        if (resumeFileInput && resumeFileInput.files && resumeFileInput.files[0]) {
          const uploadData = new FormData();
          uploadData.append('file', resumeFileInput.files[0]);
          const uploadRes = await fetch(
            `${JOBS_API_BASE}/recruitment/public/applications/${createdApp.id}/resume`,
            { method: 'POST', body: uploadData }
          );
          if (uploadRes.ok) uploadedResumeToApi = true;
        }
      }
    }

    const response = await fetch(JOBS_WEB3FORMS_URL, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: formData
    });
    const payload = await response.json();
    if (!response.ok || !payload.success) {
      throw new Error(payload?.message || `HTTP ${response.status}`);
    }

    const appRecord = {
      id: 'app_' + Date.now(),
      jobId: selectedJob.id,
      jobTitle: selectedJob.title,
      name: fullName,
      email,
      phone,
      city,
      resumeLink,
      resumeFile: selectedResumeMeta,
      date: new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
    };
    existingApps.unshift(appRecord);
    try {
      localStorage.setItem(APPLICATIONS_STORAGE_KEY, JSON.stringify(existingApps));
    } catch (_) {
      // Non-fatal
    }

    const cvInstruction =
      !uploadedResumeToApi && resumeFileInput && resumeFileInput.files && resumeFileInput.files[0] && !resumeLink
        ? ` Please also send your CV file (${escapeHtml(selectedResumeMeta)}) to <a href="mailto:careers@sproutwfs.com?subject=${encodeURIComponent(`CV Attachment: ${selectedJob.title} - ${fullName}`)}" style="text-decoration:underline;color:inherit;">careers@sproutwfs.com</a> so our recruiters have the full PDF.`
        : '';

    showApplyFeedback(
      feedback,
      'success',
      `Application submitted for <strong>${escapeHtml(selectedJob.title)}</strong>! Candidate communications are handled by our HR team (hr@sproutwfs.com / careers@sproutwfs.com).${cvInstruction}`
    );
    if (typeof showToast === 'function') {
      showToast('Application submitted successfully.', 'success');
    }
    form.reset();
  } catch (err) {
    const mailtoHref = `mailto:careers@sproutwfs.com?subject=${encodeURIComponent(`Application: ${selectedJob.title} (${selectedJob.id})`)}&body=${encodeURIComponent(`Name: ${fullName}\nEmail: ${email}\nPhone: ${phone}\nCity: ${city}\nResume Link: ${resumeLink}\n\nNote:\n${coverNote}`)}`;
    showApplyFeedback(
      feedback,
      'error',
      `Could not confirm online submission (${escapeHtml(err.message)}). Please retry or email your resume directly to <a href="${mailtoHref}" style="text-decoration:underline;color:inherit;font-weight:700;">careers@sproutwfs.com</a>.`
    );
  } finally {
    if (btn) {
      btn.innerHTML = origHtml;
      btn.disabled = false;
    }
  }
}

function showApplyFeedback(el, type, html) {
  if (!el) return;
  el.className = `form-feedback show ${type}`;
  el.innerHTML = html;
}

function renderActiveFilters() {
  const container = document.getElementById('activeFilters');
  if (!container) return;

  const allActive = [
    ...activeFilters.domains.map((v) => ({ key: 'domain', value: v })),
    ...activeFilters.locations.map((v) => ({ key: 'location', value: v })),
    ...activeFilters.experience.map((v) => ({ key: 'experience', value: v })),
    ...activeFilters.workMode.map((v) => ({ key: 'workMode', value: v }))
  ];

  if (allActive.length === 0) {
    container.innerHTML = '';
    return;
  }

  container.innerHTML = allActive
    .map(
      (f) => `
    <span class="active-filter-tag">
      ${escapeHtml(f.value)}
      <span class="remove-filter" onclick="removeFilter('${escapeHtml(f.key)}', '${escapeHtml(f.value)}')" role="button" aria-label="Remove filter">&times;</span>
    </span>
  `
    )
    .join('');
}

function removeFilter(key, value) {
  const cb = document.querySelector(`input[data-filter="${key}"][value="${value}"]`);
  if (cb) {
    cb.checked = false;
    onFilterChange();
  }
}

function clearAllFilters() {
  document.querySelectorAll('.filter-option input:checked').forEach((cb) => {
    cb.checked = false;
  });
  const searchInput = document.getElementById('jobSearch');
  if (searchInput) searchInput.value = '';
  activeFilters = { domains: [], locations: [], experience: [], workMode: [], search: '' };
  applyFilters();
}

function updateResultsCount(count) {
  const el = document.getElementById('resultsCount');
  if (el) {
    el.innerHTML = `Showing <strong>${count}</strong> of <strong>${allJobs.length}</strong> active positions`;
  }
}

function normalizeLocation(loc) {
  return (loc || '')
    .toLowerCase()
    .replace(
      /,?\s*(maharashtra|karnataka|telangana|tamil nadu|haryana|uttar pradesh|west bengal|gujarat|delhi)/gi,
      ''
    )
    .trim();
}

function parseMinExp(expStr) {
  const match = (expStr || '').match(/(\d+)/);
  return match ? parseInt(match[1], 10) : 0;
}

function detectWorkMode(mode) {
  if (!mode) return 'Work from office';
  const m = mode.toLowerCase();
  if (m.includes('remote')) return 'Remote';
  if (m.includes('hybrid')) return 'Hybrid';
  return 'Work from office';
}

function getDaysAgo(dateStr) {
  if (!dateStr) return 'Active role';
  const parsed = new Date(dateStr).getTime();
  if (Number.isNaN(parsed)) return 'Active role';
  const diff = Math.max(0, Math.floor((Date.now() - parsed) / (1000 * 60 * 60 * 24)));
  if (diff === 0) return 'Posted today';
  if (diff === 1) return 'Posted yesterday';
  if (diff < 7) return `${diff} days ago`;
  if (diff < 30) return `${Math.floor(diff / 7)} week${Math.floor(diff / 7) > 1 ? 's' : ''} ago`;
  return `Listed ${dateStr}`;
}

function renderFeaturedJobs() {
  const container = document.getElementById('featuredJobs');
  if (!container) return;
  const featured = allJobs.slice(0, 6);
  container.innerHTML = featured.map((job) => createJobCard(job, true)).join('');
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
