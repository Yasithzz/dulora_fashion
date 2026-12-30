import { useEffect, useState } from 'react';
import { Link } from 'react-router';

const SLIDES = [
  { file: 'gown', label: 'Pink gown being finished by hand', position: 'object-[12%_8%] md:object-[40%_8%]' },
  { file: 'cutting', label: 'Scissors cutting herringbone cloth', position: 'object-[55%_40%]' },
  { file: 'measuring', label: 'Dressmaker measuring cream fabric', position: 'object-[0%_8%] md:object-[62%_8%]', flip: true },
];
const SECONDS = 5;

export default function Hero() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    if (!playing) return undefined;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % SLIDES.length), SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [playing, index]);

  return (
    <section className="relative overflow-hidden">
      {SLIDES.map((s, i) => (
        <img key={s.file} src={`/photos/${s.file}.webp`} alt={i === index ? s.label : ''} aria-hidden={i !== index}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-[1400ms] ${s.position} ${s.flip ? '-scale-x-100' : ''} ${i === index ? 'opacity-100' : 'opacity-0'}`} />
      ))}
      <div className="absolute -inset-px bg-ink/45 md:bg-transparent md:bg-linear-to-r md:from-ink/95 md:via-ink/60 md:via-40% md:to-transparent md:to-75%" />
      <div className="absolute -inset-x-px -bottom-px h-1/3 bg-linear-to-t from-ink to-transparent" />

      <div className="wrap relative py-14 md:py-20">
        <h1 className="max-w-[11ch] text-[clamp(2.75rem,6.4vw,5.25rem)] leading-[1.02]">Elegance begins with you.</h1>
        <p className="mt-5 max-w-sm text-lg text-pretty">Dresses, tops and little girls’ dresses, delivered anywhere in Sri Lanka. Pay in cash when they arrive.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/shop" className="btn">Shop the collection</Link>
          <Link to="/shop?category=Tops" className="btn-line bg-ink/60">See tops</Link>
        </div>
      </div>

      <button type="button" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause slideshow' : 'Play slideshow'}
        className="absolute bottom-3 right-3 grid size-11 place-items-center text-cream/60 hover:text-gold-light">
        <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true">
          {playing ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M7 4.5v15l12-7.5z" />}
        </svg>
      </button>
    </section>
  );
}
