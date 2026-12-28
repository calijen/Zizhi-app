import React from 'react';

export const HeroAppInterfaceSvg: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 640 460"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-full h-auto block ${className}`}
    role="img"
    aria-label="Zizhi app interface showing the book reader alongside the spiral notebook"
  >
    {/* Hard offset shadow */}
    <rect x="12" y="12" width="624" height="444" fill="#1A1A1A" />
    {/* Main app window */}
    <rect x="2" y="2" width="624" height="444" fill="#FAF7F0" stroke="#1A1A1A" strokeWidth="4" />

    {/* === LEFT PANE: READER VIEW === */}
    {/* Reader Header */}
    <rect x="2" y="2" width="358" height="46" fill="#FAF7F0" stroke="#1A1A1A" strokeWidth="3" />
    {/* Back button (Cyan) */}
    <rect x="14" y="12" width="26" height="26" fill="#1A1A1A" />
    <rect x="12" y="10" width="26" height="26" fill="#22D3EE" stroke="#1A1A1A" strokeWidth="2.5" />
    <path d="M27 17L21 23L27 29" stroke="#1A1A1A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

    {/* Progress indicator */}
    <text x="120" y="26" fill="#1A1A1A" fontFamily="sans-serif" fontWeight="900" fontSize="9" letterSpacing="1.2">
      42% PROGRESS
    </text>
    <rect x="200" y="19" width="58" height="8" fill="#E5E7EB" stroke="#1A1A1A" strokeWidth="2" />
    <rect x="200" y="19" width="26" height="8" fill="#22D3EE" />

    {/* Menu button (Yellow) */}
    <rect x="322" y="12" width="26" height="26" fill="#1A1A1A" />
    <rect x="320" y="10" width="26" height="26" fill="#FDE047" stroke="#1A1A1A" strokeWidth="2.5" />
    <path d="M327 18H339M327 23H339M327 28H339" stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round" />

    {/* Chapter Heading Skeleton */}
    <rect x="42" y="74" width="130" height="10" fill="#1A1A1A" />
    <rect x="42" y="92" width="76" height="4" fill="#9CA3AF" />

    {/* Book Body Lines */}
    <rect x="42" y="118" width="276" height="6" rx="1" fill="#374151" />
    <rect x="42" y="132" width="264" height="6" rx="1" fill="#374151" />
    <rect x="42" y="146" width="272" height="6" rx="1" fill="#374151" />
    <rect x="42" y="160" width="210" height="6" rx="1" fill="#374151" />

    {/* Highlighted Passage */}
    <rect x="38" y="186" width="284" height="42" fill="#FEF08A" />
    <rect x="42" y="193" width="274" height="6" rx="1" fill="#1A1A1A" />
    <rect x="42" y="207" width="252" height="6" rx="1" fill="#1A1A1A" />
    <rect x="42" y="220" width="190" height="6" rx="1" fill="#1A1A1A" />

    {/* TextSelectionPopup Floating Toolbar */}
    <rect x="74" y="149" width="208" height="30" fill="#1A1A1A" />
    <rect x="71" y="146" width="208" height="30" fill="#18181B" stroke="#1A1A1A" strokeWidth="2" />
    <text x="84" y="164" fill="#FDE047" fontFamily="sans-serif" fontWeight="900" fontSize="8.5" letterSpacing="0.6">NOTE</text>
    <line x1="120" y1="153" x2="120" y2="169" stroke="#52525B" strokeWidth="1.5" />
    <text x="131" y="164" fill="#22D3EE" fontFamily="sans-serif" fontWeight="900" fontSize="8.5" letterSpacing="0.6">QUOTE</text>
    <line x1="176" y1="153" x2="176" y2="169" stroke="#52525B" strokeWidth="1.5" />
    <text x="187" y="164" fill="#FFFFFF" fontFamily="sans-serif" fontWeight="900" fontSize="8.5" letterSpacing="0.6">SHARE</text>
    <line x1="230" y1="153" x2="230" y2="169" stroke="#52525B" strokeWidth="1.5" />
    <text x="241" y="164" fill="#F472B6" fontFamily="sans-serif" fontWeight="900" fontSize="8.5" letterSpacing="0.6">ASK</text>

    {/* More Body Lines */}
    <rect x="42" y="250" width="270" height="6" rx="1" fill="#4B5563" />
    <rect x="42" y="264" width="278" height="6" rx="1" fill="#4B5563" />
    <rect x="42" y="278" width="245" height="6" rx="1" fill="#4B5563" />
    <rect x="42" y="292" width="268" height="6" rx="1" fill="#4B5563" />
    <rect x="42" y="306" width="230" height="6" rx="1" fill="#4B5563" />

    <rect x="42" y="334" width="274" height="6" rx="1" fill="#6B7280" />
    <rect x="42" y="348" width="256" height="6" rx="1" fill="#6B7280" />
    <rect x="42" y="362" width="180" height="6" rx="1" fill="#6B7280" />

    {/* Bottom-left Floating Settings Trigger */}
    <rect x="18" y="396" width="34" height="34" fill="#1A1A1A" />
    <rect x="15" y="393" width="34" height="34" fill="#FDE047" stroke="#1A1A1A" strokeWidth="2.5" />
    <circle cx="32" cy="410" r="6" stroke="#1A1A1A" strokeWidth="2.2" />
    <circle cx="32" cy="410" r="2" fill="#1A1A1A" />

    {/* === RIGHT PANE: NOTEBOOK SIDEBAR === */}
    <rect x="360" y="2" width="266" height="444" fill="#FFFDF7" stroke="#1A1A1A" strokeWidth="3" />

    {/* Notebook Header */}
    <rect x="360" y="2" width="266" height="46" fill="#FEF9C3" stroke="#1A1A1A" strokeWidth="3" />
    <text x="376" y="23" fill="#1A1A1A" fontFamily="sans-serif" fontWeight="900" fontSize="10" letterSpacing="1">
      NOTEBOOK
    </text>
    <rect x="376" y="29" width="70" height="4" fill="#1A1A1A" opacity="0.35" />

    {/* Page Pager (1 / 3) */}
    <rect x="492" y="14" width="52" height="22" rx="4" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="2" />
    <text x="506" y="28" fill="#1A1A1A" fontFamily="sans-serif" fontWeight="900" fontSize="9">1 / 3</text>

    {/* Saved Badge */}
    <rect x="552" y="15" width="42" height="20" rx="3" fill="#6EE7B7" stroke="#1A1A1A" strokeWidth="1.8" />
    <text x="560" y="28" fill="#1A1A1A" fontFamily="sans-serif" fontWeight="900" fontSize="8">SAVED</text>

    {/* Stationery Toolbar */}
    <rect x="360" y="48" width="266" height="36" fill="#FAF7F0" stroke="#1A1A1A" strokeWidth="2.5" />
    {/* Text Button */}
    <rect x="372" y="55" width="44" height="22" rx="4" fill="#FCD34D" stroke="#1A1A1A" strokeWidth="2" />
    <text x="382" y="69" fill="#1A1A1A" fontFamily="sans-serif" fontWeight="900" fontSize="8.5">TEXT</text>
    {/* Draw Button */}
    <rect x="422" y="55" width="44" height="22" rx="4" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="2" />
    <text x="431" y="69" fill="#1A1A1A" fontFamily="sans-serif" fontWeight="900" fontSize="8.5">DRAW</text>
    {/* Highlight Button */}
    <rect x="472" y="55" width="54" height="22" rx="4" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="2" />
    <text x="480" y="69" fill="#1A1A1A" fontFamily="sans-serif" fontWeight="900" fontSize="8.5">MARK</text>
    {/* Font & Sticky icons */}
    <rect x="534" y="55" width="24" height="22" rx="4" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="2" />
    <text x="541" y="69" fill="#1A1A1A" fontFamily="serif" fontWeight="900" fontSize="10">Aa</text>
    <rect x="564" y="55" width="24" height="22" rx="4" fill="#FEF08A" stroke="#1A1A1A" strokeWidth="2" />
    <path d="M571 66H581M576 61V71" stroke="#1A1A1A" strokeWidth="2" />

    {/* Spiral Binding Rings along left edge of Notebook */}
    {[106, 134, 162, 190, 218, 246, 274, 302, 330, 358, 386, 414].map((y) => (
      <g key={y}>
        <circle cx="372" cy={y} r="3.5" fill="#D1D5DB" stroke="#1A1A1A" strokeWidth="1.5" />
        <path d={`M354 ${y - 2} C361 ${y - 6}, 368 ${y - 5}, 372 ${y}`} stroke="#1A1A1A" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      </g>
    ))}

    {/* Ruled Notebook Lines */}
    {[116, 144, 172, 200, 228, 256, 284, 312, 340, 368, 396, 424].map((y) => (
      <line key={y} x1="384" y1={y} x2="614" y2={y} stroke="#CBD5E1" strokeWidth="1" />
    ))}

    {/* Notebook Handwritten/Typed Notes */}
    <rect x="392" y="102" width="118" height="7" rx="1" fill="#1A1A1A" />
    <rect x="392" y="130" width="196" height="5" rx="1" fill="#4B5563" />
    <rect x="392" y="158" width="174" height="5" rx="1" fill="#4B5563" />

    {/* Hand-drawn Yellow Highlighter Accent */}
    <path d="M390 187C440 183 495 186 545 184" stroke="#FDE047" strokeWidth="10" strokeLinecap="round" opacity="0.8" />
    <rect x="392" y="184" width="146" height="5" rx="1" fill="#1A1A1A" />

    {/* Embedded Image Card inside Notebook */}
    <rect x="520" y="216" width="90" height="72" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="2" />
    <rect x="525" y="221" width="80" height="48" fill="#E0F2FE" stroke="#1A1A1A" strokeWidth="1.5" />
    <path d="M532 260L550 240L565 253L578 242L598 260H532Z" fill="#0284C7" />
    <circle cx="585" cy="233" r="6" fill="#FACC15" />
    <rect x="525" y="274" width="54" height="4" fill="#9CA3AF" />

    {/* Wrapped lines next to embedded image */}
    <rect x="392" y="214" width="112" height="5" rx="1" fill="#4B5563" />
    <rect x="392" y="242" width="106" height="5" rx="1" fill="#4B5563" />
    <rect x="392" y="270" width="114" height="5" rx="1" fill="#4B5563" />

    {/* Pinned Sticky Note */}
    <g transform="translate(396, 308) rotate(-2)">
      <rect x="3" y="3" width="104" height="86" fill="#1A1A1A" />
      <rect x="0" y="0" width="104" height="86" fill="#FEF08A" stroke="#1A1A1A" strokeWidth="2" />
      <rect x="0" y="0" width="104" height="14" fill="#FACC15" stroke="#1A1A1A" strokeWidth="1.5" />
      <rect x="10" y="26" width="82" height="5" rx="1" fill="#1A1A1A" />
      <rect x="10" y="38" width="70" height="5" rx="1" fill="#4B5563" />
      <rect x="10" y="50" width="76" height="5" rx="1" fill="#4B5563" />
      <rect x="10" y="62" width="48" height="5" rx="1" fill="#4B5563" />
    </g>

    {/* Collapsed Bookmark Star Note */}
    <g transform="translate(524, 344) rotate(2)">
      <rect x="2" y="2" width="78" height="24" rx="12" fill="#1A1A1A" />
      <rect x="0" y="0" width="78" height="24" rx="12" fill="#BAE6FD" stroke="#1A1A1A" strokeWidth="2" />
      <path d="M15 6L17 10L21 10.5L18 13.5L18.7 17.5L15 15.5L11.3 17.5L12 13.5L9 10.5L13 10L15 6Z" fill="#1A1A1A" />
      <rect x="26" y="10" width="38" height="4" rx="1" fill="#1A1A1A" />
    </g>

    {/* Freehand Cyan Ink Sketch */}
    <path d="M524 398C538 386 552 414 568 394C578 382 592 402 606 392" stroke="#06B6D4" strokeWidth="3" strokeLinecap="round" fill="none" />
  </svg>
);

