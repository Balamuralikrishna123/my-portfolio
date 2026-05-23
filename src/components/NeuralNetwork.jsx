import { useState, useEffect, useRef } from 'react'

const NODES = [
  { id: 'about',      layer: 0, label: 'About',       sublabel: 'Who I am',          color: '#ff6666', glow: '#ff0033' },
  { id: 'education',  layer: 0, label: 'Education',   sublabel: 'RMU • 4.0 GPA',     color: '#ff6666', glow: '#ff0033' },
  { id: 'skills',     layer: 1, label: 'Skills',      sublabel: 'ML • FL • PyTorch',  color: '#ffcc55', glow: '#ff9900' },
  { id: 'experience', layer: 1, label: 'Experience',  sublabel: 'Research • Work',    color: '#ffcc55', glow: '#ff9900' },
  { id: 'projects',   layer: 2, label: 'Projects',    sublabel: 'Built things',       color: '#55ccbb', glow: '#00aaaa' },
  { id: 'research',   layer: 2, label: 'Research',    sublabel: 'FL • DP • Health',   color: '#55ccbb', glow: '#00aaaa' },
  { id: 'opensource', layer: 2, label: 'Open Source', sublabel: 'AIDRIN • GSoC',      color: '#55ccbb', glow: '#00aaaa' },
  { id: 'contact',    layer: 3, label: 'Contact',     sublabel: "Let's talk",         color: '#e8d5a8', glow: '#c8a860' },
]

const LAYER_LABELS = ['Input', 'Hidden I', 'Hidden II', 'Output']

function hexPath(ctx, cx, cy, r) {
  ctx.beginPath()
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 6
    i === 0
      ? ctx.moveTo(cx + r * Math.cos(a), cy + r * Math.sin(a))
      : ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a))
  }
  ctx.closePath()
}

