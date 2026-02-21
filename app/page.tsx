'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { uploadAndTrainDocument, getDocuments, deleteDocuments, useRAGKnowledgeBase } from '@/lib/ragKnowledgeBase'
import { cn, generateUUID } from '@/lib/utils'
import { FiSearch, FiLink, FiList, FiAlertTriangle, FiMessageCircle, FiUpload, FiTrash2, FiChevronDown, FiChevronUp, FiSend, FiClock, FiFile, FiX, FiBookOpen, FiLoader, FiChevronRight, FiDatabase, FiActivity } from 'react-icons/fi'
import { GiLotusFlower, GiOpenBook } from 'react-icons/gi'

// ─── Constants ───────────────────────────────────────────────────────
const AGENT_ID = '69995cd833bee1a8dbeac2e5'
const RAG_ID = '69995c7ce12ce168202fd01f'

const WISDOM_QUOTES = [
  'Consulting the Bhagavad Gita...',
  'Reflecting on dharmic principles...',
  'Analyzing through Yoga Sutras of Patanjali...',
  'Seeking wisdom from the Upanishads...',
  'Contemplating the nature of dharma...',
  'Synthesizing ancient wisdom with modern evidence...',
  'Reviewing relevant research literature...',
  'Crafting your personalized guidance...',
]

const SAMPLE_RESPONSE = {
  dharmic_perspective: "**The Bhagavad Gita (Chapter 3, Verse 35)** teaches us: *'It is far better to discharge one's prescribed duties, even though faultily, than another's duties perfectly.'* Your dilemma about leaving a stable career to pursue your passion aligns with the concept of **Svadharma** -- one's own duty or calling. The Gita consistently emphasizes that following your authentic path, even with obstacles, leads to greater fulfillment than perfectly executing someone else's vision.\n\nFrom the **Dharmasutra** tradition, we understand that duty evolves across life stages (ashramas). What served you in one phase may not serve you in the next. This is not abandonment but natural evolution.",
  modern_context: "**Positive Psychology Research** strongly supports the pursuit of intrinsic motivation over extrinsic rewards:\n\n- **Self-Determination Theory** (Deci & Ryan, 2000) demonstrates that autonomy, competence, and relatedness are fundamental human needs. Career changes driven by intrinsic motivation show **42% higher life satisfaction** after 2 years.\n- **Flow Research** (Csikszentmihalyi, 1990) indicates that engaging in work aligned with one's strengths produces optimal experience states.\n- **The IKIGAI framework** from Japanese psychology maps purpose at the intersection of what you love, what you're good at, what the world needs, and what you can be paid for.\n\nHowever, research also shows that **financial security is a prerequisite** for well-being (Maslow's hierarchy). A gradual transition is typically more successful than an abrupt leap.",
  synthesis: "The dharmic wisdom and modern evidence converge on a clear principle: **authentic self-expression through meaningful work is essential for human flourishing**, but the *method* of transition matters as much as the decision itself.\n\nBoth the Gita's concept of Svadharma and Self-Determination Theory point toward the same truth -- suppressing your authentic calling creates suffering (dukkha), while pursuing it builds resilience and purpose. The key is to bridge the transition mindfully, honoring both your aspirations and your responsibilities.",
  actionable_steps: [
    { step_number: 1, action: "Conduct a Dharma Audit", rationale: "Spend 2 weeks journaling about what activities create a state of flow (alignment with Svadharma). Map these against the IKIGAI framework to identify viable paths." },
    { step_number: 2, action: "Build a 6-month financial runway", rationale: "Following the principle of Artha (material security as dharmic duty), save 6 months of expenses before making any transition. This reduces anxiety and allows clearer decision-making." },
    { step_number: 3, action: "Start a parallel path (Karma Yoga approach)", rationale: "Begin your passion project alongside your current work for 90 days. The Gita teaches that action without attachment to outcomes purifies intention. Use this period to validate market demand." },
    { step_number: 4, action: "Seek a mentor (Guru principle)", rationale: "Find someone who has made a similar transition. Research shows mentored transitions are 3x more likely to succeed. In dharmic tradition, the guru accelerates understanding." },
    { step_number: 5, action: "Set a decision date with clear criteria", rationale: "Avoid indefinite deliberation (which the Gita warns against). Set a date 90 days from now with specific metrics: income from passion project, emotional readiness score, family support level." }
  ],
  philosophical_reflection: "The anxiety you feel is itself a teacher. In Vedantic philosophy, this restlessness (called *Vairagya*) is recognized as the soul's signal that it has outgrown its current container. The discomfort is not a problem to solve but a compass pointing toward growth. As Rumi expressed a parallel truth: 'The wound is the place where the Light enters you.'",
  key_citations: [
    { source: "Bhagavad Gita", verse: "3.35", text: "Shreyan sva-dharmo vigunah para-dharmat sv-anushthitat -- It is better to follow one's own dharma imperfectly than another's dharma perfectly." },
    { source: "Yoga Sutras of Patanjali", verse: "2.16", text: "Heyam duhkham anagatam -- Future suffering is to be avoided through right action in the present." },
    { source: "Journal of Positive Psychology", verse: "Vol. 15, 2020", text: "Career transitions motivated by intrinsic values show significantly higher well-being outcomes at 24-month follow-up compared to extrinsically motivated changes." }
  ],
  honest_flags: [
    "This guidance draws on philosophical principles and general research. Your specific financial obligations, dependents, and risk tolerance should be factored in -- ideally with a financial advisor.",
    "Cultural and family expectations are real forces. The dharmic framework encourages honoring relationships (Rta) while pursuing truth. Open dialogue with affected parties is essential.",
    "If your current dissatisfaction involves symptoms of depression or burnout, please consult a mental health professional before making major life changes."
  ],
  closing_reflection: "Remember that the question itself reveals your readiness. The Katha Upanishad teaches that the soul that merely hears about the path is rare, and one who walks it is rarer still. You are already walking. Trust the process, prepare wisely, and move with both courage and care."
}

