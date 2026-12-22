// Original procedural three.js scenes. Loaded in the browser only (dynamic import).
import * as THREE from "three"
import { DecalGeometry } from "three/examples/jsm/geometries/DecalGeometry.js"
import { logos, lines } from "../data/icons"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js"

// Same palette as global.css
const EMERALD = 0xd8b77a
const MINT = 0xdde4c3
const SILVER = 0xece9e3
const ICE = 0x9fadbb

const isLight = () => document.documentElement.dataset.theme === "light"

const glow = color => new THREE.MeshBasicMaterial({ color })

function add(parent, geometry, material, [x = 0, y = 0, z = 0] = []) {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}

function canvasTexture(width, height) {
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return { ctx: canvas.getContext("2d"), texture }
}

// Evenly spread points on a unit sphere (Fibonacci spiral).
const spherePoints = count => Array.from({ length: count }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / count
  const r = Math.sqrt(1 - y * y)
  const a = i * Math.PI * (3 - Math.sqrt(5))
  return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)
})

function roundDot() {
  const { ctx, texture } = canvasTexture(32, 32)
  ctx.fillStyle = "#fff"
  ctx.beginPath()
  ctx.arc(16, 16, 15, 0, Math.PI * 2)
  ctx.fill()
  return texture
}

function pointCloud(positions, colors, size, opacity) {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3))
  return new THREE.Points(geometry, new THREE.PointsMaterial({
    size, map: roundDot(), alphaTest: 0.2, vertexColors: true, transparent: true, opacity, depthWrite: false,
  }))
}

function label(text) {
  const { ctx, texture } = canvasTexture(480, 88)
  const light = isLight()
  ctx.fillStyle = light ? "rgba(255, 255, 255, 0.96)" : "rgba(14, 15, 13, 0.9)"
  ctx.strokeStyle = light ? "#9a6510" : "#ece9e3"
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.roundRect?.(4, 4, 472, 80, 40)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = light ? "#161614" : "#ece9e3"
  ctx.font = "600 36px Inter, system-ui, sans-serif"
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.fillText(text, 240, 46)
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true }))
  sprite.scale.set(1.75, 0.32, 1)
  return sprite
}

// Soft studio reflections, so silver metal reads as silver.
function studio(renderer) {
  const generator = new THREE.PMREMGenerator(renderer)
  const texture = generator.fromScene(new RoomEnvironment(), 0.04).texture
  generator.dispose()
  return texture
}

// Drag sideways to rotate; the mouse adds a little parallax.
function dragRotation(host) {
  const state = { drag: 0, tilt: 0, down: null }
  const move = e => {
    if (state.down !== null) {
      state.drag += (e.clientX - state.down) * 0.008
      state.down = e.clientX
    }
    if (e.pointerType === "mouse") state.tilt = e.clientX / window.innerWidth - 0.5
  }
  const press = e => { state.down = e.clientX }
  const release = () => { state.down = null }
  host.addEventListener("pointerdown", press)
  window.addEventListener("pointermove", move)
  window.addEventListener("pointerup", release)
  window.addEventListener("pointercancel", release)
  state.dispose = () => {
    host.removeEventListener("pointerdown", press)
    window.removeEventListener("pointermove", move)
    window.removeEventListener("pointerup", release)
    window.removeEventListener("pointercancel", release)
  }
  return state
}

