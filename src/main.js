import './style.css'
import { createIcons, icons } from 'lucide'

const dataElement = document.querySelector('#cv-data')
const app = document.querySelector('#app')

if (!dataElement || !app) {
  throw new Error('Les données du CV ou le point de montage sont introuvables.')
}

const embeddedCv = JSON.parse(dataElement.textContent)
const draftStorageKey = 'umaima-cv-draft-v1'
const publishedStorageKey = 'umaima-cv-published-v1'

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function hasStringFields(value, fields) {
  return isRecord(value) && fields.every((field) => typeof value[field] === 'string')
}

function hasEntries(value, validateEntry) {
  return Array.isArray(value) && value.every(validateEntry)
}

function isSafePortraitSource(source) {
  if (typeof source !== 'string') return false
  if (/^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/]+={0,2}$/i.test(source)) {
    return source.length <= 2500000
  }

  try {
    const url = new URL(source, window.location.href)
    return url.origin === window.location.origin && !source.startsWith('//')
  } catch {
    return false
  }
}

function isValidCvData(value) {
  const identityFields = [
    'name', 'title', 'titleComplement', 'location', 'availability', 'intro',
    'portraitSrc', 'portraitAlt', 'summary', 'focus',
  ]
  const experienceFields = ['organization', 'location', 'role', 'period']
  const educationFields = ['qualification', 'institution', 'period']

  return isRecord(value)
    && hasStringFields(value.meta, Object.keys(embeddedCv.meta))
    && hasEntries(value.navigation, (item) => hasStringFields(item, ['label', 'target']))
    && value.navigation.length >= 2
    && value.navigation.every((item) => /^[a-z0-9_-]+$/i.test(item.target))
    && hasStringFields(value.identity, identityFields)
    && ['heroEyebrow', 'heroPositioning', 'heroIntroduction'].every(
      (field) => value.identity[field] === undefined || typeof value.identity[field] === 'string'
    )
    && isSafePortraitSource(value.identity.portraitSrc)
    && hasStringFields(value.sections, Object.keys(embeddedCv.sections))
    && hasEntries(value.experiences, (item) =>
      hasStringFields(item, experienceFields)
      && Array.isArray(item.details)
      && item.details.every((detail) => typeof detail === 'string'))
    && hasEntries(value.education, (item) =>
      hasStringFields(item, educationFields)
      && ['status', 'specialization'].every(
        (field) => item[field] === undefined || typeof item[field] === 'string'
      ))
    && hasEntries(value.skills, (item) =>
      hasStringFields(item, ['category'])
      && Array.isArray(item.items)
      && item.items.every((skill) => typeof skill === 'string'))
    && hasEntries(value.languages, (item) => hasStringFields(item, ['name', 'level']))
    && hasEntries(value.certifications, (item) => hasStringFields(item, ['name', 'detail']))
    && isRecord(value.projects)
    && hasEntries(value.projects.selected, (item) =>
      hasStringFields(item, ['name', 'period', 'location', 'description']))
    && hasStringFields(value.contact, ['invitation', 'actionLabel', 'closing'])
    && hasEntries(value.contact.items, (item) =>
      hasStringFields(item, ['label', 'value', 'href']))
    && hasEntries(value.metrics, (item) => hasStringFields(item, ['value', 'label']))
    && typeof value.footer === 'string'
}

const isAdminPreview = new URLSearchParams(window.location.search).get('cv-preview') === 'draft'
const storageKeys = isAdminPreview
  ? [draftStorageKey, publishedStorageKey]
  : [publishedStorageKey]
let cv = embeddedCv

try {
  for (const storageKey of storageKeys) {
    const storedCv = window.localStorage.getItem(storageKey)
    if (!storedCv) continue

    const candidate = JSON.parse(storedCv)
    if (!isValidCvData(candidate)) {
      throw new TypeError('Les données enregistrées ne correspondent pas au format du CV.')
    }

    cv = candidate
    break
  }
} catch (error) {
  console.error('Impossible de charger les données enregistrées du CV.', error)
}

const nameParts = cv.identity.name.trim().split(/\s+/)
const monogram = nameParts.map((part) => part[0]).join('')

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character])
}