export const ReaderNotebookUiSvg: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 540 360"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-full h-auto block ${className}`}
    role="img"
    aria-label="Zizhi E-Reader interface with Chapters and Highlights sidebar"
  >
    <rect x="8" y="8" width="526" height="346" fill="#1A1A1A" />
    <rect x="2" y="2" width="526" height="346" fill="#FAF7F0" stroke="#1A1A1A" strokeWidth="3.5" />

    {/* Left Sidebar (Chapters / Highlights) */}
    <rect x="2" y="2" width="156" height="346" fill="#FAF7F0" stroke="#1A1A1A" strokeWidth="3" />
    {/* Sidebar Tabs */}
    <rect x="2" y="2" width="78" height="36" fill="#22D3EE" stroke="#1A1A1A" strokeWidth="2.5" />
    <text x="16" y="23" fill="#1A1A1A" fontFamily="sans-serif" fontWeight="900" fontSize="8.5" letterSpacing="0.8">CHAPTERS</text>
    <rect x="80" y="2" width="78" height="36" fill="#FAF7F0" stroke="#1A1A1A" strokeWidth="2.5" />
    <text x="90" y="23" fill="#1A1A1A" fontFamily="sans-serif" fontWeight="900" fontSize="8.5" letterSpacing="0.8">HIGHLIGHTS</text>

    {/* Progress Box */}
    <rect x="14" y="52" width="132" height="34" fill="#CFFAFE" stroke="#1A1A1A" strokeWidth="2" />
    <text x="22" y="66" fill="#1A1A1A" fontFamily="sans-serif" fontWeight="900" fontSize="7.5">READING PROGRESS</text>
    <text x="118" y="66" fill="#1A1A1A" fontFamily="sans-serif" fontWeight="900" fontSize="7.5">68%</text>
    <rect x="22" y="73" width="116" height="6" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="1.5" />
    <rect x="22" y="73" width="78" height="6" fill="#06B6D4" />

    {/* Chapter List */}
    <rect x="14" y="102" width="104" height="6" rx="1" fill="#9CA3AF" />
    <rect x="14" y="122" width="116" height="6" rx="1" fill="#9CA3AF" />
    <rect x="10" y="138" width="140" height="22" fill="#FDE047" stroke="#1A1A1A" strokeWidth="2" />
    <rect x="18" y="146" width="110" height="6" rx="1" fill="#1A1A1A" />
    <rect x="14" y="174" width="96" height="6" rx="1" fill="#9CA3AF" />
    <rect x="14" y="194" width="122" height="6" rx="1" fill="#9CA3AF" />
    <rect x="14" y="214" width="88" height="6" rx="1" fill="#9CA3AF" />

    {/* Center Reader Column */}
    <rect x="158" y="2" width="370" height="38" fill="#FAF7F0" stroke="#1A1A1A" strokeWidth="2.5" />
    <rect x="174" y="17" width="84" height="7" fill="#1A1A1A" opacity="0.2" />
    <rect x="466" y="9" width="48" height="22" fill="#FDE047" stroke="#1A1A1A" strokeWidth="2" />
    <text x="476" y="23" fill="#1A1A1A" fontFamily="sans-serif" fontWeight="900" fontSize="8">NOTES</text>

    {/* Book Text Lines */}
    <rect x="192" y="68" width="150" height="10" fill="#1A1A1A" />
    <rect x="192" y="94" width="296" height="6" rx="1" fill="#374151" />
    <rect x="192" y="109" width="282" height="6" rx="1" fill="#374151" />
    <rect x="192" y="124" width="292" height="6" rx="1" fill="#374151" />
    <rect x="192" y="139" width="220" height="6" rx="1" fill="#374151" />

    {/* Highlighted Block + Floating Note */}
    <rect x="188" y="164" width="304" height="36" fill="#FEF08A" />
    <rect x="192" y="171" width="290" height="6" rx="1" fill="#1A1A1A" />
    <rect x="192" y="185" width="240" height="6" rx="1" fill="#1A1A1A" />

    {/* Marginalia / Side Note Card Attached */}
    <rect x="330" y="206" width="174" height="58" fill="#1A1A1A" />
    <rect x="326" y="202" width="174" height="58" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="2.5" />
    <rect x="326" y="202" width="174" height="16" fill="#FDE047" stroke="#1A1A1A" strokeWidth="2" />
    <text x="336" y="213" fill="#1A1A1A" fontFamily="sans-serif" fontWeight="900" fontSize="8">SIDE NOTE</text>
    <rect x="336" y="228" width="148" height="5" rx="1" fill="#1A1A1A" />
    <rect x="336" y="240" width="120" height="5" rx="1" fill="#4B5563" />

    {/* Lower Reader Lines */}
    <rect x="192" y="220" width="116" height="6" rx="1" fill="#4B5563" />
    <rect x="192" y="235" width="110" height="6" rx="1" fill="#4B5563" />
    <rect x="192" y="250" width="100" height="6" rx="1" fill="#4B5563" />
    <rect x="192" y="280" width="290" height="6" rx="1" fill="#6B7280" />
    <rect x="192" y="295" width="268" height="6" rx="1" fill="#6B7280" />
    <rect x="192" y="310" width="210" height="6" rx="1" fill="#6B7280" />
  </svg>
);