// ─── TypeScript Interfaces ───────────────────────────────────────────
interface ActionableStep {
  step_number: number
  action: string
  rationale: string
}

interface KeyCitation {
  source: string
  verse: string
  text: string
}

interface DharmaResponse {
  dharmic_perspective?: string
  modern_context?: string
  synthesis?: string
  actionable_steps?: ActionableStep[]
  philosophical_reflection?: string
  key_citations?: KeyCitation[]
  honest_flags?: string[]
  closing_reflection?: string
}

interface ConversationEntry {
  id: string
  dilemma: string
  response: DharmaResponse
  timestamp: string
}

// ─── Markdown Renderer ──────────────────────────────────────────────
function formatInline(text: string) {
  const boldParts = text.split(/\*\*(.*?)\*\*/g)
  if (boldParts.length === 1) {
    const italicParts = text.split(/\*(.*?)\*/g)
    if (italicParts.length === 1) return text
    return italicParts.map((part, i) =>
      i % 2 === 1 ? <em key={i} className="italic text-[hsl(35,20%,75%)]">{part}</em> : part
    )
  }
  return boldParts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold text-foreground">{part}</strong> : formatInlineItalic(part, i)
  )
}

function formatInlineItalic(text: string, parentKey: number) {
  const italicParts = text.split(/\*(.*?)\*/g)
  if (italicParts.length === 1) return text
  return italicParts.map((part, i) =>
    i % 2 === 1 ? <em key={`${parentKey}-${i}`} className="italic text-[hsl(35,20%,75%)]">{part}</em> : part
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-serif font-semibold text-sm mt-3 mb-1 text-foreground tracking-wide">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-serif font-semibold text-base mt-3 mb-1 text-foreground tracking-wide">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-serif font-bold text-lg mt-4 mb-2 text-foreground tracking-wide">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm leading-relaxed text-muted-foreground">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm leading-relaxed text-muted-foreground">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm leading-relaxed text-muted-foreground">{formatInline(line)}</p>
      })}
    </div>
  )
}