// Hero: an "AI core" - gold crystal inside a breathing particle sphere and neural network.
export function core(host, renderer) {
  const light = isLight()
  const metal = light ? 0x8a877c : SILVER
  const accent = light ? 0x4f5d24 : MINT
  const scene = new THREE.Scene()
  scene.environment = studio(renderer)
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100)
  const world = new THREE.Group()
  scene.add(world)
  const controls = dragRotation(host)

  // Soft halo behind everything
  const halo = canvasTexture(256, 256)
  const gradient = halo.ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
  gradient.addColorStop(0, "rgba(216, 183, 122, 0.55)")
  gradient.addColorStop(0.5, "rgba(216, 183, 122, 0.12)")
  gradient.addColorStop(1, "rgba(216, 183, 122, 0)")
  halo.ctx.fillStyle = gradient
  halo.ctx.fillRect(0, 0, 256, 256)
  const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo.texture, depthWrite: false, blending: light ? THREE.NormalBlending : THREE.AdditiveBlending }))
  aura.scale.set(7, 7, 1)
  scene.add(aura)

  // Crystal
  const crystal = add(world, new THREE.IcosahedronGeometry(0.85, 0), new THREE.MeshStandardMaterial({
    color: light ? 0xd6cfbd : SILVER, metalness: light ? 0.55 : 0.95, roughness: 0.18, flatShading: true,
  }))
  const cage = add(world, new THREE.IcosahedronGeometry(1.2, 1),
    new THREE.MeshBasicMaterial({ color: accent, wireframe: true, transparent: true, opacity: 0.22 }))

  // Breathing particle shell
  const base = spherePoints(1500)
  const positions = new Float32Array(base.length * 3)
  const colors = new Float32Array(base.length * 3)
  const low = new THREE.Color(light ? 0x9a6510 : EMERALD)
  const mid = new THREE.Color(light ? 0x4f5d24 : MINT)
  const high = new THREE.Color(light ? 0x51606f : SILVER)
  const mixed = new THREE.Color()
  base.forEach((p, i) => {
    if (p.y < 0) mixed.lerpColors(low, mid, p.y + 1)
    else mixed.lerpColors(mid, high, p.y)
    mixed.toArray(colors, i * 3)
  })
  const shell = pointCloud(positions, colors, 0.065, 1)
  world.add(shell)
  const v = new THREE.Vector3()
  const breathe = t => {
    base.forEach((p, i) => {
      const wave = Math.sin(p.x * 3.5 + t * 1.3) * Math.sin(p.y * 3 + t) * Math.sin(p.z * 3 + t * 0.7)
      v.copy(p).multiplyScalar(2.05 + wave * 0.35).toArray(positions, i * 3)
    })
    shell.geometry.attributes.position.needsUpdate = true
  }

  // Neural network: each node links to its 3 nearest neighbours
  const nodes = spherePoints(70).map(p => p.multiplyScalar(1.65))
  const edges = []
  nodes.forEach(a => {
    nodes.filter(b => b !== a)
      .sort((m, n) => a.distanceToSquared(m) - a.distanceToSquared(n))
      .slice(0, 3)
      .forEach(b => edges.push([a, b]))
  })
  world.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(edges.flat()),
    new THREE.LineBasicMaterial({ color: EMERALD, transparent: true, opacity: 0.3 })))
  const dot = new THREE.SphereGeometry(0.035, 10, 8)
  nodes.forEach(p => add(world, dot, glow(accent), [p.x, p.y, p.z]))

  // Signals travelling along the network
  const pulses = Array.from({ length: 22 }, (_, i) => ({
    mesh: add(world, new THREE.SphereGeometry(0.05, 10, 8), glow(i % 3 ? metal : light ? 0x51606f : ICE)),
    edge: edges[(i * 29) % edges.length],
    offset: i / 22,
  }))

  // Gyroscope rings
  const rings = [[2.5, metal], [2.75, EMERALD], [3, metal]].map(([radius, color], i) => {
    const ring = add(scene, new THREE.TorusGeometry(radius, 0.012, 8, 180),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.65 }))
    ring.rotation.set(1.1 + i * 0.5, i * 0.7, 0)
    return ring
  })

  // Orbiting skill labels
  const labels = ["Artificial Intelligence", "Machine Learning", "Deep Learning", "Generative AI"].map(text => {
    const sprite = label(text)
    scene.add(sprite)
    return sprite
  })

  scene.add(new THREE.HemisphereLight(0xf6f4d4, 0x1a1b14, 1.5))
  const key = new THREE.DirectionalLight(0xffffff, 1.6)
  key.position.set(4, 5, 6)
  scene.add(key)
  const rim = new THREE.PointLight(ICE, 14, 8)
  rim.position.set(-2, -1, 2)
  scene.add(rim)

  return {
    scene,
    camera,
    resize() {
      camera.position.z = 11.4 * Math.max(1, 1.1 / camera.aspect)
    },
    update(t) {
      breathe(t)
      world.rotation.y = t * 0.18 + controls.drag
      world.rotation.x = Math.sin(t * 0.3) * 0.15
      scene.rotation.y = controls.tilt * 0.35
      crystal.rotation.set(t * 0.4, -t * 0.55, 0)
      crystal.scale.setScalar(1 + Math.sin(t * 2) * 0.04)
      cage.rotation.set(-t * 0.2, t * 0.25, 0)
      pulses.forEach(({ mesh, edge: [a, b], offset }) => mesh.position.lerpVectors(a, b, (t * 0.7 + offset) % 1))
      rings.forEach((ring, i) => {
        ring.rotation.x += Math.sin(t * 0.2 + i) * 0.002
        ring.rotation.y = t * (0.2 + i * 0.1) * (i % 2 ? -1 : 1) + i
      })
      labels.forEach((sprite, i) => {
        const a = t * 0.22 + controls.drag + (i / labels.length) * Math.PI * 2
        sprite.position.set(Math.cos(a) * 2.3, Math.sin(a * 2 + i) * 0.5 + (i % 2 ? 1 : -1) * 1.15, Math.sin(a) * 2.4)
        sprite.material.opacity = 0.7 + 0.3 * (Math.sin(a) * 0.5 + 0.5)
      })
    },
    dispose: controls.dispose,
  }
}

