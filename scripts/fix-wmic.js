// Windows 11 removed WMIC, but Gatsby still calls it to count CPU cores.
// Runs after `npm install` and swaps in the PowerShell equivalent.
const fs = require("fs")
const path = require("path")

const dist = path.join(__dirname, "..", "node_modules", "gatsby-core-utils", "dist")
const replacement = 'powershell -NoProfile -Command "(Get-CimInstance Win32_Processor).NumberOfCores"'

for (const name of ["physical-cpu-count.js", "physical-cpu-count.mjs"]) {
  const file = path.join(dist, name)
  if (!fs.existsSync(file)) continue
  const source = fs.readFileSync(file, "utf8")
  fs.writeFileSync(file, source.replace("WMIC CPU Get NumberOfCores", replacement))
}