// ─── ErrorBoundary ───────────────────────────────────────────────────
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Decorative Separator ────────────────────────────────────────────
function SectionDivider() {
  return (
    <div className="flex items-center gap-3 my-6">
      <div className="flex-1 h-px bg-gradient-to-r from-transparent via-border to-transparent" />
      <GiLotusFlower className="w-4 h-4 text-accent" />
      <div className="flex-1 h-px bg-gradient-to-r from-transparent via-border to-transparent" />
    </div>
  )
}

// ─── Loading Animation ──────────────────────────────────────────────
function LoadingAnimation() {
  const [quoteIdx, setQuoteIdx] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setQuoteIdx(prev => (prev + 1) % WISDOM_QUOTES.length)
    }, 2500)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="flex flex-col items-center justify-center py-16 gap-6">
      <div className="relative">
        <GiLotusFlower className="w-16 h-16 text-accent animate-pulse" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-20 h-20 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
        </div>
      </div>
      <p className="text-muted-foreground text-sm font-serif italic tracking-wide">{WISDOM_QUOTES[quoteIdx]}</p>
    </div>
  )
}

// ─── Section Card Component ─────────────────────────────────────────
function GuidanceSection({ icon, title, children, accentColor }: { icon: React.ReactNode; title: string; children: React.ReactNode; accentColor?: string }) {
  return (
    <div className="bg-card rounded-lg shadow-lg border border-border p-6 transition-all duration-300 hover:shadow-xl">
      <div className="flex items-center gap-3 mb-4">
        <div className={cn("flex items-center justify-center w-9 h-9 rounded-lg", accentColor || "bg-accent/20 text-accent")}>
          {icon}
        </div>
        <h3 className="font-serif text-lg font-semibold tracking-wide text-foreground">{title}</h3>
      </div>
      <div className="pl-0">{children}</div>
    </div>
  )
}

// ─── Actionable Step Card ───────────────────────────────────────────
function StepCard({ step }: { step: ActionableStep }) {
  const [expanded, setExpanded] = useState(false)
  return (
    <div className="bg-secondary/50 rounded-lg border border-border p-4 transition-all duration-300 hover:border-accent/40">
      <button onClick={() => setExpanded(!expanded)} className="w-full text-left flex items-start gap-3">
        <span className="flex-shrink-0 w-8 h-8 rounded-full bg-accent text-accent-foreground flex items-center justify-center font-serif font-bold text-sm">
          {step?.step_number ?? '?'}
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-semibold text-sm text-foreground leading-relaxed">{step?.action ?? 'Action'}</h4>
            {expanded ? <FiChevronUp className="w-4 h-4 text-muted-foreground flex-shrink-0" /> : <FiChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />}
          </div>
        </div>
      </button>
      {expanded && (
        <div className="mt-3 ml-11 text-sm leading-relaxed text-muted-foreground border-l-2 border-accent/30 pl-4">
          {renderMarkdown(step?.rationale ?? '')}
        </div>
      )}
    </div>
  )
}

