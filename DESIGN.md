---
name: Freestyle
description: An annotated training reference for freestyle football tutorials
colors:
  paper: "#f1e9d7"
  paper-light: "#fbf8f0"
  paper-deep: "#e8deca"
  ink: "#24221f"
  muted: "#625b50"
  rule: "#c8bba6"
  rule-strong: "#8c806d"
  red: "#a33327"
  red-dark: "#81271f"
typography:
  headline:
    fontFamily: "Source Serif 4, Georgia, serif"
    fontWeight: 500
    lineHeight: 1.08
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Source Sans 3, Arial, sans-serif"
    fontSize: "16px"
    lineHeight: 1.55
rounded:
  control: "0"
components:
  button-primary:
    backgroundColor: "{colors.red-dark}"
    textColor: "{colors.paper-light}"
    rounded: "{rounded.control}"
    padding: "9px 16px"
  field:
    backgroundColor: "{colors.paper-light}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
---

# Design System: Freestyle

<!-- impeccable:design-map -->
Name: Freestyle
Colors: paper #f1e9d7, paper-light #fbf8f0, paper-deep #e8deca, ink #24221f, muted #625b50, rule #c8bba6, rule-strong #8c806d, red #a33327, red-dark #81271f
Fonts: Source Serif 4 (headline); Source Sans 3 (body)
Radius: control 0
North Star: The Annotated Training Reference.
Don't:
- Don't invent step descriptions, timestamps, or tutorial content.
- Don't turn the reference aesthetic into navigation that obscures familiar actions.
Do:
- Do use a single video for each tutorial and explain that its three steps are inside it.
- Do keep focus indicators visible and controls usable by keyboard.
Full: .impeccable/design-full.md (read a section when you need its detail)