// An AI processor on a circuit board: data pulses run into the chip, which tilts toward the pointer.
export function chip(host, renderer) {
  const scene = new THREE.Scene()
  scene.environment = studio(renderer)
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100)
  const board = new THREE.Group()
  scene.add(board)
  const controls = dragRotation(host)

  const silver = new THREE.MeshStandardMaterial({ color: SILVER, metalness: 0.92, roughness: 0.22 })
  const dark = new THREE.MeshStandardMaterial({ color: 0x1a1b17, metalness: 0.6, roughness: 0.3 })

  add(board, new RoundedBoxGeometry(2.6, 0.3, 2.6, 4, 0.1), silver)
  add(board, new RoundedBoxGeometry(2.2, 0.3, 2.2, 4, 0.1), dark, [0, 0.14, 0])

  const face = canvasTexture(512, 512)
  const ctx = face.ctx
  ctx.strokeStyle = ctx.fillStyle = "#dde4c3"
  ctx.lineWidth = 8
  ctx.strokeRect(40, 40, 432, 432)
  ctx.font = "800 220px Sora, system-ui, sans-serif"
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.shadowColor = "#d8b77a"
  ctx.shadowBlur = 40
  ctx.fillText("AI", 256, 270)
  add(board, new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshBasicMaterial({ map: face.texture, transparent: true }), [0, 0.3, 0])
    .rotation.x = -Math.PI / 2

  // Pins, bent circuit traces and the pulses that run along them, repeated on all four sides
  const pin = new THREE.BoxGeometry(0.09, 0.07, 0.34)
  const node = new THREE.SphereGeometry(0.07, 16, 12)
  const pulse = new THREE.SphereGeometry(0.055, 12, 8)
  const trace = new THREE.LineBasicMaterial({ color: EMERALD })
  const pulses = []
  for (let side = 0; side < 4; side++) {
    const arm = new THREE.Group()
    arm.rotation.y = (side * Math.PI) / 2
    board.add(arm)
    for (let i = -3; i <= 3; i++) {
      add(arm, pin, silver, [i * 0.3, -0.04, 1.45])
      if (i % 2 === 0) continue
      const length = Math.abs(i) === 1 ? 2.9 : 2.4
      const path = [[i * 0.3, 1.6], [i * 0.3, 1.9], [i * 0.5, 2.2], [i * 0.5, length]]
        .map(([x, z]) => new THREE.Vector3(x, -0.1, z))
      arm.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(path), trace))
      add(arm, node, glow(EMERALD), path[3].toArray())
      pulses.push({ mesh: add(arm, pulse, glow(MINT)), path, offset: (pulses.length * 0.37) % 1 })
    }
  }

  scene.add(new THREE.HemisphereLight(0xf6f4d4, 0x1a1b14, 0.9))
  const key = new THREE.DirectionalLight(0xffffff, 1.5)
  key.position.set(3, 6, 4)
  scene.add(key)

  const look = { x: 0, y: 0 }
  const follow = e => {
    const r = host.getBoundingClientRect()
    look.x = THREE.MathUtils.clamp((e.clientX - r.left - r.width / 2) / window.innerWidth, -0.5, 0.5)
    look.y = THREE.MathUtils.clamp((e.clientY - r.top - r.height / 2) / window.innerHeight, -0.5, 0.5)
  }
  window.addEventListener("pointermove", follow)

  return {
    scene,
    camera,
    resize() {
      camera.position.set(0, 7.4, 8.6).multiplyScalar(Math.max(1, 1.05 / camera.aspect))
      camera.lookAt(0, -0.2, 0)
    },
    update(t) {
      board.position.y = Math.sin(t * 1.2) * 0.12
      board.rotation.y = Math.PI / 4 + Math.sin(t * 0.3) * 0.35 + controls.drag + look.x * 0.6
      board.rotation.x += (look.y * 0.35 - board.rotation.x) * 0.08
      // from the far end of each trace toward the chip
      pulses.forEach(({ mesh, path, offset }) => {
        const step = (1 - ((t * 0.5 + offset) % 1)) * (path.length - 1)
        const i = Math.min(Math.floor(step), path.length - 2)
        mesh.position.lerpVectors(path[i], path[i + 1], step - i)
      })
    },
    dispose() {
      controls.dispose()
      window.removeEventListener("pointermove", follow)
    },
  }
}

