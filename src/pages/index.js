import * as React from "react"
import { withPrefix } from "gatsby"
import Canvas3D from "../components/Canvas3D"
import {
  profile, services, experience, organizations, skills, strengths, projects, certificates,
} from "../data/content"
import { logos, lines } from "../data/icons"

const img = name => withPrefix(`/img/${name}`)
const nav = ["About", "Experience", "Skills", "Projects", "Certificates", "Contact"]
const certificateCount = certificates.reduce((n, g) => n + g.items.length, 0)

// 3D tilt + light glare that follows the mouse
const tilt = {
  onPointerMove(e) {
    if (e.pointerType !== "mouse") return
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    el.style.setProperty("--rx", `${(0.5 - y) * 10}deg`)
    el.style.setProperty("--ry", `${(x - 0.5) * 10}deg`)
    el.style.setProperty("--mx", `${x * 100}%`)
    el.style.setProperty("--my", `${y * 100}%`)
  },
  onPointerLeave(e) {
    e.currentTarget.style.removeProperty("--rx")
    e.currentTarget.style.removeProperty("--ry")
  },
}

const Section = ({ id, eyebrow, title, children }) => (
  <section id={id} className="section">
    <div className="wrap">
      <header className="heading reveal">
        <p className="eyebrow">{eyebrow}</p>
        <h2>{title}<span className="dot">.</span></h2>
      </header>
      {children}
    </div>
  </section>
)

const Points = ({ items }) =>
  items.length > 0 ? <ul className="points">{items.map(p => <li key={p}>{p}</li>)}</ul> : null

