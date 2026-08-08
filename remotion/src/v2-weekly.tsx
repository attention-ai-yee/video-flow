import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import weeklyTimelineJson from './generated/weekly-timeline.json';

const C = {
  ink: '#070A09',
  paper: '#F2EFE7',
  acid: '#C8FF36',
  orange: '#FF5B36',
  blue: '#4DC7FF',
  yellow: '#FFD45B',
  dim: '#8D968F',
  red: '#FF3B32',
} as const;

type AccentKey = 'acid' | 'orange' | 'blue' | 'yellow' | 'red';
const accentOf = (key?: string): string => C[(key as AccentKey) ?? 'acid'] ?? C.acid;

type Boundary = {
  text: string;
  start: number;
  duration: number;
  boundary: string;
};

type Media = {
  type: 'image' | 'video';
  src: string;
  label?: string;
  pos?: string;
  fit?: 'cover' | 'contain';
};

type Visual = {
  layout: 'intro' | 'reset' | 'outro' | 'media' | 'cards';
  accent?: string;
  section?: string;
  rank?: string;
  name?: string;
  repo?: string;
  stars?: string;
  title?: string;
  logo?: string;
  media?: Media;
  cards?: [string, string][];
  tags?: string[];
  note?: string;
};

export type WeeklySegment = {
  id: string;
  kind: 'silent' | 'spoken';
  spoken?: string;
  onscreen: string[];
  visual: Visual;
  audio?: string;
  audioSeconds?: number;
  startFrame: number;
  durationInFrames: number;
  words: Boundary[];
};

const timeline = weeklyTimelineJson as {
  fps: number;
  durationInFrames: number;
  voice: string;
  segments: WeeklySegment[];
};

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const editorialFont = '"Noto Serif SC", "Source Han Serif SC", serif';
const uiFont = '"Bahnschrift", "Noto Sans SC", sans-serif';

const map = (value: number, input: [number, number], output: [number, number]) =>
  interpolate(value, input, output, clamp);

const phase = (progress: number, start: number, end: number) =>
  map(progress, [start, end], [0, 1]);

const Noise: React.FC<{opacity?: number}> = ({opacity = 0.09}) => (
  <AbsoluteFill
    style={{
      opacity,
      mixBlendMode: 'screen',
      backgroundImage:
        'repeating-radial-gradient(circle at 20% 30%, rgba(255,255,255,.52) 0 0.65px, transparent .75px 3px)',
      backgroundSize: '5px 5px',
      pointerEvents: 'none',
    }}
  />
);

const Grid: React.FC<{color?: string; opacity?: number}> = ({
  color = C.paper,
  opacity = 0.08,
}) => (
  <AbsoluteFill
    style={{
      opacity,
      backgroundImage: `linear-gradient(${color} 1px, transparent 1px), linear-gradient(90deg, ${color} 1px, transparent 1px)`,
      backgroundSize: '78px 78px',
      maskImage: 'linear-gradient(to bottom, black, transparent 80%)',
    }}
  />
);

const FrameChrome: React.FC<{section: string; accent?: string; source?: string}> = ({
  section,
  accent = C.acid,
  source,
}) => (
  <>
    <div
      style={{
        position: 'absolute',
        left: 54,
        top: 48,
        fontFamily: uiFont,
        fontWeight: 800,
        fontSize: 22,
        letterSpacing: 3.8,
        color: C.paper,
      }}
    >
      GH / WEEKLY SIGNAL
    </div>
    <div
      style={{
        position: 'absolute',
        right: 54,
        top: 45,
        border: `1px solid ${accent}`,
        padding: '8px 12px',
        fontFamily: uiFont,
        fontSize: 18,
        letterSpacing: 2,
        color: accent,
      }}
    >
      {section}
    </div>
    <div
      style={{
        position: 'absolute',
        left: 54,
        right: 54,
        top: 98,
        height: 1,
        background: 'rgba(242,239,231,.2)',
      }}
    />
    {source ? (
      <div
        style={{
          position: 'absolute',
          left: 55,
          bottom: 48,
          fontFamily: uiFont,
          fontSize: 16,
          letterSpacing: 1.5,
          color: C.dim,
        }}
      >
        SOURCE / {source}
      </div>
    ) : null}
  </>
);

