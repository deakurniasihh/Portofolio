import * as React from "react"

// Runs before first paint, so a saved light theme does not flash dark.
const theme = `try{var t=localStorage.getItem("theme")}catch(e){}
document.documentElement.dataset.theme=t||(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark")`

export const onRenderBody = ({ setHtmlAttributes, setPreBodyComponents }) => {
  setHtmlAttributes({ lang: "en" })
  setPreBodyComponents([<script key="theme" dangerouslySetInnerHTML={{ __html: theme }} />])
}
