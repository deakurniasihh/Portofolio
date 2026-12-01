import * as React from "react"

// three.js is fetched only in the browser, after the page is interactive.
export default function Canvas3D({ scene, className, label, children, ...rest }) {
  const ref = React.useRef(null)

  React.useEffect(() => {
    let cleanup
    let gone = false
    import("./scenes").then(({ mount }) => {
      if (!gone) cleanup = mount(ref.current, scene)
    })
    return () => {
      gone = true
      cleanup?.()
    }
  }, [scene])

  // With children the box holds real content, so it must stay visible to screen readers.
  const a11y = children ? {} : label ? { role: "img", "aria-label": label } : { "aria-hidden": true }
  return <div ref={ref} className={`canvas3d ${className}`} {...a11y} {...rest}>{children}</div>
}