const RankTag: React.FC<{rank: string; stars: string; color: string}> = ({
  rank,
  stars,
  color,
}) => {
  const frame = useCurrentFrame();
  const bounce = spring({
    frame,
    fps: timeline.fps,
    config: {damping: 15, stiffness: 190, mass: 0.8},
  });
  return (
    <div
      style={{
        position: 'absolute',
        left: 55,
        top: 138,
        display: 'flex',
        alignItems: 'center',
        gap: 18,
        opacity: bounce,
        transform: `translateX(${(1 - bounce) * -45}px)`,
      }}
    >
      <div
        style={{
          padding: '10px 16px',
          background: color,
          color: C.ink,
          fontFamily: uiFont,
          fontWeight: 900,
          fontSize: 38,
        }}
      >
        {rank}
      </div>
      <div
        style={{
          fontFamily: uiFont,
          fontSize: 24,
          fontWeight: 800,
          letterSpacing: 2,
          color,
        }}
      >
        {stars} / THIS WEEK
      </div>
    </div>
  );
};

const RepoName: React.FC<{repo: string; accent: string}> = ({repo, accent}) => {
  const frame = useCurrentFrame();
  const bounce = spring({
    frame,
    fps: timeline.fps,
    config: {damping: 16, stiffness: 180, mass: 0.8},
  });
  return (
    <div
      style={{
        position: 'absolute',
        left: 55,
        top: 214,
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        opacity: bounce,
        transform: `translateX(${(1 - bounce) * -45}px)`,
      }}
    >
      <span style={{width: 16, height: 16, background: accent, display: 'inline-block'}} />
      <span
        style={{
          fontFamily: uiFont,
          fontSize: 34,
          fontWeight: 900,
          letterSpacing: 1.5,
          color: accent,
          textShadow: '0 3px 20px rgba(0,0,0,.65)',
        }}
      >
        {repo}
      </span>
    </div>
  );
};

const Window: React.FC<{
  children: React.ReactNode;
  label: string;
  accent?: string;
  style?: React.CSSProperties;
}> = ({children, label, accent = C.acid, style}) => (
  <div
    style={{
      overflow: 'hidden',
      background: '#101412',
      border: `1px solid ${accent}66`,
      boxShadow: '0 32px 90px rgba(0,0,0,.58)',
      ...style,
    }}
  >
    <div
      style={{
        height: 48,
        display: 'flex',
        alignItems: 'center',
        gap: 9,
        padding: '0 17px',
        borderBottom: '1px solid rgba(242,239,231,.14)',
        color: C.dim,
        fontFamily: uiFont,
        fontSize: 16,
      }}
    >
      <i style={{width: 10, height: 10, borderRadius: '50%', background: C.red}} />
      <i style={{width: 10, height: 10, borderRadius: '50%', background: C.yellow}} />
      <i style={{width: 10, height: 10, borderRadius: '50%', background: C.acid}} />
      <span style={{marginLeft: 10}}>{label}</span>
    </div>
    <div style={{height: 'calc(100% - 48px)', overflow: 'hidden'}}>{children}</div>
  </div>
);

const highlight = (text: string) => {
  const hot =
    /(AI|Agent|RAG|MCP|API|Codex|Cursor|Claude Code|Git|Chrome|Block|token|签名事件|工作区|不用密钥|独立空间|开源|第一名|前五名)/i;
  return text.split(hot).map((token, index) => (
    <span key={`${token}-${index}`} style={{color: hot.test(token) ? C.acid : C.paper}}>
      {token}
    </span>
  ));
};