export default function NeuralNetwork() {
  const canvasRef = useRef(null)
  const [selected, setSelected] = useState(null)
  const [imgLoaded, setImgLoaded] = useState(false)
  const animRef = useRef(null)
  const imgRef = useRef(null)
  const S = useRef({
    time: 0,
    petals: [],
    clouds: [],
    particles: [],
    lightning: [],
    windStreaks: [],
    zoom: 1,
    zoomDir: 1,
    panX: 0,
    panDir: 1,
  })

  const getPos = (w, h) => {
    const byLayer = {}
    NODES.forEach(n => {
      if (!byLayer[n.layer]) byLayer[n.layer] = []
      byLayer[n.layer].push(n)
    })
    return NODES.map(n => {
      const arr = byLayer[n.layer]
      const idx = arr.indexOf(n)
      return {
        ...n,
        x: w * 0.07 + n.layer * w * 0.21,
        y: (h / (arr.length + 1)) * (idx + 1),
      }
    })
  }

  useEffect(() => {
    const img = new Image()
    img.src = '/samurai.png'
    img.onload = () => {
      imgRef.current = img
      setImgLoaded(true)
    }
  }, [])

  useEffect(() => {
    if (!imgLoaded) return
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const s = S.current

    const init = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
      const w = canvas.width, h = canvas.height

      // petals — lots, varied sizes
      s.petals = Array.from({ length: 120 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: 0.4 + Math.random() * 1.8,
        vy: 0.2 + Math.random() * 0.9,
        rot: Math.random() * Math.PI * 2,
        rotSp: (Math.random() - 0.5) * 0.09,
        size: 3 + Math.random() * 6,
        alpha: 0.5 + Math.random() * 0.5,
        wob: Math.random() * Math.PI * 2,
        wobAmp: 0.4 + Math.random() * 1.2,
        color: ['#cc0011','#dd1020','#bb000e','#ee1133','#ff2244','#aa0010'][Math.floor(Math.random() * 6)],
      }))

      // clouds
      s.clouds = Array.from({ length: 5 }, (_, i) => ({
        x: (w / 5) * i - 100,
        y: h * (0.05 + Math.random() * 0.2),
        sc: 1.2 + Math.random() * 1.2,
        sp: 0.08 + Math.random() * 0.15,
        al: 0.06 + Math.random() * 0.1,
      }))

      // wind streaks
      s.windStreaks = Array.from({ length: 18 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h * 0.7,
        len: 40 + Math.random() * 80,
        alpha: 0.03 + Math.random() * 0.07,
        speed: 1.5 + Math.random() * 2,
      }))
    }

    init()
    window.addEventListener('resize', init)

    const spawnParticle = (from, to) =>
      s.particles.push({ from, to, t: 0, speed: 0.003 + Math.random() * 0.004, size: 1.5 + Math.random() * 2 })

    const spawnLightning = (from, to) => {
      const pts = [{ x: from.x, y: from.y }]
      for (let i = 1; i < 7; i++) {
        const t = i / 7
        pts.push({
          x: from.x + (to.x - from.x) * t + (Math.random() - 0.5) * 25,
          y: from.y + (to.y - from.y) * t + (Math.random() - 0.5) * 25,
        })
      }
      pts.push({ x: to.x, y: to.y })
      s.lightning.push({ pts, ttl: 9, maxTtl: 9, color: from.color })
    }

    const draw = () => {
      const w = canvas.width, h = canvas.height
      s.time += 0.016
      const pos = getPos(w, h)
      ctx.clearRect(0, 0, w, h)

      // ── BACKGROUND IMAGE with Ken Burns ─────────────────────────
      if (imgRef.current) {
        // slow zoom 1.0 → 1.06 → 1.0 over ~40s
        s.zoom += s.zoomDir * 0.00008
        if (s.zoom > 1.06) s.zoomDir = -1
        if (s.zoom < 1.00) s.zoomDir = 1

        // subtle horizontal pan
        s.panX += s.panDir * 0.025
        if (s.panX > 18) s.panDir = -1
        if (s.panX < -18) s.panDir = 1

        const img = imgRef.current
        const scale = Math.max(w / img.width, h / img.height) * s.zoom
        const iw = img.width * scale
        const ih = img.height * scale
        const ix = (w - iw) / 2 + s.panX
        const iy = (h - ih) / 2

        ctx.drawImage(img, ix, iy, iw, ih)
      }

      // ── COLOR GRADE OVERLAY ──────────────────────────────────────
      // darken edges + deepen the mood
      const vign = ctx.createRadialGradient(
        canvas.width * 0.5, canvas.height * 0.5, canvas.height * 0.15,
        canvas.width * 0.5, canvas.height * 0.5, canvas.height * 0.95
      )
      vign.addColorStop(0, 'rgba(0,0,0,0.08)')
      vign.addColorStop(1, 'rgba(0,0,0,0.62)')
      ctx.fillStyle = vign
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      // slight warm red tone over whole scene
      ctx.fillStyle = 'rgba(60,0,0,0.12)'
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      // ── MOVING CLOUDS ────────────────────────────────────────────
      s.clouds.forEach(c => {
        c.x += c.sp
        if (c.x > canvas.width + 300) c.x = -300
        const w2 = canvas.width
        ;[[0,0,55],[-40,14,42],[48,10,46],[-15,28,30],[24,26,36],[70,20,26],[-62,22,28]].forEach(([cx, cy, r]) => {
          const g = ctx.createRadialGradient(
            c.x + cx * c.sc, c.y + cy * c.sc, 0,
            c.x + cx * c.sc, c.y + cy * c.sc, r * c.sc
          )
          g.addColorStop(0, `rgba(210,195,170,${c.al})`)
          g.addColorStop(1, 'transparent')
          ctx.fillStyle = g
          ctx.beginPath()
          ctx.arc(c.x + cx * c.sc, c.y + cy * c.sc, r * c.sc, 0, Math.PI * 2)
          ctx.fill()
        })
      })

      // ── WIND STREAKS ─────────────────────────────────────────────
      s.windStreaks.forEach(ws => {
        ws.x += ws.speed
        if (ws.x > canvas.width + ws.len) {
          ws.x = -ws.len
          ws.y = Math.random() * canvas.height * 0.75
        }
        ctx.beginPath()
        ctx.moveTo(ws.x, ws.y)
        ctx.lineTo(ws.x - ws.len, ws.y + 4)
        ctx.strokeStyle = `rgba(255,200,180,${ws.alpha})`
        ctx.lineWidth = 0.6
        ctx.stroke()
      })

      

      // ── NEURAL NETWORK ────────────────────────────────────────────
      const byLayer = {}
      pos.forEach(n => {
        if (!byLayer[n.layer]) byLayer[n.layer] = []
        byLayer[n.layer].push(n)
      })

      // connections
      for (let l = 0; l < 3; l++) {
        const froms = byLayer[l] || [], tos = byLayer[l + 1] || []
        froms.forEach(from => tos.forEach(to => {
          ctx.beginPath()
          ctx.moveTo(from.x, from.y)
          ctx.lineTo(to.x, to.y)
          ctx.strokeStyle = 'rgba(255,255,255,0.07)'
          ctx.lineWidth = 0.8
          ctx.stroke()
        }))
      }

      // spawn particles
      if (Math.random() < 0.12) {
        const l = Math.floor(Math.random() * 3)
        const fr = byLayer[l], to = byLayer[l + 1]
        if (fr?.length && to?.length)
          spawnParticle(
            fr[Math.floor(Math.random() * fr.length)],
            to[Math.floor(Math.random() * to.length)]
          )
      }

      // spawn lightning
      if (Math.random() < 0.018) {
        const l = Math.floor(Math.random() * 3)
        const fr = byLayer[l], to = byLayer[l + 1]
        if (fr?.length && to?.length)
          spawnLightning(
            fr[Math.floor(Math.random() * fr.length)],
            to[Math.floor(Math.random() * to.length)]
          )
      }

      // lightning
      s.lightning = s.lightning.filter(ln => ln.ttl > 0)
      s.lightning.forEach(ln => {
        const a = ln.ttl / ln.maxTtl
        ctx.beginPath()
        ctx.moveTo(ln.pts[0].x, ln.pts[0].y)
        ln.pts.slice(1).forEach(p => ctx.lineTo(p.x, p.y))
        ctx.strokeStyle = ln.color + Math.floor(a * 180).toString(16).padStart(2, '0')
        ctx.lineWidth = 1
        ctx.shadowBlur = 8
        ctx.shadowColor = ln.color
        ctx.stroke()
        ctx.shadowBlur = 0
        ln.ttl--
      })

      // data particles
      s.particles = s.particles.filter(p => p.t <= 1)
      s.particles.forEach(p => {
        p.t += p.speed
        const x = p.from.x + (p.to.x - p.from.x) * p.t
        const y = p.from.y + (p.to.y - p.from.y) * p.t
        ctx.beginPath()
        ctx.arc(x, y, p.size, 0, Math.PI * 2)
        ctx.fillStyle = p.from.color
        ctx.shadowBlur = 12
        ctx.shadowColor = p.from.color
        ctx.fill()
        ctx.shadowBlur = 0
      })

      // layer labels
      LAYER_LABELS.forEach((label, i) => {
        const x = canvas.width * 0.07 + i * canvas.width * 0.21
        ctx.fillStyle = 'rgba(255,255,255,0.14)'
        ctx.font = '10px monospace'
        ctx.textAlign = 'center'
        ctx.fillText(label, x, 26)
      })

      // nodes
      pos.forEach(node => {
        const isSel = selected === node.id
        const pulse = Math.sin(s.time * 2 + node.layer) * 3
        const R = 24

        const aura = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, R + 20 + pulse)
        aura.addColorStop(0, node.color + (isSel ? '44' : '22'))
        aura.addColorStop(1, 'transparent')
        ctx.fillStyle = aura
        ctx.beginPath()
        ctx.arc(node.x, node.y, R + 20 + pulse, 0, Math.PI * 2)
        ctx.fill()

        hexPath(ctx, node.x, node.y, R + 10 + pulse * 0.5)
        ctx.strokeStyle = node.color + '22'
        ctx.lineWidth = 0.8
        ctx.stroke()

        hexPath(ctx, node.x, node.y, R)
        ctx.fillStyle = isSel ? 'rgba(8,4,2,0.90)' : 'rgba(4,6,10,0.72)'
        ctx.fill()
        ctx.strokeStyle = isSel ? node.color : node.color + '80'
        ctx.lineWidth = isSel ? 2.5 : 1.5
        ctx.shadowBlur = isSel ? 30 : 12
        ctx.shadowColor = node.glow
        ctx.stroke()
        ctx.shadowBlur = 0

        ctx.beginPath()
        ctx.arc(node.x, node.y, 3.5, 0, Math.PI * 2)
        ctx.fillStyle = node.color
        ctx.shadowBlur = 10
        ctx.shadowColor = node.color
        ctx.fill()
        ctx.shadowBlur = 0

        ctx.textAlign = 'center'
        ctx.shadowBlur = isSel ? 8 : 0
        ctx.shadowColor = node.color
        ctx.fillStyle = isSel ? node.color : 'rgba(255,240,220,0.92)'
        ctx.font = `${isSel ? '700' : '600'} 11px Inter, sans-serif`
        ctx.fillText(node.label, node.x, node.y + R + 16)
        ctx.shadowBlur = 0
        ctx.fillStyle = 'rgba(255,215,185,0.32)'
        ctx.font = '9px Inter, sans-serif'
        ctx.fillText(node.sublabel, node.x, node.y + R + 28)
      })

      animRef.current = requestAnimationFrame(draw)
    }

    draw()
    return () => {
      window.removeEventListener('resize', init)
      cancelAnimationFrame(animRef.current)
    }
  }, [imgLoaded, selected])

  const handleClick = e => {
    const rect = canvasRef.current.getBoundingClientRect()
    const mx = e.clientX - rect.left, my = e.clientY - rect.top
    const pos = getPos(canvasRef.current.width, canvasRef.current.height)
    const hit = pos.find(n => Math.hypot(mx - n.x, my - n.y) < 32)
    if (hit) setSelected(prev => prev === hit.id ? null : hit.id)
  }

  const selNode = NODES.find(n => n.id === selected)

  return (
    <div className="relative w-full h-full bg-black">
      <div className="absolute top-6 left-8 z-10">
        <h1
          className="text-white text-xl font-bold tracking-wider"
          style={{ textShadow: '0 0 30px rgba(255,60,30,0.9), 0 2px 8px rgba(0,0,0,0.95)' }}
        >
          Balamuralikrishna D.
        </h1>
        <p className="text-white/25 text-xs font-mono mt-1 tracking-widest">
          MS AI  •  Federated Learning Researcher
        </p>
      </div>

      <div className="absolute top-6 right-8 z-10 flex gap-6">
        <a href="https://github.com/Balamuralikrishna123" target="_blank"
   className="text-white/25 hover:text-white/80 text-xs font-mono tracking-widest uppercase transition-colors"
   style={{ textShadow: '0 0 8px rgba(255,60,30,0.4)' }}>
  GitHub
</a>
<a href="https://linkedin.com/in/balamurali" target="_blank"
   className="text-white/25 hover:text-white/80 text-xs font-mono tracking-widest uppercase transition-colors"
   style={{ textShadow: '0 0 8px rgba(255,60,30,0.4)' }}>
  LinkedIn
</a>
      </div>

      <p className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/15 text-xs font-mono tracking-widest z-10 animate-pulse">
        ◈ click any node to explore ◈
      </p>

      {!imgLoaded && (
        <div className="absolute inset-0 flex items-center justify-center z-10">
          <p className="text-white/30 text-xs font-mono tracking-widest">loading...</p>
        </div>
      )}

      <canvas
        ref={canvasRef}
        onClick={handleClick}
        className="cursor-pointer w-full h-full"
      />

      {selected && (
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20
                     bg-black/80 border border-white/10 rounded-2xl p-8
                     w-[440px] max-w-[90vw] shadow-2xl backdrop-blur-xl"
          style={{ boxShadow: `0 0 70px ${selNode?.glow}35` }}
        >
          <div
            className="absolute inset-0 rounded-2xl pointer-events-none"
            style={{ background: `radial-gradient(circle at 50% 0%, ${selNode?.color}12, transparent 65%)` }}
          />
          <button
            onClick={() => setSelected(null)}
            className="absolute top-4 right-5 text-white/20 hover:text-white/65 text-xl transition-colors z-10"
          >✕</button>
          <div className="relative z-10">
            <NodeContent id={selected} color={selNode?.color} />
          </div>
        </div>
      )}
    </div>
  )
}