export const FlashcardsUiSvg: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 540 360"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-full h-auto block ${className}`}
    role="img"
    aria-label="Zizhi Quotes 3D Flashcard Review interface"
  >
    <rect x="8" y="8" width="526" height="346" fill="#1A1A1A" />
    <rect x="2" y="2" width="526" height="346" fill="#FAF7F0" stroke="#1A1A1A" strokeWidth="3.5" />

    {/* Header Bar matching QuotesView */}
    <text x="24" y="36" fill="#1A1A1A" fontFamily="sans-serif" fontWeight="900" fontSize="16" letterSpacing="-0.5">QUOTES</text>
    {/* Segmented Switcher */}
    <rect x="314" y="16" width="194" height="28" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="2.5" />
    <text x="328" y="33" fill="#1A1A1A" fontFamily="sans-serif" fontWeight="900" fontSize="8">ALL SAVED</text>
    <rect x="398" y="18" width="108" height="24" fill="#1A1A1A" />
    <text x="410" y="33" fill="#FFFFFF" fontFamily="sans-serif" fontWeight="900" fontSize="8">FLASHCARDS</text>
    <line x1="22" y1="52" x2="508" y2="52" stroke="#1A1A1A" strokeWidth="3" />

    {/* Card Counter */}
    <text x="116" y="74" fill="#1A1A1A" fontFamily="sans-serif" fontWeight="900" fontSize="9" letterSpacing="0.8">
      INDEX CARD 3 OF 14
    </text>
    <text x="342" y="74" fill="#6B7280" fontFamily="sans-serif" fontWeight="700" fontSize="8">
      [SPACE] TO FLIP
    </text>

    {/* Stacked Back Cards for 3D Depth */}
    <rect x="130" y="96" width="290" height="176" fill="#E0F2FE" stroke="#1A1A1A" strokeWidth="2.5" transform="rotate(2.5 275 184)" />
    <rect x="122" y="92" width="296" height="180" fill="#1A1A1A" />

    {/* Active 3D Flashcard Front */}
    <rect x="116" y="86" width="296" height="180" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="3.5" />
    <text x="134" y="108" fill="#06B6D4" fontFamily="sans-serif" fontWeight="900" fontSize="8" letterSpacing="1.2">
      FLASHCARD INDEX
    </text>
    <text x="344" y="108" fill="#EC4899" fontFamily="sans-serif" fontWeight="900" fontSize="8">
      FLIP CARD ↻
    </text>
    <line x1="134" y1="118" x2="394" y2="118" stroke="#E5E7EB" strokeWidth="1.5" />

    {/* Quote Lines on Card */}
    <text x="134" y="148" fill="#1A1A1A" fontFamily="serif" fontWeight="900" fontSize="24">“</text>
    <rect x="152" y="142" width="232" height="8" rx="1" fill="#1A1A1A" />
    <rect x="152" y="158" width="218" height="8" rx="1" fill="#1A1A1A" />
    <rect x="152" y="174" width="226" height="8" rx="1" fill="#1A1A1A" />
    <rect x="152" y="190" width="146" height="8" rx="1" fill="#374151" />

    {/* Card Footer */}
    <line x1="134" y1="234" x2="394" y2="234" stroke="#E5E7EB" strokeWidth="1.5" />
    <text x="134" y="250" fill="#6B7280" fontFamily="sans-serif" fontWeight="900" fontSize="7.5">ZIZHI INSIGHT CARD</text>
    <text x="322" y="250" fill="#9CA3AF" fontFamily="monospace" fontWeight="700" fontSize="7.5">KNOWLEDGE REVIEW</text>

    {/* Navigation Controls below Card */}
    {/* Prev */}
    <rect x="120" y="290" width="94" height="34" fill="#1A1A1A" />
    <rect x="116" y="286" width="94" height="34" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="3" />
    <text x="142" y="307" fill="#1A1A1A" fontFamily="sans-serif" fontWeight="900" fontSize="10">← PREV</text>

    {/* Flip */}
    <rect x="226" y="290" width="84" height="34" fill="#1A1A1A" />
    <rect x="222" y="286" width="84" height="34" fill="#EC4899" stroke="#1A1A1A" strokeWidth="3" />
    <text x="245" y="307" fill="#FFFFFF" fontFamily="sans-serif" fontWeight="900" fontSize="10">↻ FLIP</text>

    {/* Next */}
    <rect x="322" y="290" width="94" height="34" fill="#1A1A1A" />
    <rect x="318" y="286" width="94" height="34" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="3" />
    <text x="345" y="307" fill="#1A1A1A" fontFamily="sans-serif" fontWeight="900" fontSize="10">NEXT →</text>
  </svg>
);