const CaptionTrack: React.FC<{segment: WeeklySegment}> = ({segment}) => {
  const frame = useCurrentFrame();
  if (segment.kind !== 'spoken' || segment.words.length === 0) return null;
  const seconds = frame / timeline.fps;
  const active =
    segment.words.find(
      (word) =>
        seconds >= Math.max(0, word.start - 0.05) &&
        seconds <= word.start + word.duration + 0.08,
    ) ??
    (seconds > segment.words[segment.words.length - 1].start
      ? segment.words[segment.words.length - 1]
      : segment.words[0]);
  const local = seconds - active.start;
  const opacity =
    Math.min(1, Math.max(0, local / 0.14)) *
    Math.min(1, Math.max(0, (active.duration + 0.12 - local) / 0.16));
  const y = map(Math.max(0, local), [0, 0.2], [18, 0]);
  return (
    <div
      style={{
        position: 'absolute',
        left: 70,
        right: 70,
        bottom: 128,
        textAlign: 'center',
        fontFamily: '"Noto Sans SC", sans-serif',
        fontSize: 47,
        lineHeight: 1.34,
        fontWeight: 850,
        letterSpacing: -1.2,
        opacity,
        transform: `translateY(${y}px)`,
        textShadow:
          '0 3px 0 #070A09, 3px 0 0 #070A09, -3px 0 0 #070A09, 0 -3px 0 #070A09, 0 8px 26px rgba(0,0,0,.9)',
      }}
    >
      {highlight(active.text)}
    </div>
  );
};

const TitleLines: React.FC<{
  text: string;
  reveal: number;
  size?: number;
  top?: number;
}> = ({text, reveal, size = 66, top = 300}) => (
  <div
    style={{
      position: 'absolute',
      left: 55,
      right: 55,
      top,
      fontFamily: editorialFont,
      fontSize: size,
      fontWeight: 850,
      lineHeight: 1.13,
      letterSpacing: -3,
      color: C.paper,
      opacity: reveal,
      transform: `translateY(${(1 - reveal) * 34}px)`,
    }}
  >
    {text.split('\n').map((line, index) => (
      <div key={index}>{line}</div>
    ))}
  </div>
);

const TagRow: React.FC<{tags: string[]; accent: string; top: number; opacity: number}> = ({
  tags,
  accent,
  top,
  opacity,
}) => (
  <div
    style={{
      position: 'absolute',
      left: 58,
      right: 58,
      top,
      display: 'flex',
      flexWrap: 'wrap',
      gap: 12,
      opacity,
    }}
  >
    {tags.map((label, index) => (
      <span
        key={label}
        style={{
          padding: '12px 16px',
          border: `1px solid ${index === 0 ? accent : '#56605B'}`,
          background: index === 0 ? accent : 'rgba(242,239,231,.055)',
          color: index === 0 ? C.ink : C.paper,
          fontFamily: uiFont,
          fontSize: 20,
          fontWeight: 800,
          letterSpacing: 1,
        }}
      >
        {label}
      </span>
    ))}
  </div>
);