function contactLink(item) {
  const href = item.href || ''
  const isLocalContact = /^(mailto:|tel:)[^\s]+$/i.test(href)
  const isLinkedInProfile = /^https:\/\/(?:www\.)?linkedin\.com\/in\/[\w-]+\/?$/i.test(href)
  const value = escapeHTML(item.value)

  if (!isLocalContact && !isLinkedInProfile) {
    return `<span class="contact-value">${value}</span>`
  }

  const externalAttributes = isLinkedInProfile
    ? ' target="_blank" rel="noopener noreferrer"'
    : ''
  const iconName = isLinkedInProfile ? 'network' : 'mail'

  return `<a class="contact-value" href="${escapeHTML(href)}"${externalAttributes}><i class="contact-icon" data-lucide="${iconName}" aria-hidden="true"></i><span>${value}</span></a>`
}

function sectionHeading(number, title, headingId, iconName, description = '') {
  return `
    <div class="section-heading">
      <span class="section-index" aria-hidden="true">${number}</span>
      <div>
        <div class="section-title-row">
          <i class="section-heading-icon" data-lucide="${iconName}" aria-hidden="true"></i>
          <h2 id="${escapeHTML(headingId)}">${escapeHTML(title)}</h2>
        </div>
        ${description ? `<p class="section-description">${escapeHTML(description)}</p>` : ''}
      </div>
    </div>
  `
}

const navigation = cv.navigation.map(({ label, target }) => `
  <a class="nav-link" href="#${escapeHTML(target)}">${escapeHTML(label)}</a>
`).join('')

const experiences = cv.experiences.map((experience, index) => `
  <article class="experience-row${index === 0 ? ' experience-row--featured' : ''}">
    <div class="experience-date">
      <span class="experience-number">${String(index + 1).padStart(2, '0')}</span>
      <span>${escapeHTML(experience.period)}</span>
    </div>
    <div class="experience-content">
      <div class="experience-heading">
        <div>
          <h3>${escapeHTML(experience.organization)}</h3>
          <p class="experience-role">${escapeHTML(experience.role)}</p>
        </div>
        <span class="experience-location">${escapeHTML(experience.location)}</span>
      </div>
      <ul class="detail-list">
        ${experience.details.map((detail) => `<li>${escapeHTML(detail)}</li>`).join('')}
      </ul>
    </div>
  </article>
`).join('')

const education = cv.education.map((item, index) => `
  <article class="education-card${item.status ? ' education-card--current' : ''}">
    <div class="education-topline">
      <span>${escapeHTML(item.period)}</span>
      ${item.status ? `<span class="education-status">${escapeHTML(item.status)}</span>` : ''}
    </div>
    <h3>${escapeHTML(item.qualification)}</h3>
    <p>${escapeHTML(item.institution)}</p>
    ${item.specialization ? `<p class="education-specialization">${escapeHTML(item.specialization)}</p>` : ''}
    ${index === 0 ? '<span class="education-marker" aria-hidden="true"></span>' : ''}
  </article>
`).join('')

const skills = cv.skills.map((group) => `
  <article class="skill-group">
    <h3>${escapeHTML(group.category)}</h3>
    <ul class="skill-group-list">
      ${group.items.map((skill) => `<li>${escapeHTML(skill)}</li>`).join('')}
    </ul>
  </article>
`).join('')

const languages = cv.languages.map((language) => `
  <li class="language-row">
    <span>${escapeHTML(language.name)}</span>
    <span>${escapeHTML(language.level)}</span>
  </li>
`).join('')

const certifications = cv.certifications.map((certification) => `
  <li class="certification-row">
    <span>${escapeHTML(certification.name)}</span>
    <span>${escapeHTML(certification.detail)}</span>
  </li>
`).join('')

const projects = cv.projects.selected.map((project) => `
  <article class="project-feature">
    <div class="project-feature-meta">
      <span class="project-period">${escapeHTML(project.period)}</span>
      <span>${escapeHTML(project.location)}</span>
    </div>
    <div class="project-feature-copy">
      <h3>${escapeHTML(project.name)}</h3>
      <p>${escapeHTML(project.description)}</p>
    </div>
    <span class="project-feature-number" aria-hidden="true">06</span>
  </article>
`).join('')

const metrics = cv.metrics.map((metric) => `
  <div class="profile-metric">
    <strong>${escapeHTML(metric.value)}</strong>
    <span>${escapeHTML(metric.label)}</span>
  </div>
`).join('')

