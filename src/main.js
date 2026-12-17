import './style.css'

const dataElement = document.querySelector('#cv-data')
const app = document.querySelector('#app')

if (!dataElement || !app) {
  throw new Error('Les données du CV ou le point de montage sont introuvables.')
}

const cv = JSON.parse(dataElement.textContent)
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

  return `<a class="contact-value" href="${escapeHTML(href)}"${externalAttributes}>${value}</a>`
}

function sectionHeading(number, title, headingId, description = '') {
  return `
    <div class="section-heading reveal-target">
      <span class="section-index" aria-hidden="true">${number}</span>
      <div>
        <h2 id="${escapeHTML(headingId)}">${escapeHTML(title)}</h2>
        ${description ? `<p class="section-description">${escapeHTML(description)}</p>` : ''}
      </div>
    </div>
  `
}

const navigation = cv.navigation.map(({ label, target }) => `
  <a class="nav-link" href="#${escapeHTML(target)}">${escapeHTML(label)}</a>
`).join('')

const experiences = cv.experiences.map((experience, index) => `
  <article class="experience-row reveal-target${index === 0 ? ' experience-row--featured' : ''}">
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
  <article class="education-card reveal-target${item.status ? ' education-card--current' : ''}">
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
  <article class="skill-group reveal-target">
    <h3>${escapeHTML(group.category)}</h3>
    <ul class="skill-group-list">
      ${group.items.map((skill) => `<li>${escapeHTML(skill)}</li>`).join('')}
    </ul>
  </article>
`).join('')