const MediaScene: React.FC<{segment: WeeklySegment}> = ({segment}) => {
  const v = segment.visual;
  const accent = accentOf(v.accent);
  const frame = useCurrentFrame();
  const p = frame / segment.durationInFrames;
  const reveal = phase(p, 0.02, 0.2);
  const media = v.media!;
  const mediaStart = Math.round(segment.durationInFrames * 0.14);
  const mediaReveal = phase(p, 0.16, 0.4);
  const fit = media.fit ?? 'cover';
  return (
    <AbsoluteFill style={{background: '#080A09', overflow: 'hidden'}}>
      <Grid color={accent} opacity={0.05} />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(circle at 84% 16%, ${accent}22, transparent 38%), radial-gradient(circle at 8% 82%, rgba(77,199,255,.1), transparent 42%)`,
        }}
      />
      <FrameChrome section={v.section ?? ''} accent={accent} />
      <RankTag rank={v.rank ?? ''} stars={v.stars ?? ''} color={accent} />
      <RepoName repo={v.repo ?? v.name ?? ''} accent={accent} />
      <TitleLines text={v.title ?? ''} reveal={reveal} />
      <div
        style={{
          position: 'absolute',
          left: 42,
          right: 42,
          top: 470,
          height: 900,
          opacity: mediaReveal,
          transform: `translateY(${(1 - mediaReveal) * 60}px)`,
        }}
      >
        <Window label={media.label ?? v.name ?? ''} accent={accent} style={{height: '100%'}}>
          {media.type === 'video' ? (
            <Sequence from={mediaStart}>
              <OffthreadVideo
                src={staticFile(media.src)}
                muted
                style={{width: '100%', height: '100%', objectFit: fit}}
              />
            </Sequence>
          ) : (
            <Img
              src={staticFile(media.src)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: fit,
                objectPosition: media.pos ?? 'top',
                background: fit === 'contain' ? '#0B0E0C' : undefined,
              }}
            />
          )}
        </Window>
      </div>
      {v.tags ? (
        <TagRow tags={v.tags} accent={accent} top={1420} opacity={phase(p, 0.62, 0.78)} />
      ) : null}
      <Noise />
    </AbsoluteFill>
  );
};

const CardsScene: React.FC<{segment: WeeklySegment}> = ({segment}) => {
  const v = segment.visual;
  const accent = accentOf(v.accent);
  const frame = useCurrentFrame();
  const p = frame / segment.durationInFrames;
  const reveal = phase(p, 0.02, 0.2);
  const cards = v.cards ?? [];
  return (
    <AbsoluteFill style={{background: '#07090A', overflow: 'hidden'}}>
      <Grid color={accent} opacity={0.06} />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(circle at 82% 14%, ${accent}20, transparent 40%)`,
        }}
      />
      <FrameChrome section={v.section ?? ''} accent={accent} />
      <RankTag rank={v.rank ?? ''} stars={v.stars ?? ''} color={accent} />
      <RepoName repo={v.repo ?? v.name ?? ''} accent={accent} />
      <TitleLines text={v.title ?? ''} reveal={reveal} />
      {v.logo ? (
        <div
          style={{
            position: 'absolute',
            right: 60,
            top: 470,
            width: 250,
            height: 250,
            opacity: phase(p, 0.2, 0.36),
          }}
        >
          <Img
            src={staticFile(v.logo)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              filter: 'drop-shadow(0 20px 45px rgba(0,0,0,.5))',
            }}
          />
        </div>
      ) : null}
      <div style={{position: 'absolute', left: 55, right: 55, top: 760, height: 620}}>
        {cards.map(([label, value], index) => {
          const appear = phase(p, 0.2 + index * 0.11, 0.36 + index * 0.11);
          return (
            <div
              key={label}
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: index * 152,
                minHeight: 128,
                padding: '26px 32px',
                borderLeft: `6px solid ${accent}`,
                background: 'rgba(242,239,231,.06)',
                opacity: appear,
                transform: `translateX(${(1 - appear) * -48}px)`,
              }}
            >
              <div
                style={{
                  fontFamily: uiFont,
                  fontSize: 24,
                  fontWeight: 900,
                  letterSpacing: 1.5,
                  color: accent,
                }}
              >
                {String(index + 1).padStart(2, '0')} / {label}
              </div>
              <div
                style={{
                  marginTop: 12,
                  fontFamily: editorialFont,
                  fontSize: 44,
                  fontWeight: 850,
                  color: C.paper,
                }}
              >
                {value}
              </div>
            </div>
          );
        })}
      </div>
      {v.tags ? (
        <TagRow tags={v.tags} accent={accent} top={1408} opacity={phase(p, 0.6, 0.76)} />
      ) : null}
      {v.note ? (
        <div
          style={{
            position: 'absolute',
            left: 58,
            top: 1500,
            fontFamily: uiFont,
            fontSize: 18,
            letterSpacing: 1,
            color: C.dim,
            opacity: phase(p, 0.7, 0.85),
          }}
        >
          {v.note}
        </div>
      ) : null}
      <Noise />
    </AbsoluteFill>
  );
};

