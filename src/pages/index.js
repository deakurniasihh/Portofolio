import * as React from "react"
import { withPrefix } from "gatsby"
import Canvas3D from "../components/Canvas3D"
import {
  profile, services, experience, organizations, skills, strengths, projects, certificates,
} from "../data/content"
import { logos, lines } from "../data/icons"

const img = name => withPrefix(`/img/${name}`)
const video = name => withPrefix(`/video/${name}`)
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
        <p className="eyebrow"><span>[{String(nav.findIndex(n => n.toLowerCase() === id) + 1).padStart(2, "0")}]</span>{eyebrow}</p>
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
                    : <path d={lines[item]} fill="none" stroke="#4f5d24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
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

// Muted demo clip: plays while it is on screen, pauses when scrolled away.
function Clip({ name, poster }) {
  const ref = React.useRef(null)

  React.useEffect(() => {
    const clip = ref.current
    clip.muted = true
    if (reducedMotion()) return
    const watch = new IntersectionObserver(([e]) => (e.isIntersecting ? clip.play().catch(() => {}) : clip.pause()), { threshold: 0.4 })
    watch.observe(clip)
    return () => watch.disconnect()
  }, [])

  return <video ref={ref} src={video(name)} poster={poster} muted loop playsInline preload="none" />
}

