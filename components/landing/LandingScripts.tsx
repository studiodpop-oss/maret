'use client'
import { useEffect } from 'react'

export default function LandingScripts() {
  useEffect(() => {
    // FAQ accordion
    const faqs = document.querySelectorAll('.lp-faq-q')
    faqs.forEach(q => {
      q.addEventListener('click', () => {
        const item = q.parentElement
        if (!item) return
        const isOpen = item.classList.contains('open')
        document.querySelectorAll('.lp-faq-item').forEach(i => i.classList.remove('open'))
        if (!isOpen) item.classList.add('open')
      })
    })

    // Scroll fade-up animation
    const obs = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('visible')
          obs.unobserve(e.target)
        }
      })
    }, { threshold: 0.1 })

    document.querySelectorAll('.lp-fade-up').forEach(el => obs.observe(el))

    return () => obs.disconnect()
  }, [])

  return null
}