export function stars() {
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100)
  const palette = [0xffffff, MINT, SILVER, ICE, 0xf6f4d4].map(c => new THREE.Color(c))
  const count = 1800
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    new THREE.Vector3().randomDirection().multiplyScalar(6 + Math.random() * 14).toArray(positions, i * 3)
    palette[i % palette.length].toArray(colors, i * 3)
  }
  const points = pointCloud(positions, colors, 0.045, 0.8)
  scene.add(points)

  return {
    scene,
    camera,
    update(t) {
      points.rotation.y = t * 0.012
      points.rotation.x = t * 0.006 + window.scrollY * 0.00008
    },
  }
}

function logoTexture(name) {
  const { ctx, texture } = canvasTexture(256, 256)
  ctx.translate(20, 20)
  ctx.scale(9, 9)
  if (logos[name]) {
    ctx.fillStyle = logos[name].color
    ctx.fill(new Path2D(logos[name].path))
  } else {
    ctx.strokeStyle = "#4f5d24"
    ctx.lineWidth = 2
    ctx.lineCap = ctx.lineJoin = "round"
    ctx.stroke(new Path2D(lines[name]))
  }
  texture.anisotropy = 8
  return texture
}

// One smooth ball per [data-ball] element inside host, all drawn by a single canvas.
export function balls(host, renderer) {
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20)
  camera.position.z = 4.9
  const geometry = new THREE.SphereGeometry(1, 48, 48)
  const material = new THREE.MeshStandardMaterial({ color: 0xf8f6f0, metalness: 0.1, roughness: 0.55 })
  const made = new Map()
  let seen = new Set()
  let time = 0
  let still = false
  const pointer = { x: -9999, y: -9999 }
  const follow = e => {
    pointer.x = e.clientX
    pointer.y = e.clientY
  }
  window.addEventListener("pointermove", follow)

  const build = name => {
    const scene = new THREE.Scene()
    const ball = new THREE.Mesh(geometry, material)
    const decal = new THREE.Mesh(
      new DecalGeometry(ball, new THREE.Vector3(0, 0, 1), new THREE.Euler(), new THREE.Vector3(1.15, 1.15, 1.15)),
      new THREE.MeshStandardMaterial({
        map: logoTexture(name), transparent: true, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -5,
      }))
    ball.add(decal)
    scene.add(ball, new THREE.HemisphereLight(0xffffff, isLight() ? 0xd6cfbd : 0x3a3d2e, isLight() ? 2.5 : 2))
    const key = new THREE.DirectionalLight(0xffffff, 1)
    key.position.set(1, 2, 3)
    const rim = new THREE.DirectionalLight(EMERALD, isLight() ? 0.25 : 1.1)
    rim.position.set(-2, -1.5, 0.8)
    scene.add(key, rim)
    return { scene, ball, born: 0, grow: 1 }
  }

  const render = () => {
    const frame = renderer.domElement.getBoundingClientRect()
    renderer.autoClear = false
    renderer.setScissorTest(false)
    renderer.clear()
    renderer.setScissorTest(true)
    const now = new Set()
    host.querySelectorAll("[data-ball]").forEach((cell, i) => {
      const name = cell.dataset.ball
      if (!made.has(name)) made.set(name, build(name))
      const item = made.get(name)
      now.add(name)
      if (!seen.has(name)) item.born = time + i * 0.05

      const r = cell.getBoundingClientRect()
      const dx = (pointer.x - r.left - r.width / 2) / r.width
      const dy = (pointer.y - r.top - r.height / 2) / r.height
      const hover = Math.abs(dx) < 0.55 && Math.abs(dy) < 0.7

      // pop in with a little overshoot, grow on hover
      const k = still ? 1 : THREE.MathUtils.clamp((time - item.born) / 0.7, 0, 1) - 1
      const pop = still ? 1 : 1 + 2.7 * k * k * k + 1.7 * k * k
      item.grow += ((hover ? 1.14 : 1) - item.grow) * 0.15
      item.ball.scale.setScalar(Math.max(0.001, pop * item.grow))

      const near = Math.abs(dx) < 3 && Math.abs(dy) < 3
      const turnY = near ? THREE.MathUtils.clamp(dx, -0.7, 0.7) : Math.sin(time * 0.9 + i) * 0.35
      const turnX = near ? THREE.MathUtils.clamp(dy, -0.7, 0.7) : Math.cos(time * 0.7 + i * 2) * 0.2
      item.ball.rotation.y += (turnY - item.ball.rotation.y) * 0.1
      item.ball.rotation.x += (turnX - item.ball.rotation.x) * 0.1
      item.ball.position.y = still ? 0 : Math.sin(time * 1.6 + i * 0.8) * 0.09

      const x = r.left - frame.left
      const y = frame.bottom - r.bottom
      renderer.setViewport(x, y, r.width, r.height)
      renderer.setScissor(x, y, r.width, r.height)
      renderer.clearDepth()
      renderer.render(item.scene, camera)
    })
    seen = now
  }

  return {
    render,
    update(t, isStill) {
      time = t
      still = isStill
    },
    dispose() {
      window.removeEventListener("pointermove", follow)
      geometry.dispose()
      material.dispose()
      made.forEach(({ ball }) => {
        const decal = ball.children[0]
        decal.geometry.dispose()
        decal.material.map.dispose()
        decal.material.dispose()
      })
    },
  }
}