// A device mockup image with its content (a demo video) laid over the screen area.
function Device({ project, children }) {
  const [left, top, width, height] = project.screen
  return (
    <span className="device">
      <img src={img(project.images[0])} alt="" loading="lazy" />
      <span className="screen" style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` }}>{children}</span>
    </span>
  )
}

// A project's demo video, or all of its screenshots side by side in one frame.
function Slides({ project }) {
  const { images } = project
  const cols = Math.min(images.length, 3)
  if (project.screen) return <Device project={project}><Clip name={project.video} /></Device>
  if (project.video) return <Clip name={project.video} poster={img(images[0])} />
  return (
    <span className="slides" style={{ "--cols": cols, "--rows": Math.ceil(images.length / cols) }}>
      {images.map(name => <img key={name} src={img(name)} alt="" loading="lazy" />)}
    </span>
  )
}

// Photo cards in a straight row.
function Gallery({ photos, title, onOpen }) {
  return (
    <div className={photos.length > 4 ? "fan many" : "fan"} style={{ "--cols": photos.length === 4 ? 2 : Math.min(photos.length, 3) }}>
      {photos.map((photo, i) => (
        <button
          type="button"
          key={photo}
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
      <figcaption className="osd who">{profile.name}<small>{"// AI & Machine Learning"}</small></figcaption>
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

function ThemeToggle() {
  const [light, setLight] = React.useState(false)

  // gatsby-ssr.js has already set the theme on <html> before first paint.
  React.useEffect(() => setLight(document.documentElement.dataset.theme === "light"), [])

  const toggle = e => {
    const theme = light ? "dark" : "light"
    const apply = () => {
      document.documentElement.dataset.theme = theme
      setLight(!light)
    }
    try {
      localStorage.setItem("theme", theme)
    } catch {
      // storage blocked: the choice lasts until reload
    }
    if (!document.startViewTransition || reducedMotion()) return apply()
    // the new theme grows as a circle out of the button
    const root = document.documentElement.style
    root.setProperty("--vx", `${e.clientX}px`)
    root.setProperty("--vy", `${e.clientY}px`)
    document.startViewTransition(apply)
  }

  return (
    <button type="button" className="theme" onClick={toggle} aria-label={light ? "Switch to dark mode" : "Switch to light mode"}>
      <span aria-hidden="true">{light ? "☾" : "☀"}</span>
    </button>
  )
}

// A ring that trails the mouse and swells over anything clickable. Mouse only; the real cursor stays.
function Cursor() {
  const ref = React.useRef(null)

  React.useEffect(() => {
    if (reducedMotion() || !window.matchMedia("(pointer: fine)").matches) return
    const el = ref.current
    let x = -100, y = -100, cx = x, cy = y, frame
    const move = e => {
      x = e.clientX
      y = e.clientY
      el.classList.add("on")
      el.classList.toggle("hot", !!e.target.closest("a, button, input, textarea, .core-view, .globe"))
    }
    const hide = () => el.classList.remove("on")
    const loop = () => {
      cx += (x - cx) * 0.2
      cy += (y - cy) * 0.2
      el.style.transform = `translate(${cx}px, ${cy}px)`
      frame = requestAnimationFrame(loop)
    }
    window.addEventListener("pointermove", move, { passive: true })
    document.documentElement.addEventListener("pointerleave", hide)
    loop()
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("pointermove", move)
      document.documentElement.removeEventListener("pointerleave", hide)
    }
  }, [])

  return <div ref={ref} className="cursor" aria-hidden="true" />
}

// Dea's local time, ticking once a minute; the server render shows a placeholder.
function LocalTime() {
  const [now, setNow] = React.useState("--:--")

  React.useEffect(() => {
    const format = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" })
    const tick = () => setNow(format.format(new Date()))
    tick()
    const timer = setInterval(tick, 30000)
    return () => clearInterval(timer)
  }, [])

  return <span className="live"><i aria-hidden="true" />Local time {now} WIB · GMT+7</span>
}

const tickerItems = skills.flatMap(s => s.items)

const contacts = [
  ["Email", profile.email, `mailto:${profile.email}`, "M4 6h16v12H4z M4 7l8 6 8-6"],
  ["WhatsApp", profile.phone, profile.whatsapp, "M4 20l1.3-4A8 8 0 1 1 8 18.7z M9 9c0 3.5 2.500 6 6 6l1-1.500-2-1-1 .800c-1-.400-1.900-1.300-2.300-2.300l.800-1-1-2z"],
  ["LinkedIn", "View profile", profile.linkedin, "M6 10v8 M6 6v.100 M11 18v-8 M11 13c0-4 7-4 7 0v5"],
  ["GitHub", "View code", profile.github, "M9 7l-5 5 5 5 M15 7l5 5-5 5"],
]

function Navbar() {
  const [open, setOpen] = React.useState(false)
  const [active, setActive] = React.useState("")
  const [scrolled, setScrolled] = React.useState(false)

  React.useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 20)
      if (window.scrollY < window.innerHeight / 2) setActive("")
    }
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
      <ThemeToggle />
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
      <div className="progress" aria-hidden="true" />
      <Cursor />
      <Canvas3D scene="stars" className="starfield" />
      <div className="aurora" aria-hidden="true" />
      <Navbar />

      <main id="top">
        <div className="hero wrap">
          <div className="rail" aria-hidden="true" />
          <div className="intro">
            <p className="badge">AI · Machine Learning · Software</p>
            <h1>
              <span className="line"><span>Hi, I’m <em>{first}</em></span></span>{" "}
              <span className="line"><span>{last}</span></span>
            </h1>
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
          <div className="hud">
            <Canvas3D scene="core" className="core-view" label="Rotating 3D AI core: Artificial Intelligence, Machine Learning, Deep Learning, Generative AI. Drag to turn it." />
            <span className="hud-tag tl" aria-hidden="true">SYS // AI-CORE</span>
            <span className="hud-tag tr" aria-hidden="true"><i />Inference online</span>
            <span className="hud-tag bl" aria-hidden="true">Drag to rotate ⟲</span>
            <span className="hud-tag br" aria-hidden="true">Unit 01 · Rev {new Date().getFullYear()}</span>
          </div>
        </div>

        <div className="ticker" aria-hidden="true">
          <div>{[...tickerItems, ...tickerItems].map((t, i) => <span key={i}>{t}</span>)}</div>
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
                  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={icon} /></svg>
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
            {projects.map(p => (
              <article className="project reveal" key={p.title}>
                <button type="button" className={p.video && !p.screen ? "shot clip" : "shot"} onClick={() => open(p)} aria-label={`Details: ${p.title}`}>
                  <Slides project={p} />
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
              <ul className="links">
                {contacts.map(([name, value, href, icon]) => (
                  <li key={name}>
                    <a href={href} target={href.startsWith("mailto:") ? undefined : "_blank"} rel="noreferrer">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icon} /></svg>
                      <span><small>{name}</small>{value}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <Canvas3D scene="chip" className="globe" label="3D AI processor chip with data flowing into it. Drag to turn it." />
          </div>
        </Section>

        <div className="ticker big" aria-hidden="true">
          <div>{Array.from({ length: 6 }, (_, i) => <span key={i}>Let’s build something</span>)}</div>
        </div>
      </main>

      <footer>
        <span>© {new Date().getFullYear()} {profile.name}</span>
        <LocalTime />
        <a href="#top">Back to top ↑</a>
      </footer>

      <dialog ref={dialog} className="detail" aria-label={detail?.title} onClose={() => setDetail(null)}>
        {detail && (
          <div>
            <button type="button" className="close" onClick={close} aria-label="Close">✕</button>
            {detail.screen
              ? <Device project={detail}><video src={video(detail.video)} controls autoPlay={!reducedMotion()} muted loop playsInline /></Device>
              : detail.video
              ? <video src={video(detail.video)} poster={img(detail.images[0])} controls autoPlay={!reducedMotion()} muted loop playsInline />
              : (
                <div className={detail.images.length > 1 ? "shots many" : "shots"}>
                  {detail.images.map(name => <img key={name} src={img(name)} alt={detail.title} />)}
                </div>
              )}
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
    <meta name="theme-color" content="#0e0f0d" />
    <link
      rel="stylesheet"
      href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Space+Mono:wght@400;700&family=Cormorant+Garamond:ital,wght@1,500&display=swap"
    />
  </>
)