const contacts = cv.contact.items.map((item) => `
  <li class="contact-row">
    <span class="contact-label">${escapeHTML(item.label)}</span>
    ${contactLink(item)}
  </li>
`).join('')

const heroContacts = cv.contact.items
  .filter((item) => item.href)
  .map((item) => `
    <span class="hero-contact-item">
      <span>${escapeHTML(item.label)}</span>
      ${contactLink(item)}
    </span>
  `).join('')

const printContacts = cv.contact.items.map((item) => `
  <li><span>${escapeHTML(item.label)}</span>${contactLink(item)}</li>
`).join('')

function printExperienceMarkup(experience) {
  return `
  <article class="print-experience">
    <div class="print-experience-date">${escapeHTML(experience.period)}</div>
    <div>
      <div class="print-experience-heading">
        <h3>${escapeHTML(experience.organization)}</h3>
        <span>${escapeHTML(experience.location)}</span>
      </div>
      <p class="print-experience-role">${escapeHTML(experience.role)}</p>
      <ul>${experience.details.map((detail) => `<li>${escapeHTML(detail)}</li>`).join('')}</ul>
    </div>
  </article>
  `
}

const experienceSplitIndex = Math.max(1, Math.ceil(cv.experiences.length / 2))
const printExperiences = cv.experiences
  .slice(0, experienceSplitIndex)
  .map(printExperienceMarkup)
  .join('')
const printExperienceContinuation = cv.experiences
  .slice(experienceSplitIndex)
  .map(printExperienceMarkup)
  .join('')

const printEducation = cv.education.map((item) => `
  <article class="print-education-item${item.status ? ' print-education-item--current' : ''}">
    <p class="print-education-period">${escapeHTML(item.period)}${item.status ? ` · ${escapeHTML(item.status)}` : ''}</p>
    <h3>${escapeHTML(item.qualification)}</h3>
    <p>${escapeHTML(item.institution)}</p>
    ${item.specialization ? `<p>${escapeHTML(item.specialization)}</p>` : ''}
  </article>
`).join('')

const printSkills = cv.skills.map((group) => `
  <article class="print-skill-group">
    <h3>${escapeHTML(group.category)}</h3>
    <ul>${group.items.map((skill) => `<li>${escapeHTML(skill)}</li>`).join('')}</ul>
  </article>
`).join('')

const emailContact = cv.contact.items.find((item) => item.href && item.href.startsWith('mailto:'))
const contactAction = emailContact
  ? `<a class="contact-action" href="${escapeHTML(emailContact.href)}"><i class="contact-action-icon" data-lucide="mail" aria-hidden="true"></i><span>${escapeHTML(cv.contact.actionLabel)}</span><span aria-hidden="true">↗</span></a>`
  : ''

const heroName = `
  <span>${escapeHTML(nameParts[0] || cv.identity.name)}</span>
  ${nameParts.length > 1 ? `<span class="hero-surname">${escapeHTML(nameParts.slice(1).map((part) => `${part.charAt(0)}${part.slice(1).toLowerCase()}`).join(' '))}</span>` : ''}
`

const heroEyebrow = cv.identity.heroEyebrow ?? 'COORDINATION ÉVÉNEMENTIELLE B2B · RELATIONS PARTENARIALES · PROJETS INTERNATIONAUX'
const heroPositioning = cv.identity.heroPositioning ?? 'Coordination événementielle B2B, relations partenariales et projets internationaux.'
const heroIntroduction = cv.identity.heroIntroduction ?? 'Étudiante en Master Stratégie et Management à l’International à l’Université Paris-Saclay, j’ai développé une expérience en coordination d’événements professionnels et en relations partenariales dans un environnement franco-indien.'