const IntroScene: React.FC<{segment: WeeklySegment}> = ({segment}) => {
  const frame = useCurrentFrame();
  const p = frame / segment.durationInFrames;
  const drop = spring({frame, fps: timeline.fps, config: {damping: 14, stiffness: 150}});
  const eight = phase(p, 0.34, 0.52);
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      <Grid color={C.acid} opacity={0.07} />
      <div
        style={{
          position: 'absolute',
          left: -60,
          top: 210,
          fontFamily: uiFont,
          fontSize: 260,
          fontWeight: 950,
          opacity: 0.06,
          whiteSpace: 'nowrap',
          transform: `translateX(${-frame * 4}px)`,
        }}
      >
        WEEKLY SIGNAL WEEKLY SIGNAL
      </div>
      <FrameChrome section="GH / WEEKLY SIGNAL" accent={C.acid} />
      <div
        style={{
          position: 'absolute',
          left: 55,
          top: 300,
          fontFamily: uiFont,
          fontSize: 30,
          letterSpacing: 4,
          color: C.dim,
          opacity: drop,
        }}
      >
        GITHUB TRENDING / THIS WEEK
      </div>
      <div
        style={{
          position: 'absolute',
          left: 52,
          right: 52,
          top: 380,
          fontFamily: editorialFont,
          fontSize: 118,
          fontWeight: 900,
          lineHeight: 0.98,
          letterSpacing: -6,
          color: C.paper,
          opacity: drop,
          transform: `translateY(${(1 - drop) * 40}px)`,
        }}
      >
        本周
        <br />
        周榜十强
      </div>
      <div
        style={{
          position: 'absolute',
          right: 55,
          top: 760,
          fontFamily: uiFont,
          textAlign: 'right',
          opacity: eight,
        }}
      >
        <div style={{fontSize: 34, letterSpacing: 3, color: C.acid}}>AGENT 项目</div>
        <div style={{fontSize: 300, fontWeight: 950, color: C.paper, lineHeight: 0.9, letterSpacing: -10}}>
          8
        </div>
        <div style={{fontSize: 40, fontWeight: 850, color: C.dim}}>/ 10</div>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 55,
          bottom: 300,
          fontFamily: editorialFont,
          fontSize: 46,
          fontWeight: 800,
          color: C.acid,
          opacity: phase(p, 0.6, 0.78),
        }}
      >
        从第十名，往前数。
      </div>
      <Noise />
    </AbsoluteFill>
  );
};

const ResetScene: React.FC<{segment: WeeklySegment}> = ({segment}) => {
  const frame = useCurrentFrame();
  const p = frame / segment.durationInFrames;
  const top5 = spring({
    frame: frame - Math.round(segment.durationInFrames * 0.4),
    fps: timeline.fps,
    config: {damping: 13, stiffness: 180},
  });
  return (
    <AbsoluteFill style={{background: C.acid, color: C.ink, overflow: 'hidden'}}>
      <div
        style={{
          position: 'absolute',
          left: -80,
          top: 150,
          fontFamily: uiFont,
          fontSize: 250,
          fontWeight: 950,
          opacity: 0.08,
          transform: `translateX(${-frame * 5}px)`,
          whiteSpace: 'nowrap',
        }}
      >
        TOP FIVE TOP FIVE TOP FIVE
      </div>
      <div
        style={{
          position: 'absolute',
          left: 60,
          top: 470,
          fontFamily: uiFont,
          fontSize: 82,
          fontWeight: 950,
          lineHeight: 1.05,
        }}
      >
        进入
        <br />
        前五名
      </div>
      <div
        style={{
          position: 'absolute',
          left: 60,
          right: 60,
          top: 760,
          fontFamily: editorialFont,
          fontSize: 74,
          lineHeight: 1.1,
          fontWeight: 900,
          transform: `translateX(${(1 - phase(p, 0.24, 0.46)) * 90}px)`,
          opacity: phase(p, 0.24, 0.46),
        }}
      >
        <span style={{background: C.ink, color: C.acid, padding: '4px 15px'}}>让 Agent</span>
        <br />
        接管更多真实工作。
      </div>
      <div
        style={{
          position: 'absolute',
          right: -25,
          bottom: 240,
          fontFamily: uiFont,
          fontSize: 260,
          lineHeight: 0.8,
          fontWeight: 950,
          letterSpacing: -18,
          transform: `rotate(-5deg) scale(${0.75 + top5 * 0.25})`,
          opacity: top5,
        }}
      >
        TOP
        <br />5
      </div>
      <Noise opacity={0.12} />
    </AbsoluteFill>
  );
};

