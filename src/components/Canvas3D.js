import * as React from "react"

// three.js is fetched only in the browser, after the page is interactive.
export default function Canvas3D({ scene, className, label, children, ...rest }) {
  const ref = React.useRef(null)

  React.useEffect(() => {
    let cleanup
    let gone = false
    let themes
    import("./scenes").then(({ mount }) => {
      if (gone) return
      cleanup = mount(ref.current, scene)
      // these two pick their colours when built, so rebuild them when the theme changes
      if (scene !== "core" && scene !== "balls") return
      themes = new MutationObserver(() => {
        cleanup()
        cleanup = mount(ref.current, scene)
      })
      themes.observe(document.documentElement, { attributeFilter: ["data-theme"] })
    })
    return () => {
      gone = true
      themes?.disconnect()
      cleanup?.()
    }
  }, [scene])

  // With children the box holds real content, so it must stay visible to screen readers.
  const a11y = children ? {} : label ? { role: "img", "aria-label": label } : { "aria-hidden": true }
  return <div ref={ref} className={`canvas3d ${className}`} {...a11y} {...rest}>{children}</div>
}