// Marks the pixels of a flat-colour backdrop, flooding in from the top and side edges.
function backdrop(data, w, h) {
  const out = new Uint8Array(w * h)
  const ref = [data[0], data[1], data[2]]
  const stack = []
  const visit = i => {
    if (out[i]) return
    const d = Math.hypot(data[i * 4] - ref[0], data[i * 4 + 1] - ref[1], data[i * 4 + 2] - ref[2])
    if (d > 22) return
    out[i] = 1
    stack.push(i)
  }
  for (let x = 0; x < w; x++) visit(x)
  for (let y = 0; y < h; y++) {
    visit(y * w)
    visit(y * w + w - 1)
  }
  while (stack.length) {
    const i = stack.pop()
    const x = i % w
    if (x > 0) visit(i - 1)
    if (x < w - 1) visit(i + 1)
    if (i >= w) visit(i - w)
    if (i < w * (h - 1)) visit(i + w)
  }
  return out
}

const VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

// The photo stays sharp; every few seconds a short "tape" glitch passes over it.
const FRAGMENT = `
  uniform sampler2D map;
  uniform float time;
  varying vec2 vUv;
  void main() {
    float glitch = step(4.75, mod(time, 5.0));
    float row = floor(vUv.y * 28.0);
    float noise = fract(sin(row * 91.7 + floor(time * 16.0)) * 4375.5);
    vec2 uv = vUv + vec2(glitch * step(0.72, noise) * (noise - 0.86) * 0.16, 0.0);
    float split = glitch * 0.012;
    vec4 color = texture2D(map, uv);
    color.r = texture2D(map, uv + vec2(split, 0.0)).r;
    color.b = texture2D(map, uv - vec2(split, 0.0)).b;
    // a soft band of light rolls down the figure
    color.rgb += smoothstep(0.09, 0.0, abs(vUv.y - 1.2 + fract(time * 0.14) * 1.4)) * 0.07;
    gl_FragColor = color;
  }
`

