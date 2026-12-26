import Link from 'next/link'
import { notFound } from 'next/navigation'
import { TOOLS, getToolBySlug, getAllToolSlugs } from '../../../data/tools'
import ToolWorkspace from './ToolWorkspace'
import { privacyNote } from '@/lib/privacy'

export async function generateStaticParams() {
  return getAllToolSlugs().map((slug) => ({ slug }))
}

export async function generateMetadata({ params }) {
  const tool = getToolBySlug((await params).slug)
  if (!tool) return {}

  return {
    title: tool.meta_title,
    description: tool.meta_description,
    alternates: {
      canonical: `/tools/${tool.slug}`,
    },
    openGraph: {
      title: tool.meta_title,
      description: tool.meta_description,
      type: 'website',
    },
  }
}

export default async function ToolPage({ params }) {
  const tool = getToolBySlug((await params).slug)
  if (!tool) notFound()

  // Find related tool objects
  const relatedTools = (tool.related_tools || [])
    .map((rSlug) => getToolBySlug(rSlug))
    .filter(Boolean)

  const schemaJson = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: tool.name,
        description: tool.meta_description,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Any',
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
      },
      {
        '@type': 'FAQPage',
        mainEntity: tool.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.a,
          },
        })),
      },
    ],
  }

  return (
    <div className="tool-seo-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaJson).replace(/</g, '\\u003c') }}
      />

      <nav className="tool-breadcrumb">
        <Link href="/" className="crumb-link">Home</Link>
        <span className="crumb-sep">/</span>
        <span className="crumb-current">{tool.name}</span>
      </nav>

      {/* Main Interactive Tool Workspace with pre-configured role */}
      <ToolWorkspace tool={tool} privacy={privacyNote()} />

      {/* Structured SEO & Educational Content */}
      <section className="seo-content-section">
        <div className="seo-card">
          <h2 className="seo-section-title">About the {tool.name}</h2>
          <p className="seo-intro-text">{tool.introduction}</p>

          <div className="seo-grid-two">
            <div className="seo-subcard">
              <h3 className="seo-sub-title">💡 Critical Clauses & Best Practices</h3>
              <ul className="seo-checklist">
                {tool.best_practices.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="seo-subcard">
              <h3 className="seo-sub-title">⚡ How to Use This Tool</h3>
              <ol className="seo-steps-list">
                {tool.how_to_steps.map((step, i) => (
                  <li key={i}>
                    <strong>{step.name}:</strong> {step.text}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>

        {/* FAQs */}
        <div className="seo-card faq-card">
          <h2 className="seo-section-title">Frequently Asked Questions</h2>
          <div className="seo-faqs-list">
            {tool.faqs.map((faq, i) => (
              <div key={i} className="seo-faq-item">
                <h3 className="faq-question">Q: {faq.q}</h3>
                <p className="faq-answer">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Hub-and-Spoke Related Tools */}
        {relatedTools.length > 0 && (
          <div className="related-tools-section">
            <h3 className="related-title">Explore Related Contract Checkers</h3>
            <div className="related-tools-grid">
              {relatedTools.map((rel) => (
                <Link key={rel.slug} href={`/tools/${rel.slug}`} className="related-tool-card">
                  <span className="related-card-name">{rel.name}</span>
                  <p className="related-card-desc">{rel.tagline}</p>
                  <span className="related-card-link">Use Tool →</span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}