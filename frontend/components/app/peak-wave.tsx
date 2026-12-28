/** A decorative illustration, separate from any source video's real waveform. */
export function PeakWave() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 end-0 h-full w-[95%] select-none opacity-50 sm:w-3/4 sm:opacity-100 rtl:-scale-x-100"
      viewBox="0 0 820 280"
      preserveAspectRatio="none"
      fill="none"
    >
      <defs>
        <linearGradient id="peak-horizon">
          <stop stopColor="#565aff" stopOpacity="0" />
          <stop offset=".32" stopColor="#7864fc" />
          <stop offset=".62" stopColor="#7780ff" />
          <stop offset=".87" stopColor="#50dafa" />
          <stop offset="1" stopColor="#708eff" />
        </linearGradient>
        <linearGradient id="peak-near">
          <stop stopColor="#335bf9" stopOpacity="0" />
          <stop offset=".48" stopColor="#4f6fff" />
          <stop offset=".78" stopColor="#9673ff" />
          <stop offset="1" stopColor="#cf84f4" />
        </linearGradient>
        <pattern id="peak-dots" width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="0.85" fill="#a4aeff" opacity=".25" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#peak-dots)" />
      {Array.from({length: 44}, (_, i) => (
        <path key={i}
          d={`M-10 ${229 + i} C210 ${250 + i} 265 ${62 + i*2.6} 406 ${142 + i*2.3} S581 ${-95 + i*5} 739 ${77 + i*2.3} Q790 ${138 + i*1.3} 855 ${130 - i*2}`}
          stroke="url(#peak-horizon)" strokeOpacity={0.94 - i*0.018} strokeWidth={i === 0 ? 2 : 1}
        />
      ))}
      {Array.from({length: 36}, (_, i) => (
        <path key={i}
          d={`M32 ${259+i} C241 ${147+i*4} 357 ${311+i} 512 ${152+i*2.3} S674 ${283+i*1.8} 849 ${54+i*3.9}`}
          stroke="url(#peak-near)" strokeWidth={1.4} strokeOpacity={0.94 - i*0.024}
        />
      ))}
    </svg>
  );
}