// The photo in host.dataset.src, cut out from its backdrop and played like a video clip.
export function portrait(host, renderer) {
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50)
  const figure = new THREE.Group()
  scene.add(figure)
  const uniforms = { map: { value: null }, time: { value: 0 } }
  const pointer = new THREE.Vector2()
  let last = 0

  const follow = e => {
    const r = host.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * 2 - 1
    const y = 1 - ((e.clientY - r.top) / r.height) * 2
    const inside = Math.abs(x) <= 1 && Math.abs(y) <= 1
    pointer.set(inside ? x : 0, inside ? y : 0)
  }
  window.addEventListener("pointermove", follow)

  const image = new Image()
  image.onload = () => {
    const { width: w, height: h } = image
    const canvas = document.createElement("canvas")
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext("2d", { willReadFrequently: true })
    ctx.drawImage(image, 0, 0)
    const pixels = ctx.getImageData(0, 0, w, h)
    const isBack = backdrop(pixels.data, w, h)
    for (let i = 0; i < w * h; i++) {
      // half-transparent on the outline, so the cut edge is not jagged
      if (isBack[i]) pixels.data[i * 4 + 3] = 0
      else if (isBack[i - 1] || isBack[i + 1] || isBack[i - w] || isBack[i + w]) pixels.data[i * 4 + 3] = 140
    }
    ctx.putImageData(pixels, 0, 0)

    const texture = new THREE.CanvasTexture(canvas)
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy()
    uniforms.map.value = texture
    const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true })
    figure.add(new THREE.Mesh(new THREE.PlaneGeometry((4 * w) / h, 4), material))
    host.dispatchEvent(new Event("redraw"))
  }
  image.src = host.dataset.src

  return {
    scene,
    camera,
    resize() {
      camera.position.set(0, -0.36, 6.1 * Math.max(1, 0.72 / camera.aspect))
    },
    update(t, still) {
      // the clock stops while paused, so playback resumes where it left off
      if (!still && host.dataset.paused !== "true") uniforms.time.value += Math.min(t - last, 0.1)
      last = t
      const time = uniforms.time.value
      // slow push-in and pull-out, anchored at the bottom edge so the body never floats
      const zoom = 1 + (1 - Math.cos(time * 0.4)) * 0.035
      figure.scale.setScalar(zoom)
      figure.position.y = (zoom - 1) * 2
      figure.rotation.y += (Math.sin(time * 0.5) * 0.07 + pointer.x * 0.16 - figure.rotation.y) * 0.06
      figure.rotation.x += (-pointer.y * 0.05 - figure.rotation.x) * 0.06
    },
    dispose() {
      image.onload = null
      uniforms.map.value?.dispose()
      window.removeEventListener("pointermove", follow)
    },
  }
}

// Renders a scene into host, only while visible. Returns a cleanup function.
export function mount(host, name) {
  let renderer
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  } catch {
    host.classList.add("no-webgl")
    return () => {}
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
  host.appendChild(renderer.domElement)
  host.classList.add("has-3d")

  const { scene, camera, update, render, resize, dispose } = { core, chip, stars, balls, portrait }[name](host, renderer)
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  let frame = 0

  const draw = ms => {
    update(still ? 0 : ms / 1000, still)
    if (render) render()
    else renderer.render(scene, camera)
  }
  const loop = ms => {
    draw(ms)
    frame = requestAnimationFrame(loop)
  }
  const stop = () => {
    cancelAnimationFrame(frame)
    frame = 0
  }

  const redraw = () => draw(performance.now())
  host.addEventListener("redraw", redraw)

  const sizes = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = host
    if (!w || !h) return
    renderer.setSize(w, h, false)
    if (camera) {
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    resize?.()
    draw(performance.now())
  })
  sizes.observe(host)

  // Without an animation loop, redraw when the content inside changes.
  const changes = new MutationObserver(() => requestAnimationFrame(draw))
  if (still) changes.observe(host, { childList: true, subtree: true })

  const visibility = new IntersectionObserver(([entry]) => {
    stop()
    if (entry.isIntersecting && !still) frame = requestAnimationFrame(loop)
  })
  visibility.observe(host)

  return () => {
    stop()
    sizes.disconnect()
    changes.disconnect()
    host.removeEventListener("redraw", redraw)
    visibility.disconnect()
    dispose?.()
    scene?.traverse(o => {
      o.geometry?.dispose()
      o.material?.map?.dispose()
      o.material?.dispose()
    })
    scene?.environment?.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    renderer.domElement.remove()
  }
}