const languages = cv.languages.map((language) => `
  <li class="language-row reveal-target">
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
  <article class="project-feature reveal-target">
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
  ? `<a class="contact-action" href="${escapeHTML(emailContact.href)}">${escapeHTML(cv.contact.actionLabel)}<span aria-hidden="true">↗</span></a>`
  : ''

const heroName = `
  <span>${escapeHTML(nameParts[0] || cv.identity.name)}</span>
  ${nameParts.length > 1 ? `<span class="hero-surname">${escapeHTML(nameParts.slice(1).map((part) => `${part.charAt(0)}${part.slice(1).toLowerCase()}`).join(' '))}</span>` : ''}
`

const heroEyebrow = 'COORDINATION ÉVÉNEMENTIELLE B2B · RELATIONS PARTENARIALES · PROJETS INTERNATIONAUX'
const heroPositioning = 'Coordination événementielle B2B, relations partenariales et projets internationaux.'
const heroIntroduction = 'Étudiante en Master Stratégie et Management à l’International à l’Université Paris-Saclay, j’ai développé une expérience en coordination d’événements professionnels et en relations partenariales dans un environnement franco-indien.'

app.innerHTML = `
  <a class="skip-link" href="#contenu">${escapeHTML(cv.meta.skipLink)}</a>
  <nav class="site-nav" aria-label="${escapeHTML(cv.meta.navigationLabel)}">
    <span class="reading-progress" aria-hidden="true"></span>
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
        ${sectionHeading('01', cv.sections.profile, 'titre-profil')}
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
      ${sectionHeading('02', cv.sections.experience, 'titre-experiences')}
      <div class="experience-list">${experiences}</div>
    </section>

    <section id="formation" class="content-section section-band section-band--blue" aria-labelledby="titre-formation">
      <div class="section-inner">
        ${sectionHeading('03', cv.sections.education, 'titre-formation')}
        <div class="education-grid">${education}</div>
      </div>
    </section>

    <section id="competences" class="content-section section-inner skills-section" aria-labelledby="titre-competences">
      ${sectionHeading('04', cv.sections.skills, 'titre-competences')}
      <div class="skills-grid">${skills}</div>
    </section>

    <section id="langues" class="content-section section-band section-band--white" aria-labelledby="titre-langues">
      <div class="section-inner">
        ${sectionHeading('05', cv.sections.languages, 'titre-langues')}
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
      ${sectionHeading('06', cv.sections.projects, 'titre-projets')}
      <div class="projects-list">${projects}</div>
    </section>

    <section id="contact" class="contact-section section-band section-band--warm" aria-labelledby="titre-contact">
      <div class="section-inner">
        ${sectionHeading('07', cv.sections.contact, 'titre-contact')}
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
    </footer>
  </main>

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

document.querySelectorAll('.print-trigger').forEach((button) => {
  button.addEventListener('click', () => {
    window.print()
  })
})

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
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  let animationTargets = []
  let animationContext

  try {
    const [gsapModule, scrollTriggerModule] = await Promise.all([
      import('gsap'),
      import('gsap/ScrollTrigger'),
    ])
    const { gsap } = gsapModule
    const { ScrollTrigger } = scrollTriggerModule
    animationTargets = gsap.utils.toArray(
      '.hero-name, .hero-positioning, .hero-intro, .hero-portrait, .hero-details > *, .hero-actions .button, .section-heading, #profil .profile-layout > *, #profil .profile-metrics > *, .experience-row, .education-card, .skill-group, .language-row, .certification-row, .project-feature, #contact .contact-layout > *, #contact .contact-footer > *'
    )

    gsap.registerPlugin(ScrollTrigger)
    animationContext = gsap.context(() => {
      gsap.timeline({ defaults: { ease: 'power2.out' } })
        .fromTo('.hero-name', { autoAlpha: 0, y: 18 }, {
          autoAlpha: 1,
          y: 0,
          duration: 0.52,
          immediateRender: false,
        })
        .fromTo('.hero-positioning, .hero-intro', { autoAlpha: 0, y: 10 }, {
          autoAlpha: 1,
          y: 0,
          duration: 0.42,
          stagger: 0.08,
          immediateRender: false,
        }, '-=0.2')
        .fromTo('.hero-portrait', { autoAlpha: 0, scale: 0.985 }, {
          autoAlpha: 1,
          scale: 1,
          duration: 0.58,
          immediateRender: false,
        }, '-=0.18')
        .fromTo('.hero-details > *, .hero-actions .button', { autoAlpha: 0, y: 8 }, {
          autoAlpha: 1,
          y: 0,
          duration: 0.35,
          stagger: 0.055,
          immediateRender: false,
        }, '-=0.2')

      function revealEach(selector, staggerStep = 0.05) {
        gsap.utils.toArray(selector).forEach((target, index) => {
          gsap.fromTo(target, { autoAlpha: 0, y: 12 }, {
            autoAlpha: 1,
            y: 0,
            duration: 0.5,
            delay: Math.min(index * staggerStep, 0.18),
            ease: 'power2.out',
            immediateRender: false,
            onComplete: () => {
              target.style.removeProperty('opacity')
              target.style.removeProperty('visibility')
              target.style.removeProperty('transform')
            },
            scrollTrigger: {
              trigger: target,
              start: 'top 88%',
              once: true,
            },
          })
        })
      }

      revealEach('.section-heading')
      revealEach('#profil .profile-layout > *, #profil .profile-metrics > *')
      revealEach('.experience-row', 0.07)
      revealEach('.education-card', 0.07)
      revealEach('.skill-group', 0.07)
      revealEach('#langues .language-row, #langues .certification-row')
      revealEach('.project-feature')
      revealEach('#contact .contact-layout > *, #contact .contact-footer > *')
    }, document.body)

    ScrollTrigger.refresh()
  } catch (error) {
    if (animationContext) animationContext.revert()
    animationTargets.forEach((target) => {
      target.style.removeProperty('opacity')
      target.style.removeProperty('visibility')
      target.style.removeProperty('transform')
    })
    console.error('Les animations du site n’ont pas pu être initialisées.', error)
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
window.addEventListener('scroll', updateReadingProgress, { passive: true })
window.addEventListener('resize', updateReadingProgress)