export const AiLibrarianUiSvg: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 540 360"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-full h-auto block ${className}`}
    role="img"
    aria-label="Zizhi AI Librarian chat drawer interface"
  >
    {/* Background Shelf Hint */}
    <rect x="8" y="8" width="526" height="346" fill="#1A1A1A" />
    <rect x="2" y="2" width="526" height="346" fill="#F3EFE4" stroke="#1A1A1A" strokeWidth="3.5" />

    {/* Subtle Quotes Grid behind the Drawer */}
    <rect x="20" y="24" width="160" height="96" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="2" opacity="0.45" />
    <rect x="20" y="136" width="160" height="96" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="2" opacity="0.45" />
    <rect x="20" y="248" width="160" height="80" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="2" opacity="0.45" />

    {/* QuoteChat Drawer on Right */}
    <rect x="196" y="18" width="316" height="328" fill="#1A1A1A" />
    <rect x="190" y="12" width="316" height="328" fill="#FAF7F0" stroke="#1A1A1A" strokeWidth="3.5" />

    {/* Yellow Drawer Header */}
    <rect x="190" y="12" width="316" height="52" fill="#FDE047" stroke="#1A1A1A" strokeWidth="3.5" />
    {/* Mascot Avatar Circle */}
    <circle cx="218" cy="38" r="15" fill="#1A1A1A" />
    <text x="213" y="43" fill="#FDE047" fontFamily="sans-serif" fontWeight="900" fontSize="14">Z</text>
    <text x="242" y="35" fill="#1A1A1A" fontFamily="sans-serif" fontWeight="900" fontSize="12" letterSpacing="1">ZIZHI</text>
    <text x="242" y="48" fill="#1A1A1A" fontFamily="sans-serif" fontWeight="900" fontSize="7.5" letterSpacing="1" opacity="0.65">AI LIBRARIAN</text>

    {/* History & Close Buttons */}
    <rect x="434" y="25" width="26" height="26" fill="#1A1A1A" />
    <circle cx="447" cy="38" r="6" stroke="#FDE047" strokeWidth="2" />
    <rect x="468" y="25" width="26" height="26" fill="#1A1A1A" />
    <path d="M476 33L486 43M486 33L476 43" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />

    {/* User Chat Bubble */}
    <rect x="292" y="84" width="194" height="42" fill="#1A1A1A" />
    <rect x="288" y="80" width="194" height="42" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="2.5" />
    <rect x="302" y="93" width="166" height="6" rx="1" fill="#1A1A1A" />
    <rect x="342" y="105" width="126" height="6" rx="1" fill="#4B5563" />

    {/* Zizhi AI Response Bubble */}
    <rect x="210" y="142" width="256" height="122" fill="#1A1A1A" />
    <rect x="206" y="138" width="256" height="122" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="2.5" />
    <text x="220" y="156" fill="#D97706" fontFamily="sans-serif" fontWeight="900" fontSize="8" letterSpacing="0.8">SYNTHESIS FROM 3 BOOKS</text>
    <rect x="220" y="166" width="224" height="5.5" rx="1" fill="#1A1A1A" />
    <rect x="220" y="178" width="212" height="5.5" rx="1" fill="#374151" />
    <rect x="220" y="190" width="184" height="5.5" rx="1" fill="#374151" />

    {/* Cited Quote Snippet inside AI Bubble */}
    <rect x="220" y="206" width="224" height="40" fill="#FEF9C4" stroke="#1A1A1A" strokeWidth="1.8" />
    <rect x="230" y="216" width="196" height="5" rx="1" fill="#1A1A1A" />
    <rect x="230" y="228" width="132" height="4" rx="1" fill="#6B7280" />

    {/* Bottom Chat Input Bar */}
    <rect x="190" y="286" width="316" height="54" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="3.5" />
    <rect x="204" y="299" width="234" height="28" fill="#FAF7F0" stroke="#1A1A1A" strokeWidth="2" />
    <rect x="216" y="310" width="118" height="6" rx="1" fill="#9CA3AF" />
    <rect x="448" y="299" width="44" height="28" fill="#FDE047" stroke="#1A1A1A" strokeWidth="2.5" />
    <path d="M463 313H477M477 313L471 307M477 313L471 319" stroke="#1A1A1A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
