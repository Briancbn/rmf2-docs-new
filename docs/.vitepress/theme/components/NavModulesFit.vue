<script setup lang="ts">
/**
 * Decides whether the six module links fit in the navbar.
 *
 * The nav is right-aligned with `white-space: nowrap`, so when the items are
 * too wide they overflow *leftwards* over the site title instead of wrapping.
 * This component measures the real layout and sets `nav-modules-compact` on
 * `<html>` when that is about to happen; `custom.css` then swaps the six links
 * for the single "Modules" dropdown (and back again when the window grows).
 *
 * It renders nothing — mounted from `layout.vue` via the navbar slot.
 */
import { onMounted, onUnmounted, watch } from 'vue'
import { useData } from 'vitepress'

/** Breathing room kept between the title and the first nav item, in px. */
const SAFETY = 24

const COMPACT = 'nav-modules-compact'
const MEASURED = 'nav-modules-measured'

const { page } = useData()

let frame = 0
let observer: ResizeObserver | undefined

function measure() {
  frame = 0

  const root = document.documentElement
  // `.content` holds the nav items and pads itself clear of the sidebar, so its
  // content box is the room they have. (`.content-body` inside it is no use as
  // a reference: the theme gives it a 100vw padding-right to paint the nav
  // background, which collapses its content box to nothing.)
  const content = document.querySelector<HTMLElement>('.VPNavBar .content')
  const body = content?.querySelector<HTMLElement>('.content-body')
  const menu = body?.querySelector<HTMLElement>('.VPNavBarMenu')
  const wasCompact = root.classList.contains(COMPACT)

  // Measure with the links shown, and with the stand-in media query already
  // switched off, so the measurement sees the expanded bar. Anything hidden
  // reports a width of 0, so the dropdown drops out of the sum on its own.
  root.classList.add(MEASURED)
  root.classList.remove(COMPACT)

  // Under 768px the whole menu is hidden and the hamburger takes over.
  if (!content || !body || !menu || getComputedStyle(menu).display === 'none') {
    root.classList.toggle(COMPACT, wasCompact)
    return
  }

  // The search slot grows to soak up the slack in the bar, which would make
  // every measurement read as an exact fit. Pin it to its own width for the
  // duration, so the items report what they actually need.
  const search = body.querySelector<HTMLElement>('.VPNavBarSearch')
  const grow = search?.style.flexGrow
  if (search) search.style.flexGrow = '0'

  let needed = 0
  for (const child of Array.from(body.children)) {
    needed += (child as HTMLElement).offsetWidth
  }

  const style = getComputedStyle(content)
  const room =
    content.clientWidth -
    parseFloat(style.paddingLeft) -
    parseFloat(style.paddingRight)

  if (search) search.style.flexGrow = grow ?? ''

  root.classList.toggle(COMPACT, needed + SAFETY > room)
}

function schedule() {
  if (!frame) frame = requestAnimationFrame(measure)
}

onMounted(() => {
  measure()

  const body = document.querySelector('.VPNavBar .content-body')
  if (body && typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(schedule)
    observer.observe(body)
  }

  window.addEventListener('resize', schedule)
  // Web fonts change text widths after the first measurement.
  document.fonts?.ready.then(schedule)
  // The sidebar (and so the space left for the nav) comes and goes per page.
  watch(() => page.value.relativePath, schedule)
})

onUnmounted(() => {
  observer?.disconnect()
  window.removeEventListener('resize', schedule)
  if (frame) cancelAnimationFrame(frame)
  document.documentElement.classList.remove(COMPACT, MEASURED)
})
</script>

<template>
  <span class="NavModulesFit" aria-hidden="true" />
</template>

<style scoped>
.NavModulesFit {
  display: none;
}
</style>
