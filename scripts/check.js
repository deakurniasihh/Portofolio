// Self-check: every image the content references exists in static/img.
const fs = require("fs")
const assert = require("assert")

const source = fs.readFileSync("src/data/content.js", "utf8").replace(/export const (\w+)/g, "const $1 = exports.$1")
const data = {}
new Function("exports", source)(data)

const images = [
  "portrait.jpg",
  ...data.experience.flatMap(e => e.photos),
  ...data.organizations.flatMap(o => o.photos),
  ...data.projects.flatMap(p => p.images),
  ...data.certificates.flatMap(g => g.items.flatMap(c => c.images)),
]
for (const name of images) assert(fs.existsSync(`static/img/${name}`), `missing ${name}`)

const unused = fs.readdirSync("static/img").filter(name => !images.includes(name))
assert.deepStrictEqual(unused, [], "images in static/img that no content uses")
console.log(`ok: ${images.length} images`)