app.innerHTML = `
  <a class="skip-link" href="#contenu">${escapeHTML(cv.meta.skipLink)}</a>
  <span class="reading-progress" aria-hidden="true"></span>
  <nav class="site-nav" aria-label="${escapeHTML(cv.meta.navigationLabel)}">
    <div class="site-nav-inner mx-auto flex items-center justify-between">
      <a class="nav-mark" href="#accueil" aria-label="${escapeHTML(cv.identity.name)}">${escapeHTML(monogram)}<span>.</span></a>
      <div class="nav-links flex items-center">${navigation}</div>
      <button class="print-button print-trigger" type="button" aria-label="${escapeHTML(cv.meta.downloadLabel)}">
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
          <path d="M10 2.5v9m0 0 3.5-3.5M10 11.5 6.5 8M4 13v3.5h12V13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span>${escapeHTML(cv.meta.downloadLabel)}</span>
      </button>
    </div>
  </nav>

  <main id="contenu" class="screen-document">
    <header id="accueil" class="hero-section page-shell mx-auto">
      <div class="hero-copy">
        <p class="hero-overline">${escapeHTML(heroEyebrow)}</p>
        <h1 class="hero-name">${heroName}</h1>
        <p class="hero-positioning">${escapeHTML(heroPositioning)}</p>
        <p class="hero-intro">${escapeHTML(heroIntroduction)}</p>
        <figure class="hero-portrait">
          <img src="${escapeHTML(cv.identity.portraitSrc)}" alt="${escapeHTML(cv.identity.portraitAlt)}" />
        </figure>
        <div class="hero-details">
          <div class="hero-contacts" aria-label="${escapeHTML(cv.meta.headerContactsLabel)}">${heroContacts}</div>
          <div class="hero-meta">
            <span class="hero-availability"><span aria-hidden="true"></span>${escapeHTML(cv.identity.availability)}</span>
            <span class="hero-location">${escapeHTML(cv.identity.location)}</span>
          </div>
        </div>
        <div class="hero-actions">
          <a class="button button-primary" href="#experiences">${escapeHTML(cv.meta.experienceCta)}<span aria-hidden="true">↓</span></a>
          <button class="button button-secondary print-trigger" type="button">${escapeHTML(cv.meta.downloadLabel)}<span aria-hidden="true">↗</span></button>
        </div>
    </header>

    <section id="profil" class="content-section profile-section section-band section-band--white" aria-labelledby="titre-profil">
      <div class="section-inner">
        ${sectionHeading('01', cv.sections.profile, 'titre-profil', 'user-round')}
        <div class="profile-layout">
          <p class="profile-statement">${escapeHTML(cv.identity.summary)}</p>
          <aside class="profile-aside">
            <span class="aside-label">${escapeHTML(cv.navigation[1].label)}</span>
            <p>${escapeHTML(cv.identity.focus)}</p>
          </aside>
        </div>
        <div class="profile-metrics">${metrics}</div>
      </div>
    </section>

    <section id="experiences" class="content-section section-inner" aria-labelledby="titre-experiences">
      ${sectionHeading('02', cv.sections.experience, 'titre-experiences', 'briefcase-business')}
      <div class="experience-list">${experiences}</div>
    </section>

    <section id="formation" class="content-section section-band section-band--blue" aria-labelledby="titre-formation">
      <div class="section-inner">
        ${sectionHeading('03', cv.sections.education, 'titre-formation', 'graduation-cap')}
        <div class="education-grid">${education}</div>
      </div>
    </section>

    <section id="competences" class="content-section section-inner skills-section" aria-labelledby="titre-competences">
      ${sectionHeading('04', cv.sections.skills, 'titre-competences', 'wrench')}
      <div class="skills-grid">${skills}</div>
    </section>

    <section id="langues" class="content-section section-band section-band--white" aria-labelledby="titre-langues">
      <div class="section-inner">
        ${sectionHeading('05', cv.sections.languages, 'titre-langues', 'languages')}
        <div class="language-layout">
          <ul class="language-list">${languages}</ul>
          <div class="certifications">
            <h3 class="subsection-title">${escapeHTML(cv.sections.certifications)}</h3>
            <ul class="certification-list">${certifications}</ul>
          </div>
        </div>
      </div>
    </section>

    <section id="projets" class="content-section section-inner project-section" aria-labelledby="titre-projets">
      ${sectionHeading('06', cv.sections.projects, 'titre-projets', 'folder-kanban')}
      <div class="projects-list">${projects}</div>
    </section>

    <section id="contact" class="contact-section section-band section-band--warm" aria-labelledby="titre-contact">
      <div class="section-inner">
        ${sectionHeading('07', cv.sections.contact, 'titre-contact', 'mail')}
        <div class="contact-layout">
          <p class="contact-invitation">${escapeHTML(cv.contact.invitation)}</p>
          <ul class="contact-list">${contacts}</ul>
        </div>
        <div class="contact-footer">
          <p class="contact-closing">${escapeHTML(cv.contact.closing)}</p>
          <div class="contact-actions">
            ${contactAction}
            <button class="contact-print print-trigger" type="button">${escapeHTML(cv.meta.downloadLabel)}<span aria-hidden="true">↗</span></button>
          </div>
        </div>
      </div>
    </section>

    <footer class="page-footer section-inner">
      <span>${escapeHTML(cv.footer)}</span>
      <a href="#accueil">${escapeHTML(cv.identity.name)} <span aria-hidden="true">↑</span></a>
      <a href="./mentions-legales.html">Mentions légales</a>
    </footer>
  </main>

  <button class="back-to-top" type="button" aria-label="Retour en haut" title="Retour en haut">
    <i data-lucide="arrow-up" aria-hidden="true"></i>
  </button>

  <main class="print-document" aria-label="${escapeHTML(cv.meta.documentTitle)}">
    <article class="print-page print-page--first">
      <header class="print-header">
        <div class="print-identity">
          <p class="print-professional-title">${escapeHTML(cv.identity.title)} · ${escapeHTML(cv.identity.titleComplement)}</p>
          <h1>${escapeHTML(cv.identity.name)}</h1>
          <p class="print-tagline">${escapeHTML(cv.identity.intro)}</p>
          <p class="print-availability">${escapeHTML(cv.identity.availability)} · ${escapeHTML(cv.identity.location)}</p>
          <ul class="print-contact-list">${printContacts}</ul>
        </div>
        <img src="${escapeHTML(cv.identity.portraitSrc)}" alt="" />
      </header>
      <section class="print-section">
        <h2>01 <span>${escapeHTML(cv.sections.profile)}</span></h2>
        <p>${escapeHTML(cv.identity.summary)}</p>
        <p class="print-objective">${escapeHTML(cv.identity.focus)}</p>
        <div class="print-metrics">${cv.metrics.map((metric) => `<p><strong>${escapeHTML(metric.value)}</strong><span>${escapeHTML(metric.label)}</span></p>`).join('')}</div>
      </section>
      <section class="print-section print-experiences">
        <h2>02 <span>${escapeHTML(cv.sections.experience)}</span></h2>
        <div>${printExperiences}</div>
      </section>
      <section class="print-section print-education">
        <h2>03 <span>${escapeHTML(cv.sections.education)}</span></h2>
        <div class="print-education-grid">${printEducation}</div>
      </section>
      <footer class="print-page-footer"><span>${escapeHTML(cv.footer)}</span><span>01 / 02</span></footer>
    </article>

    <article class="print-page print-page--second">
      <header class="print-continuation-header">
        <span>${escapeHTML(cv.identity.name)}</span>
        <span>${escapeHTML(cv.sections.experience)}</span>
        <span>02 / 02</span>
      </header>
      ${printExperienceContinuation ? `
        <section class="print-section print-experience-continuation">
          <h2><span>${escapeHTML(cv.sections.experience)}</span></h2>
          <div>${printExperienceContinuation}</div>
        </section>
      ` : ''}
      <section class="print-section print-skills">
        <h2>04 <span>${escapeHTML(cv.sections.skills)}</span></h2>
        <div class="print-skills-grid">${printSkills}</div>
      </section>
      <section class="print-section print-languages">
        <h2>05 <span>${escapeHTML(cv.sections.languages)}</span></h2>
        <div class="print-language-grid">
          <ul>${cv.languages.map((language) => `<li><strong>${escapeHTML(language.name)}</strong><span>${escapeHTML(language.level)}</span></li>`).join('')}</ul>
          <div>
            <h3>${escapeHTML(cv.sections.certifications)}</h3>
            <ul>${certifications}</ul>
          </div>
        </div>
      </section>
      <section class="print-section print-project">
        <h2>06 <span>${escapeHTML(cv.sections.projects)}</span></h2>
        ${cv.projects.selected.map((project) => `
          <article>
            <div class="print-project-meta"><span>${escapeHTML(project.period)}</span><span>${escapeHTML(project.location)}</span></div>
            <h3>${escapeHTML(project.name)}</h3>
            <p>${escapeHTML(project.description)}</p>
          </article>
        `).join('')}
      </section>
      <section class="print-section print-contact">
        <h2>07 <span>${escapeHTML(cv.sections.contact)}</span></h2>
        <div class="print-contact-content">
          <p>${escapeHTML(cv.contact.invitation)}</p>
          <p>${escapeHTML(cv.contact.closing)}</p>
        </div>
      </section>
      <footer class="print-page-footer"><span>${escapeHTML(cv.footer)}</span><span>${escapeHTML(cv.identity.location)}</span></footer>
    </article>
  </main>

`

