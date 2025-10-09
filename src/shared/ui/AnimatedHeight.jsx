import { useEffect, useRef } from 'react'

// AnimatedHeight: smoothly animates height changes of its children.
// Usage: <AnimatedHeight><SomeDynamicContent/></AnimatedHeight>
// The component uses ResizeObserver to measure content height and applies a CSS transition.
export function AnimatedHeight({ children, duration = 320, easing = 'cubic-bezier(.4,.15,.2,1)', forceAnimate = false, className = '' }) {
  const outerRef = useRef(null)
  const innerRef = useRef(null)
  const prevHeightRef = useRef(0)

  useEffect(() => {
    const outer = outerRef.current
    const inner = innerRef.current
    if (!outer || !inner) return

  outer.dataset.animating = '0'
  outer.style.overflow = 'visible'
  outer.style.transition = `height ${duration}ms ${easing}`

    const applyHeight = (h) => {
      if (outer.dataset.animating === '1') {
        // queue next frame to avoid interrupting mid-transition
        requestAnimationFrame(() => {
          outer.style.height = h + 'px'
        })
      } else {
        outer.style.height = h + 'px'
      }
    }

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const h = entry.contentRect.height
        if (!forceAnimate && prevHeightRef.current === 0) {
          // initial mount; set without transition jump
          outer.style.transition = 'none'
          outer.style.overflow = 'visible'
          applyHeight(h)
          // re-enable transition after a tick
          requestAnimationFrame(() => {
            outer.style.transition = `height ${duration}ms ${easing}`
          })
        } else if (h !== prevHeightRef.current) {
          outer.dataset.animating = '1'
          outer.style.overflow = 'hidden'
          applyHeight(h)
          const timeout = setTimeout(() => {
            outer.dataset.animating = '0'
            outer.style.overflow = 'visible'
            clearTimeout(timeout)
          }, duration + 40)
        }
        prevHeightRef.current = h
      }
    })

    ro.observe(inner)

    return () => {
      ro.disconnect()
    }
  }, [duration, easing, forceAnimate])

  return (
    <div ref={outerRef} className={className} aria-live="polite">
      <div ref={innerRef}>
        {children}
      </div>
    </div>
  )
}

export default AnimatedHeight