const Tags = ({ items }) => (
  <p className="tags">{items.map(t => <span key={t}>#{t.replace(/\s+/g, "")}</span>)}</p>
)

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

// Category tabs over a grid of floating 3D balls. The flat icon shows only without WebGL.
function SkillBalls() {
  const [tab, setTab] = React.useState(skills[0].group)
  const items = tab === "All" ? skills.flatMap(s => s.items) : skills.find(s => s.group === tab).items

  return (
    <>
      <div className="tabs" role="group" aria-label="Skill category">
        {[...skills.map(s => s.group), "All"].map(name => (
          <button type="button" key={name} aria-pressed={tab === name} onClick={() => setTab(name)}>{name}</button>
        ))}
      </div>
      <Canvas3D scene="balls" className="balls">
        <ul>
          {items.map(item => (
            <li key={item}>
              <span className="ball" data-ball={item} aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  {logos[item]
                    ? <path d={logos[item].path} fill={logos[item].color} />
                    : <path d={lines[item]} fill="none" stroke="#04694f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
                </svg>
              </span>
              {item}
            </li>
          ))}
        </ul>
      </Canvas3D>
    </>
  )
}

// Project screenshots that swing in 3D and cycle when there is more than one.
function Slides({ images, order }) {
  const [index, setIndex] = React.useState(0)

  React.useEffect(() => {
    if (images.length < 2 || reducedMotion()) return
    const timer = setInterval(() => setIndex(i => (i + 1) % images.length), 2600 + (order % 3) * 400)
    return () => clearInterval(timer)
  }, [images, order])

  return (
    <>
      <span className="slides" style={{ "--delay": `${order * -0.9}s` }}>
        {images.map((name, i) => <img key={name} src={img(name)} alt="" loading="lazy" className={i === index ? "on" : ""} />)}
      </span>
      {images.length > 1 && (
        <span className="dots" aria-hidden="true">
          {images.map((name, i) => <i key={name} className={i === index ? "on" : ""} />)}
        </span>
      )}
    </>
  )
}

// Rotating 3D ring of photos, used when there are enough to close the circle.
function Carousel({ photos, title, onOpen }) {
  const [turn, setTurn] = React.useState(0)
  const [paused, setPaused] = React.useState(false)
  const count = photos.length
  const front = ((turn % count) + count) % count

  React.useEffect(() => {
    if (paused || reducedMotion()) return
    const timer = setInterval(() => setTurn(t => t + 1), 3000)
    return () => clearInterval(timer)
  }, [paused])

  return (
    <div
      className="carousel"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="stage">
        <div className="orbit" style={{ "--turn": turn, "--step": `${360 / count}deg`, "--depth": 0.5 / Math.tan(Math.PI / count) }}>
          {photos.map((photo, i) => (
            <button
              type="button"
              key={photo}
              style={{ "--i": i }}
              tabIndex={i === front ? 0 : -1}
              aria-hidden={i !== front}
              onClick={() => (i === front ? onOpen({ title, images: [photo] }) : setTurn(turn + i - front))}
            >
              <img src={img(photo)} alt={`${title}, ${i + 1} of ${count}`} loading="lazy" />
            </button>
          ))}
        </div>
      </div>
      <div className="controls">
        <button type="button" onClick={() => setTurn(turn - 1)} aria-label="Previous photo">←</button>
        <span>{front + 1} / {count}</span>
        <button type="button" onClick={() => setTurn(turn + 1)} aria-label="Next photo">→</button>
      </div>
    </div>
  )
}

// Fanned, tilted photo cards that face the viewer on hover.
function Gallery({ photos, title, onOpen }) {
  if (photos.length > 4) return <Carousel photos={photos} title={title} onOpen={onOpen} />
  return (
    <div className="fan">
      {photos.map((photo, i) => (
        <button
          type="button"
          key={photo}
          style={{ "--turn": i - (photos.length - 1) / 2 }}
          onClick={() => onOpen({ title, images: [photo] })}
        >
          <img src={img(photo)} alt={`${title}, ${i + 1} of ${photos.length}`} loading="lazy" />
        </button>
      ))}
    </div>
  )
}

// The profile photo as a playing "video tape": 3D blocks, scan lines and a player bar.
function VideoPortrait() {
  const [playing, setPlaying] = React.useState(true)
  const [seconds, setSeconds] = React.useState(0)

  React.useEffect(() => {
    if (!playing || reducedMotion()) return
    const timer = setInterval(() => setSeconds(s => s + 1), 1000)
    return () => clearInterval(timer)
  }, [playing])

  return (
    <figure className={playing ? "video" : "video paused"}>
      <Canvas3D scene="portrait" className="video-screen" data-src={img("portrait.jpg")} data-paused={!playing}>
        <img src={img("portrait.jpg")} alt={`Portrait of ${profile.name}`} />
      </Canvas3D>
      <div className="crt" aria-hidden="true" />
      <span className="osd rec" aria-hidden="true">● REC</span>
      <span className="osd mode" aria-hidden="true">{playing ? "PLAY ▶" : "PAUSE ❚❚"}</span>
      <figcaption className="osd who">{profile.name}<small>// AI &amp; Machine Learning</small></figcaption>
      <div className="player">
        <button type="button" onClick={() => setPlaying(!playing)} aria-label={playing ? "Pause animation" : "Play animation"}>
          {playing ? "❚❚" : "▶"}
        </button>
        <span className="track" aria-hidden="true"><i /></span>
        <span className="clock" aria-hidden="true">{new Date(seconds * 1000).toISOString().slice(11, 19)}</span>
      </div>
    </figure>
  )
}

function Navbar() {
  const [open, setOpen] = React.useState(false)
  const [active, setActive] = React.useState("")
  const [scrolled, setScrolled] = React.useState(false)

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    const spy = new IntersectionObserver(
      entries => entries.forEach(e => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" }
    )
    nav.forEach(n => spy.observe(document.getElementById(n.toLowerCase())))
    return () => {
      window.removeEventListener("scroll", onScroll)
      spy.disconnect()
    }
  }, [])

  return (
    <header className={`topbar${scrolled || open ? " solid" : ""}`}>
      <a href="#top" className="logo"><b>DK</b><span>{profile.name}</span></a>
      <button type="button" className="burger" aria-expanded={open} aria-controls="menu" aria-label="Menu" onClick={() => setOpen(!open)}>
        {open ? "✕" : "☰"}
      </button>
      <nav id="menu" aria-label="Main" className={open ? "open" : ""}>
        {nav.map(n => {
          const id = n.toLowerCase()
          return (
            <a key={n} href={`#${id}`} aria-current={active === id ? "true" : undefined} onClick={() => setOpen(false)}>{n}</a>
          )
        })}
      </nav>
    </header>
  )
}

function ContactForm() {
  // shortcut: opens the visitor's email app; add a form service if messages must send from the page.
  const send = e => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const subject = encodeURIComponent(`Portfolio message from ${f.get("name")}`)
    const body = encodeURIComponent(`${f.get("message")}\n\n${f.get("name")} (${f.get("email")})`)
    window.location.href = `mailto:${profile.email}?subject=${subject}&body=${body}`
  }
  return (
    <form onSubmit={send}>
      <label>Your name<input name="name" required maxLength={100} autoComplete="name" /></label>
      <label>Your email<input name="email" type="email" required maxLength={100} autoComplete="email" /></label>
      <label>Your message<textarea name="message" rows={5} required maxLength={1000} /></label>
      <button type="submit" className="btn primary">Open in email app</button>
    </form>
  )
}

export default function Home() {
  const dialog = React.useRef(null)
  const [detail, setDetail] = React.useState(null)

  const open = item => {
    setDetail(item)
    dialog.current.showModal()
  }
  const close = () => dialog.current.close()

  // Backdrop click closes; keyboard users already have native Esc and the close button.
  React.useEffect(() => {
    const el = dialog.current
    const onClick = e => e.target === el && el.close()
    el.addEventListener("click", onClick)
    return () => el.removeEventListener("click", onClick)
  }, [])

  const [first, last] = profile.name.split(" ")

  return (
    <>
      <Canvas3D scene="stars" className="starfield" />
      <div className="aurora" aria-hidden="true" />
      <Navbar />

      <main id="top">
        <div className="hero wrap">
          <div className="rail" aria-hidden="true" />
          <div className="intro">
            <p className="badge">AI · Machine Learning · Software</p>
            <h1>Hi, I’m <span className="gradient">{first}</span><br />{last}</h1>
            <p className="lead">{profile.role}</p>
            <p className="tagline">“{profile.tagline}”</p>
            <div className="actions">
              <a className="btn primary" href="#projects">View my work</a>
              <a className="btn" href="#contact">Contact me</a>
            </div>
            <dl className="stats">
              <div><dt>Projects</dt><dd>{projects.length}</dd></div>
              <div><dt>Certificates</dt><dd>{certificateCount}</dd></div>
              <div><dt>Work roles</dt><dd>{experience.length}</dd></div>
            </dl>
          </div>
          <Canvas3D scene="core" className="core-view" label="Rotating 3D AI core: Artificial Intelligence, Machine Learning, Deep Learning, Generative AI. Drag to turn it." />
          <a href="#about" className="mouse" aria-label="Scroll to About"><i /></a>
        </div>

        <Section id="about" eyebrow="Introduction" title="Overview">
          <div className="about reveal">
            <VideoPortrait />
            <div>{profile.about.map(p => <p key={p}>{p}</p>)}</div>
          </div>
          <div className="grid services">
            {services.map(([icon, title, text]) => (
              <article className="ring tilt reveal" key={title} {...tilt}>
                <div>
                  <span className="icon" aria-hidden="true">{icon}</span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </article>
            ))}
          </div>
        </Section>

        <Section id="experience" eyebrow="What I have done so far" title="Work Experience">
          <ol className="timeline">
            {experience.map((e, i) => (
              <li key={e.role}>
                <span className="node" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                <article className="card reveal">
                  <h3>{e.role}</h3>
                  <p className="company">{e.company}</p>
                  <Points items={e.points} />
                  <Gallery photos={e.photos} title={e.company} onOpen={open} />
                </article>
              </li>
            ))}
          </ol>
          <header className="heading reveal">
            <p className="eyebrow">HMIF — Himpunan Mahasiswa Informatika</p>
            <h2>Organization<span className="dot">.</span></h2>
          </header>
          <div className="grid two">
            {organizations.map(o => (
              <article className="card org reveal" key={o.role}>
                <h3>{o.role}</h3>
                <Points items={o.points} />
                <Gallery photos={o.photos} title={o.role} onOpen={open} />
              </article>
            ))}
          </div>
        </Section>

        <Section id="skills" eyebrow="My toolbox" title="Skills">
          <SkillBalls />
          <div className="grid four">
            {strengths.map(([name, text]) => (
              <article className="card tilt reveal" key={name} {...tilt}>
                <h3>{name}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </Section>

        <Section id="projects" eyebrow="My work" title="Projects">
          <div className="grid projects">
            {projects.map((p, order) => (
              <article className="project tilt reveal" key={p.title} {...tilt}>
                <button type="button" className="shot" onClick={() => open(p)} aria-label={`Details: ${p.title}`}>
                  <Slides images={p.images} order={order} />
                </button>
                <h3>{p.title}</h3>
                <p className="clamp">{p.text}</p>
                <Tags items={p.tags} />
                <button type="button" className="more" onClick={() => open(p)}>Read more →</button>
              </article>
            ))}
          </div>
        </Section>

        <Section id="certificates" eyebrow="Recognition" title="Certificates">
          {certificates.map(group => (
            <div key={group.group}>
              <h3 className="group">{group.group}</h3>
              <div className="gallery">
                {group.items.map(c => (
                  <figure key={c.title} className="reveal">
                    <button type="button" className="thumb tilt" {...tilt} onClick={() => open(c)} aria-label={`Enlarge ${c.title}`}>
                      <img src={img(c.images[0])} alt="" loading="lazy" />
                    </button>
                    <figcaption>{c.title}</figcaption>
                  </figure>
                ))}
              </div>
            </div>
          ))}
        </Section>

        <Section id="contact" eyebrow="Get in touch" title="Contact">
          <p className="lead">I hope this portfolio can serve as the starting point for a fruitful collaboration in the future.</p>
          <div className="contact">
            <div className="card">
              <ContactForm />
              <p className="links">
                <a href={`mailto:${profile.email}`}>{profile.email}</a>
                <a href={profile.whatsapp} target="_blank" rel="noreferrer">WhatsApp {profile.phone}</a>
                <a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
                <a href={profile.github} target="_blank" rel="noreferrer">GitHub</a>
              </p>
            </div>
            <Canvas3D scene="robot" className="globe" label="3D AI robot. It looks toward your pointer; drag to turn it." />
          </div>
        </Section>
      </main>

      <footer>
        <span>© {new Date().getFullYear()} {profile.name}</span>
        <a href="#top">Back to top ↑</a>
      </footer>

      <dialog ref={dialog} className="detail" aria-label={detail?.title}>
        {detail && (
          <div>
            <button type="button" className="close" onClick={close} aria-label="Close">✕</button>
            <div className={detail.images.length > 1 ? "shots many" : "shots"}>
              {detail.images.map(name => <img key={name} src={img(name)} alt={detail.title} />)}
            </div>
            <h3>{detail.title}</h3>
            {detail.tags && <Tags items={detail.tags} />}
            {detail.text && <p>{detail.text}</p>}
          </div>
        )}
      </dialog>
    </>
  )
}

export const Head = () => (
  <>
    <title>{`${profile.name} — Portfolio`}</title>
    <meta name="description" content={`${profile.name}: ${profile.role}.`} />
    <meta name="theme-color" content="#04100f" />
    <link
      rel="stylesheet"
      href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&family=Sora:wght@600;700;800&display=swap"
    />
  </>
)