document.title = cv.meta.documentTitle

createIcons({
  icons,
  attrs: {
    'aria-hidden': 'true',
  },
})

document.querySelectorAll('.print-trigger').forEach((button) => {
  button.addEventListener('click', () => {
    window.print()
  })
})

const backToTopButton = document.querySelector('.back-to-top')

if (backToTopButton) {
  const updateBackToTopVisibility = () => {
    backToTopButton.classList.toggle('is-visible', window.scrollY > 400)
  }

  window.addEventListener('scroll', updateBackToTopVisibility, { passive: true })
  updateBackToTopVisibility()

  backToTopButton.addEventListener('click', () => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion.matches ? 'auto' : 'smooth',
    })
  })
}

const navLinks = [...document.querySelectorAll('.nav-link')]
const observedSections = navLinks
  .map((link) => document.querySelector(link.getAttribute('href')))
  .filter(Boolean)

if ('IntersectionObserver' in window) {
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return
      navLinks.forEach((link) => {
        const isCurrent = link.getAttribute('href') === `#${entry.target.id}`
        if (isCurrent) link.setAttribute('aria-current', 'location')
        else link.removeAttribute('aria-current')
      })
    })
  }, { rootMargin: '-35% 0px -55% 0px' })

  observedSections.forEach((section) => sectionObserver.observe(section))
}

