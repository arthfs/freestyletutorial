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

## Overview

**Creative North Star: The Annotated Training Reference.**
Calm, precise, and encouraging. Unbleached paper, iron-black ink, and
rubric-red marks make each lesson feel like a clear training reference.

## Colors

Use the paper colors for the page and surfaces, ink for primary text, muted
ink for supporting text, and red for emphasis and selected actions. Rules
separate content without adding heavy containers.

## Typography

Source Serif 4 gives page and section headings their character; Source Sans 3
is the readable voice for body copy and controls. Keep the hierarchy clear
and favor legibility over decorative type.

## Layout

The page shell is centered and capped at 1240px, with generous margins and
hairline separators. Tutorial detail pages pair one video with an informational
three-step rail; the steps themselves appear in that video. Layouts collapse
to a single column on smaller screens.

## Elevation & Depth

The interface is flat and unshadowed. Borders and subtle changes in paper
tone separate surfaces.

## Shapes

Controls and content surfaces use square corners; the profile picture is
circular.

## Components

Buttons, fields, and navigation are familiar web controls with fine rules.
The primary action uses dark rubric red; selected lesson actions communicate
their state with text and icons. Errors and empty states remain visible and
actionable.

## Do's and Don'ts

- Do use a single video for each tutorial and explain that its three steps are inside it.
- Do keep focus indicators visible and controls usable by keyboard.
- Don't invent step descriptions, timestamps, or tutorial content.
- Don't turn the reference aesthetic into navigation that obscures familiar actions.