const OutroScene: React.FC<{segment: WeeklySegment}> = ({segment}) => {
  const frame = useCurrentFrame();
  const p = frame / segment.durationInFrames;
  const names = [
    'BUZZ',
    'SKILLS',
    'OMNIROUTE',
    'AI-AGENT-BOOK',
    'WORLDMONITOR',
    'I-HAVE-ADHD',
    'PI',
    'OPEN-CODE-REVIEW',
    'EGO-LITE',
    'BOOK-TO-SKILL',
  ];
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      <Grid color={C.acid} opacity={0.055} />
      <FrameChrome section="OUTRO / NEXT TEST" accent={C.acid} />
      <div
        style={{
          position: 'absolute',
          left: 55,
          top: 180,
          fontFamily: uiFont,
          fontSize: 29,
          letterSpacing: 3,
          color: C.dim,
        }}
      >
        THIS WEEK / TEN PROJECTS
      </div>
      <div
        style={{
          position: 'absolute',
          left: 52,
          right: 52,
          top: 240,
          fontFamily: editorialFont,
          fontSize: 103,
          fontWeight: 900,
          lineHeight: 1,
          color: C.paper,
          letterSpacing: -5,
        }}
      >
        10 PROJECTS
        <br />
        <span style={{color: C.acid}}>
          {Math.round(timeline.durationInFrames / timeline.fps)} SECONDS.
        </span>
      </div>
      <div style={{position: 'absolute', left: 62, right: 62, top: 560, height: 600}}>
        {names.map((name, index) => {
          const appear = phase(p, 0.12 + index * 0.035, 0.28 + index * 0.035);
          return (
            <div
              key={name}
              style={{
                position: 'absolute',
                left: index % 2 ? 480 : 0,
                top: Math.floor(index / 2) * 102,
                width: 440,
                height: 75,
                display: 'flex',
                alignItems: 'center',
                borderBottom: '1px solid rgba(242,239,231,.18)',
                fontFamily: uiFont,
                fontSize: 21,
                color: index < 3 ? C.acid : C.paper,
                opacity: appear,
                transform: `translateX(${(1 - appear) * (index % 2 ? 75 : -75)}px)`,
              }}
            >
              <span style={{color: C.dim, width: 55}}>{String(index + 1).padStart(2, '0')}</span>
              {name}
              <span style={{marginLeft: 'auto', color: C.dim}}>→</span>
            </div>
          );
        })}
      </div>
      <div
        style={{
          position: 'absolute',
          left: 55,
          right: 55,
          top: 1230,
          padding: '34px 35px',
          background: C.acid,
          color: C.ink,
          fontFamily: uiFont,
          opacity: phase(p, 0.56, 0.72),
          transform: `translateY(${(1 - phase(p, 0.56, 0.72)) * 55}px)`,
        }}
      >
        <div style={{fontSize: 24, letterSpacing: 3, fontWeight: 800}}>NEXT WEEK / REAL TEST</div>
        <div style={{fontFamily: editorialFont, fontSize: 54, fontWeight: 900, marginTop: 14}}>
          下周完整测试一个项目。
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 55,
          top: 1485,
          fontFamily: editorialFont,
          fontSize: 54,
          color: C.paper,
          fontWeight: 850,
          opacity: phase(p, 0.72, 0.86),
        }}
      >
        你想先看哪个？
      </div>
      <Noise />
    </AbsoluteFill>
  );
};

const Scene: React.FC<{segment: WeeklySegment}> = ({segment}) => {
  const layout = segment.visual?.layout ?? 'cards';
  let body: React.ReactNode;
  if (layout === 'intro') body = <IntroScene segment={segment} />;
  else if (layout === 'reset') body = <ResetScene segment={segment} />;
  else if (layout === 'outro') body = <OutroScene segment={segment} />;
  else if (layout === 'media') body = <MediaScene segment={segment} />;
  else body = <CardsScene segment={segment} />;
  return (
    <>
      {body}
      <CaptionTrack segment={segment} />
    </>
  );
};

export const GitHubWeeklyV2Weekly: React.FC = () => {
  const firstSpoken = timeline.segments.find((segment) => segment.kind === 'spoken');
  if (!firstSpoken) throw new Error('Weekly timeline has no spoken segments');
  return (
    <AbsoluteFill style={{background: C.ink}}>
      {timeline.segments.map((segment) => (
        <Sequence
          key={segment.id}
          from={segment.startFrame}
          durationInFrames={segment.durationInFrames}
          premountFor={30}
        >
          <Scene segment={segment} />
          {segment.audio ? <Audio src={staticFile(segment.audio)} volume={1} /> : null}
        </Sequence>
      ))}
      <Sequence
        from={firstSpoken.startFrame}
        durationInFrames={timeline.durationInFrames - firstSpoken.startFrame}
      >
        <Audio src={staticFile('audio/weekly-bed.wav')} volume={0.13} />
      </Sequence>
    </AbsoluteFill>
  );
};

export const weeklyDurationInFrames = timeline.durationInFrames;