// ─── Citation Card ──────────────────────────────────────────────────
function CitationCard({ citation }: { citation: KeyCitation }) {
  return (
    <div className="bg-secondary/30 rounded-lg border border-accent/20 p-4">
      <div className="flex items-center gap-2 mb-2">
        <GiOpenBook className="w-4 h-4 text-accent" />
        <span className="font-serif font-semibold text-sm text-foreground">{citation?.source ?? 'Source'}</span>
        {citation?.verse && <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">{citation.verse}</span>}
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground font-serif italic">{citation?.text ?? ''}</p>
    </div>
  )
}

// ─── Conversation History Item ──────────────────────────────────────
function HistoryItem({ entry, isActive, onClick }: { entry: ConversationEntry; isActive: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className={cn("w-full text-left p-3 rounded-lg border transition-all duration-200 group", isActive ? "bg-accent/20 border-accent/40" : "bg-card border-border hover:border-accent/30 hover:bg-secondary/50")}>
      <p className="text-sm text-foreground truncate font-medium">{entry.dilemma}</p>
      <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
        <FiClock className="w-3 h-3" />
        {entry.timestamp}
      </p>
    </button>
  )
}

// ─── Knowledge Base Panel ───────────────────────────────────────────
function KnowledgeBasePanel({ isOpen, onToggle }: { isOpen: boolean; onToggle: () => void }) {
  const { documents, loading, error, fetchDocuments, uploadDocument, removeDocuments } = useRAGKnowledgeBase()
  const [dragActive, setDragActive] = useState(false)
  const [uploadStatus, setUploadStatus] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isOpen) {
      fetchDocuments(RAG_ID)
    }
  }, [isOpen])

  const handleUpload = useCallback(async (files: FileList | File[]) => {
    for (const file of Array.from(files)) {
      setUploadStatus(`Uploading ${file.name}...`)
      const result = await uploadDocument(RAG_ID, file)
      if (result.success) {
        setUploadStatus(`Successfully uploaded ${file.name}`)
      } else {
        setUploadStatus(`Failed to upload ${file.name}: ${result.error ?? 'Unknown error'}`)
      }
    }
    setTimeout(() => setUploadStatus(null), 3000)
  }, [uploadDocument])

  const handleDelete = useCallback(async (fileName: string) => {
    const result = await removeDocuments(RAG_ID, [fileName])
    if (!result.success) {
      setUploadStatus(`Failed to delete: ${result.error ?? 'Unknown error'}`)
      setTimeout(() => setUploadStatus(null), 3000)
    }
  }, [removeDocuments])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragActive(false)
    if (e.dataTransfer.files.length > 0) {
      handleUpload(e.dataTransfer.files)
    }
  }, [handleUpload])

  const docList = Array.isArray(documents) ? documents : []

  return (
    <div className="bg-card rounded-lg border border-border shadow-lg overflow-hidden">
      <button onClick={onToggle} className="w-full flex items-center justify-between p-4 hover:bg-secondary/30 transition-colors">
        <div className="flex items-center gap-3">
          <FiDatabase className="w-5 h-5 text-accent" />
          <span className="font-serif font-semibold tracking-wide text-foreground">Scripture Knowledge Base</span>
        </div>
        {isOpen ? <FiChevronUp className="w-5 h-5 text-muted-foreground" /> : <FiChevronDown className="w-5 h-5 text-muted-foreground" />}
      </button>

      {isOpen && (
        <div className="p-4 pt-0 space-y-4">
          <SectionDivider />

          {/* Upload Area */}
          <div
            className={cn("border-2 border-dashed rounded-lg p-6 text-center transition-all duration-200 cursor-pointer", dragActive ? "border-accent bg-accent/10" : "border-border hover:border-accent/40")}
            onDragOver={(e) => { e.preventDefault(); setDragActive(true) }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <FiUpload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Drag & drop scripture files here</p>
            <p className="text-xs text-muted-foreground mt-1">PDF, DOCX, TXT supported</p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  handleUpload(e.target.files)
                  e.target.value = ''
                }
              }}
            />
          </div>

          {/* Upload Status */}
          {uploadStatus && (
            <div className="bg-secondary/50 rounded-lg p-3 text-sm text-muted-foreground flex items-center gap-2">
              <FiActivity className="w-4 h-4 text-accent flex-shrink-0" />
              {uploadStatus}
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="bg-destructive/10 rounded-lg p-3 text-sm text-destructive-foreground border border-destructive/30 flex items-center gap-2">
              <FiAlertTriangle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}

          {/* Document List */}
          <div className="space-y-2">
            <h4 className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">Uploaded Documents</h4>
            {loading && (
              <div className="flex items-center gap-2 py-3 text-sm text-muted-foreground">
                <FiLoader className="w-4 h-4 animate-spin" />
                Loading documents...
              </div>
            )}
            {!loading && docList.length === 0 && (
              <p className="text-sm text-muted-foreground py-3 text-center">No documents uploaded yet</p>
            )}
            {docList.map((doc, idx) => (
              <div key={doc?.id ?? idx} className="flex items-center justify-between bg-secondary/30 rounded-lg p-3 border border-border group hover:border-accent/30 transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <FiFile className="w-4 h-4 text-accent flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm text-foreground truncate">{doc?.fileName ?? 'Unknown'}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className={cn("text-xs px-1.5 py-0.5 rounded-full", doc?.status === 'active' ? 'bg-green-900/30 text-green-400' : doc?.status === 'processing' ? 'bg-yellow-900/30 text-yellow-400' : doc?.status === 'failed' ? 'bg-red-900/30 text-red-400' : 'bg-muted text-muted-foreground')}>
                        {doc?.status ?? 'unknown'}
                      </span>
                      {doc?.fileType && <span className="text-xs text-muted-foreground uppercase">{doc.fileType}</span>}
                    </div>
                  </div>
                </div>
                <button onClick={(e) => { e.stopPropagation(); if (doc?.fileName) handleDelete(doc.fileName) }} className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-md hover:bg-destructive/20 text-muted-foreground hover:text-destructive-foreground">
                  <FiTrash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Response Renderer ──────────────────────────────────────────────
function ResponseRenderer({ data }: { data: DharmaResponse }) {
  const steps = Array.isArray(data?.actionable_steps) ? data.actionable_steps : []
  const citations = Array.isArray(data?.key_citations) ? data.key_citations : []
  const flags = Array.isArray(data?.honest_flags) ? data.honest_flags : []

  return (
    <div className="space-y-6">
      {/* Dharmic Perspective */}
      {data?.dharmic_perspective && (
        <GuidanceSection icon={<GiOpenBook className="w-5 h-5" />} title="Dharmic Perspective" accentColor="bg-amber-900/40 text-amber-400">
          {renderMarkdown(data.dharmic_perspective)}
        </GuidanceSection>
      )}

      {/* Modern Context */}
      {data?.modern_context && (
        <GuidanceSection icon={<FiSearch className="w-5 h-5" />} title="Modern Context & Research" accentColor="bg-blue-900/40 text-blue-400">
          {renderMarkdown(data.modern_context)}
        </GuidanceSection>
      )}

      {/* Synthesis */}
      {data?.synthesis && (
        <GuidanceSection icon={<FiLink className="w-5 h-5" />} title="Synthesis" accentColor="bg-purple-900/40 text-purple-400">
          {renderMarkdown(data.synthesis)}
        </GuidanceSection>
      )}

      {/* Actionable Steps */}
      {steps.length > 0 && (
        <GuidanceSection icon={<FiList className="w-5 h-5" />} title="Actionable Steps" accentColor="bg-green-900/40 text-green-400">
          <div className="space-y-3">
            {steps.map((step, idx) => (
              <StepCard key={step?.step_number ?? idx} step={step} />
            ))}
          </div>
        </GuidanceSection>
      )}

      {/* Key Citations */}
      {citations.length > 0 && (
        <GuidanceSection icon={<FiBookOpen className="w-5 h-5" />} title="Key Citations" accentColor="bg-amber-900/40 text-amber-400">
          <div className="space-y-3">
            {citations.map((citation, idx) => (
              <CitationCard key={idx} citation={citation} />
            ))}
          </div>
        </GuidanceSection>
      )}

      {/* Philosophical Reflection */}
      {data?.philosophical_reflection && (
        <GuidanceSection icon={<FiMessageCircle className="w-5 h-5" />} title="Philosophical Reflection" accentColor="bg-indigo-900/40 text-indigo-400">
          <blockquote className="border-l-2 border-accent pl-4 py-2">
            <div className="font-serif italic text-muted-foreground leading-relaxed">
              {renderMarkdown(data.philosophical_reflection)}
            </div>
          </blockquote>
        </GuidanceSection>
      )}

      {/* Honest Flags */}
      {flags.length > 0 && (
        <GuidanceSection icon={<FiAlertTriangle className="w-5 h-5" />} title="Important Considerations" accentColor="bg-orange-900/40 text-orange-400">
          <div className="space-y-3">
            {flags.map((flag, idx) => (
              <div key={idx} className="flex items-start gap-3 bg-orange-950/20 rounded-lg p-3 border border-orange-900/20">
                <FiAlertTriangle className="w-4 h-4 text-orange-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm leading-relaxed text-muted-foreground">{flag ?? ''}</p>
              </div>
            ))}
          </div>
        </GuidanceSection>
      )}

      {/* Closing Reflection */}
      {data?.closing_reflection && (
        <div className="bg-gradient-to-br from-accent/10 via-card to-accent/5 rounded-lg border border-accent/20 p-6 shadow-lg">
          <div className="flex items-center gap-3 mb-4">
            <GiLotusFlower className="w-6 h-6 text-accent" />
            <h3 className="font-serif text-lg font-semibold tracking-wide text-foreground">Closing Reflection</h3>
          </div>
          <div className="font-serif italic leading-relaxed text-muted-foreground">
            {renderMarkdown(data.closing_reflection)}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Main Page ───────────────────────────────────────────────────────
export default function Page() {
  const [userId] = useState(() => generateUUID())
  const [sessionId] = useState(() => generateUUID())

  const [dilemma, setDilemma] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [currentResponse, setCurrentResponse] = useState<DharmaResponse | null>(null)
  const [conversations, setConversations] = useState<ConversationEntry[]>([])
  const [activeConversation, setActiveConversation] = useState<string | null>(null)
  const [showSampleData, setShowSampleData] = useState(false)
  const [kbOpen, setKbOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(true)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  const responseRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Sample data toggle effect
  useEffect(() => {
    if (showSampleData) {
      setCurrentResponse(SAMPLE_RESPONSE)
      setDilemma('I am torn between staying in my stable corporate career and pursuing my passion for teaching philosophy. I have financial obligations but feel deeply unfulfilled. How should I approach this transition?')
      const sampleEntries: ConversationEntry[] = [
        {
          id: 'sample-1',
          dilemma: 'How should I approach my career transition from corporate to teaching?',
          response: SAMPLE_RESPONSE,
          timestamp: 'Today, 2:30 PM'
        },
        {
          id: 'sample-2',
          dilemma: 'How do I handle a conflict with a family member about life choices?',
          response: SAMPLE_RESPONSE,
          timestamp: 'Yesterday, 10:15 AM'
        },
        {
          id: 'sample-3',
          dilemma: 'How can I find balance between ambition and contentment?',
          response: SAMPLE_RESPONSE,
          timestamp: '2 days ago'
        },
      ]
      setConversations(sampleEntries)
      setActiveConversation('sample-1')
    } else {
      setCurrentResponse(null)
      setDilemma('')
      setConversations([])
      setActiveConversation(null)
    }
  }, [showSampleData])

  const handleSeekGuidance = useCallback(async () => {
    if (!dilemma.trim() || loading) return

    setLoading(true)
    setErrorMsg(null)
    setCurrentResponse(null)
    setActiveAgentId(AGENT_ID)

    try {
      const result = await callAIAgent(dilemma.trim(), AGENT_ID, {
        user_id: userId,
        session_id: sessionId,
      })

      setActiveAgentId(null)

      if (result.success) {
        const data = result?.response?.result
        let parsed: DharmaResponse = {}

        if (typeof data === 'string') {
          try {
            parsed = JSON.parse(data)
          } catch {
            parsed = { dharmic_perspective: data }
          }
        } else if (data && typeof data === 'object') {
          parsed = data as DharmaResponse
        }

        setCurrentResponse(parsed)

        const entry: ConversationEntry = {
          id: generateUUID(),
          dilemma: dilemma.trim(),
          response: parsed,
          timestamp: new Date().toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }),
        }
        setConversations(prev => [entry, ...prev])
        setActiveConversation(entry.id)

        setTimeout(() => {
          responseRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }, 200)
      } else {
        setErrorMsg(result?.error ?? result?.response?.message ?? 'An unexpected error occurred. Please try again.')
      }
    } catch (err) {
      setActiveAgentId(null)
      setErrorMsg('Network error. Please check your connection and try again.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [dilemma, loading, userId, sessionId])

  const handleHistoryClick = useCallback((entry: ConversationEntry) => {
    setActiveConversation(entry.id)
    setCurrentResponse(entry.response)
    setDilemma(entry.dilemma)
  }, [])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      handleSeekGuidance()
    }
  }, [handleSeekGuidance])

  const displayResponse = currentResponse

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground">
        {/* Header */}
        <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg border-b border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center gap-3">
                <GiLotusFlower className="w-8 h-8 text-accent" />
                <div>
                  <h1 className="font-serif text-xl font-bold tracking-wide text-foreground">Dharma Life Coach</h1>
                  <p className="text-xs text-muted-foreground tracking-wide hidden sm:block">Principled guidance rooted in tradition and evidence</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                {/* Sample Data Toggle */}
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <span className="text-xs text-muted-foreground tracking-wide">Sample Data</span>
                  <div className="relative">
                    <input type="checkbox" className="sr-only peer" checked={showSampleData} onChange={(e) => setShowSampleData(e.target.checked)} />
                    <div className="w-9 h-5 rounded-full bg-muted peer-checked:bg-accent transition-colors duration-200" />
                    <div className="absolute left-0.5 top-0.5 w-4 h-4 rounded-full bg-foreground shadow-sm transition-transform duration-200 peer-checked:translate-x-4" />
                  </div>
                </label>
              </div>
            </div>
          </div>
        </header>

        {/* Main Layout */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col lg:flex-row gap-6">

            {/* Sidebar - History & KB */}
            <aside className="lg:w-72 flex-shrink-0 space-y-4">
              {/* History Section */}
              <div className="bg-card rounded-lg border border-border shadow-lg overflow-hidden">
                <button onClick={() => setHistoryOpen(!historyOpen)} className="w-full flex items-center justify-between p-4 hover:bg-secondary/30 transition-colors">
                  <div className="flex items-center gap-3">
                    <FiClock className="w-5 h-5 text-accent" />
                    <span className="font-serif font-semibold tracking-wide text-foreground">Past Dilemmas</span>
                  </div>
                  {historyOpen ? <FiChevronUp className="w-5 h-5 text-muted-foreground" /> : <FiChevronDown className="w-5 h-5 text-muted-foreground" />}
                </button>
                {historyOpen && (
                  <div className="p-4 pt-0 space-y-2 max-h-60 overflow-y-auto">
                    {conversations.length === 0 && (
                      <p className="text-sm text-muted-foreground text-center py-4">No conversations yet. Ask your first question to begin.</p>
                    )}
                    {conversations.map((entry) => (
                      <HistoryItem key={entry.id} entry={entry} isActive={activeConversation === entry.id} onClick={() => handleHistoryClick(entry)} />
                    ))}
                  </div>
                )}
              </div>

              {/* Knowledge Base */}
              <KnowledgeBasePanel isOpen={kbOpen} onToggle={() => setKbOpen(!kbOpen)} />

              {/* Agent Status */}
              <div className="bg-card rounded-lg border border-border shadow-lg p-4">
                <h4 className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-3">Agent Status</h4>
                <div className="flex items-center gap-3">
                  <div className="relative flex-shrink-0">
                    <div className={cn("w-2.5 h-2.5 rounded-full", activeAgentId ? "bg-green-400 animate-pulse" : "bg-muted-foreground/40")} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm text-foreground font-medium truncate">Dharma Guidance Coordinator</p>
                    <p className="text-xs text-muted-foreground">{activeAgentId ? 'Processing your dilemma...' : 'Ready to guide'}</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                  <FiActivity className="w-3 h-3" />
                  <span>Orchestrates scripture retrieval, research, and synthesis</span>
                </div>
              </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 min-w-0 space-y-6">
              {/* Input Area */}
              <div className="bg-card rounded-lg border border-border shadow-lg p-6">
                <div className="flex items-center gap-3 mb-4">
                  <GiLotusFlower className="w-5 h-5 text-accent" />
                  <h2 className="font-serif text-lg font-semibold tracking-wide text-foreground">Share Your Dilemma</h2>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                  Describe a life situation, ethical question, or personal dilemma. The coach will analyze it through dharmic philosophy and modern evidence to provide structured, principled guidance.
                </p>
                <div className="relative">
                  <textarea
                    ref={textareaRef}
                    value={dilemma}
                    onChange={(e) => setDilemma(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Describe your dilemma here... For example: 'I am struggling to balance my career ambitions with my family responsibilities. How can I find the right path?'"
                    rows={5}
                    className="w-full bg-input border border-border rounded-lg p-4 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent/50 resize-y leading-relaxed"
                    disabled={loading}
                  />
                </div>
                <div className="flex items-center justify-between mt-4">
                  <p className="text-xs text-muted-foreground">Press Ctrl+Enter to submit</p>
                  <button
                    onClick={handleSeekGuidance}
                    disabled={loading || !dilemma.trim()}
                    className={cn("flex items-center gap-2 px-6 py-2.5 rounded-lg font-serif font-semibold tracking-wide text-sm transition-all duration-300", loading || !dilemma.trim() ? "bg-muted text-muted-foreground cursor-not-allowed" : "bg-accent text-accent-foreground hover:shadow-lg hover:shadow-accent/20 active:scale-95")}
                  >
                    {loading ? (
                      <>
                        <FiLoader className="w-4 h-4 animate-spin" />
                        Seeking Guidance...
                      </>
                    ) : (
                      <>
                        <FiSend className="w-4 h-4" />
                        Seek Guidance
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Error Message */}
              {errorMsg && (
                <div className="bg-destructive/10 rounded-lg border border-destructive/30 p-4 flex items-start gap-3">
                  <FiAlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground font-medium">Unable to retrieve guidance</p>
                    <p className="text-sm text-muted-foreground mt-1">{errorMsg}</p>
                  </div>
                  <button onClick={() => setErrorMsg(null)} className="text-muted-foreground hover:text-foreground transition-colors flex-shrink-0">
                    <FiX className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Loading State */}
              {loading && <LoadingAnimation />}

              {/* Response Display */}
              {displayResponse && !loading && (
                <div ref={responseRef}>
                  <SectionDivider />
                  <div className="mb-6">
                    <h2 className="font-serif text-xl font-bold tracking-wide text-foreground flex items-center gap-3">
                      <GiLotusFlower className="w-6 h-6 text-accent" />
                      Your Guidance
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1">A structured response combining ancient wisdom and modern evidence</p>
                  </div>
                  <ResponseRenderer data={displayResponse} />
                </div>
              )}

              {/* Empty State */}
              {!displayResponse && !loading && !errorMsg && (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <GiLotusFlower className="w-20 h-20 text-muted-foreground/20 mb-6" />
                  <h3 className="font-serif text-xl font-semibold tracking-wide text-foreground mb-2">Begin Your Inquiry</h3>
                  <p className="text-sm text-muted-foreground max-w-md leading-relaxed mb-6">
                    Share a life dilemma, ethical question, or decision you are facing. The Dharma Life Coach will analyze it through the lens of dharmic philosophy -- drawing from the Bhagavad Gita, Yoga Sutras, Upanishads, and more -- combined with modern psychological research.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-lg">
                    <div className="bg-card rounded-lg border border-border p-3 text-center">
                      <GiOpenBook className="w-5 h-5 text-accent mx-auto mb-1.5" />
                      <p className="text-xs text-muted-foreground">Scripture-based wisdom</p>
                    </div>
                    <div className="bg-card rounded-lg border border-border p-3 text-center">
                      <FiSearch className="w-5 h-5 text-accent mx-auto mb-1.5" />
                      <p className="text-xs text-muted-foreground">Evidence-backed insights</p>
                    </div>
                    <div className="bg-card rounded-lg border border-border p-3 text-center">
                      <FiList className="w-5 h-5 text-accent mx-auto mb-1.5" />
                      <p className="text-xs text-muted-foreground">Actionable steps</p>
                    </div>
                  </div>
                </div>
              )}
            </main>
          </div>
        </div>
      </div>
    </ErrorBoundary>
  )
}
