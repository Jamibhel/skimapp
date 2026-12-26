'use client'

import Reviewer from '@/components/Reviewer'

export default function ToolWorkspace({ tool, privacy }) {
  return (
    <div className="tool-workspace">
      <Reviewer defaultRole={tool.defaultRole} privacy={privacy}>
        <div className="hero-container">
          <h1 className="hero-title">{tool.h1}</h1>
          <p className="hero-sub">{tool.tagline}</p>
        </div>
      </Reviewer>
    </div>
  )
}