async function initializeMotion() {
  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  )

  if (prefersReducedMotion.matches) return

  let animationContext

  try {
    const [{ gsap }, { ScrollTrigger }] = await Promise.all([
      import('gsap'),
      import('gsap/ScrollTrigger'),
    ])

    gsap.registerPlugin(ScrollTrigger)
    animationContext = gsap.context(() => {
      // 1. Subtle hero entrance: text and photograph
      gsap.fromTo(
        '.hero-copy, .hero-portrait',
        { autoAlpha: 0 },
        {
          autoAlpha: 1,
          duration: 0.45,
          ease: 'power1.out',
          stagger: 0.08,
        }
      )

      // 2. Subtle scroll reveals for major content blocks
      const revealTargets = gsap.utils.toArray(
        '.section-heading, .experience-row, .education-card, .skill-group, .project-feature'
      )

      revealTargets.forEach((element) => {
        gsap.fromTo(
          element,
          { autoAlpha: 0 },
          {
            autoAlpha: 1,
            duration: 0.35,
            ease: 'power1.out',
            immediateRender: false,
            scrollTrigger: {
              trigger: element,
              start: 'top 90%',
              once: true,
            },
          }
        )
      })

      ScrollTrigger.refresh()

    }, document.body)

  } catch (error) {
    if (animationContext) animationContext.revert()

    console.error(
      'Animation initialisation failed:',
      error
    )
  }
}

initializeMotion()

const readingProgress = document.querySelector('.reading-progress')

function updateReadingProgress() {
  if (!readingProgress) return
  const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight
  const progress = scrollableHeight > 0
    ? Math.min(100, Math.max(0, (window.scrollY / scrollableHeight) * 100))
    : 0
  readingProgress.style.transform = `scaleX(${progress / 100})`
}

updateReadingProgress()

let readingProgressFrame = 0

function scheduleReadingProgressUpdate() {
  if (readingProgressFrame) return

  readingProgressFrame = window.requestAnimationFrame(() => {
    readingProgressFrame = 0
    updateReadingProgress()
  })
}

window.addEventListener('scroll', scheduleReadingProgressUpdate, { passive: true })
window.addEventListener('resize', scheduleReadingProgressUpdate)
window.addEventListener('load', scheduleReadingProgressUpdate)