function NodeContent({ id, color }) {
  const tag = t => (
    <span key={t} className="text-xs px-2 py-1 rounded-full border text-white/50 border-white/10 bg-white/5">{t}</span>
  )
  const bdr = { borderColor: color }

  const content = {
    about: <>
      <h2 className="text-lg font-bold mb-3" style={{ color }}>About Me</h2>
      <p className="text-white/55 text-sm leading-relaxed">
        MS Applied AI student at Robert Morris University, Pittsburgh. Specializing in Federated Learning and privacy-preserving ML. Originally from India — building toward ML Engineer at a big tech company.
      </p>
    </>,
    education: <>
      <h2 className="text-lg font-bold mb-4" style={{ color }}>Education</h2>
      <div className="space-y-4">
        <div className="border-l-2 pl-3" style={bdr}>
          <p className="text-white text-sm font-semibold">Robert Morris University</p>
          <p className="text-white/45 text-xs">MS Applied AI • GPA 4.0 / 4.0</p>
          <p className="text-white/22 text-xs">Pittsburgh, PA • May 2027</p>
        </div>
        <div className="border-l-2 pl-3 border-white/15">
          <p className="text-white text-sm font-semibold">B.Tech Electronics & Communication</p>
          <p className="text-white/45 text-xs">India • T-Hub Internship Alumni</p>
        </div>
      </div>
    </>,
    skills: <>
      <h2 className="text-lg font-bold mb-4" style={{ color }}>Skills</h2>
      <div className="flex flex-wrap gap-2">
        {['PyTorch','TensorFlow','Federated Learning','Differential Privacy','Python','CUDA','HuggingFace','Scikit-learn','SQL','Docker','AWS','Power BI'].map(tag)}
      </div>
    </>,
    experience: <>
      <h2 className="text-lg font-bold mb-4" style={{ color }}>Experience</h2>
      <div className="space-y-4">
        <div className="border-l-2 pl-3" style={bdr}>
          <p className="text-white text-sm font-semibold">Research Assistant — FedSDMU</p>
          <p className="text-white/40 text-xs">RMU Research Lab • Jan 2026 – Present</p>
          <p className="text-white/32 text-xs mt-1">FL + Differential Privacy for healthcare data privacy</p>
        </div>
        <div className="border-l-2 pl-3 border-white/15">
          <p className="text-white text-sm font-semibold">Data Analyst</p>
          <p className="text-white/40 text-xs">Dataview Analytics • Apr 2024 – Jun 2025</p>
          <p className="text-white/32 text-xs mt-1">Power BI dashboards • Cut reporting time 40%</p>
        </div>
      </div>
    </>,
    projects: <>
      <h2 className="text-lg font-bold mb-4" style={{ color }}>Projects</h2>
      <div className="space-y-3">
        <div className="border-l-2 pl-3" style={bdr}>
          <p className="text-white text-sm font-semibold">HMM Emotion Prediction</p>
          <p className="text-white/38 text-xs">Python • Scikit-learn • Viterbi Algorithm</p>
        </div>
        <div className="border-l-2 pl-3 border-white/15">
          <p className="text-white text-sm font-semibold">AI Fake Currency Detection</p>
          <p className="text-white/38 text-xs">R • Neural Networks • kNN • ~99% accuracy</p>
        </div>
      </div>
    </>,
    research: <>
      <h2 className="text-lg font-bold mb-4" style={{ color }}>Research</h2>
      <div className="space-y-3">
        <div className="border-l-2 pl-3" style={bdr}>
          <p className="text-white text-sm font-semibold">FedSDMU — Healthcare FL</p>
          <p className="text-white/38 text-xs">Federated Learning + DP for hospital data privacy</p>
        </div>
        <div className="border-l-2 pl-3 border-white/15">
          <p className="text-white text-sm font-semibold">2 Papers Co-authored</p>
          <p className="text-white/38 text-xs">Under review • 2026</p>
        </div>
      </div>
    </>,
    opensource: <>
      <h2 className="text-lg font-bold mb-4" style={{ color }}>Open Source</h2>
      <div className="space-y-3">
        <div className="border-l-2 pl-3" style={bdr}>
          <p className="text-white text-sm font-semibold">AIDRIN</p>
          <p className="text-white/38 text-xs">Merged PRs #76, #83, #89 • Oct 2025 – Present</p>
        </div>
        <div className="border-l-2 pl-3 border-white/15">
          <p className="text-white text-sm font-semibold">GSoC 2026 Applicant</p>
          <p className="text-white/38 text-xs">ML4Sci DeepLense • AIDRIN • NeuroHealth</p>
        </div>
      </div>
    </>,
    contact: <>
      <h2 className="text-lg font-bold mb-4" style={{ color }}>Contact</h2>
      <div className="space-y-3">
        <p className="text-white/48 text-sm">balamuralikrishnadurukunala@gmail.com</p>
        <a href="https://linkedin.com/in/balamurali" target="_blank"
           className="block text-sm hover:opacity-75 transition-opacity" style={{ color }}>LinkedIn →</a>
        <a href="https://github.com/Balamuralikrishna123" target="_blank"
           className="block text-sm hover:opacity-75 transition-opacity" style={{ color }}>GitHub →</a>
      </div>
    </>,
  }
  return content[id] || null
}