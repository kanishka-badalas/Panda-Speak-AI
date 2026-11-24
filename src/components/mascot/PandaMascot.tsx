import React from 'react';
import { motion } from 'framer-motion';
import { Volume2, Sparkles } from 'lucide-react';

export type MascotEmotion = 'idle' | 'happy' | 'encouraging' | 'thinking' | 'celebrating' | 'listening' | 'curious';

interface PandaMascotProps {
  emotion?: MascotEmotion;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  message?: string;
  highlightedWord?: string;
  onSpeak?: () => void;
  isSpeaking?: boolean;
  className?: string;
}

export const PandaMascot: React.FC<PandaMascotProps> = ({
  emotion = 'idle',
  size = 'md',
  message,
  highlightedWord,
  onSpeak,
  isSpeaking = false,
  className = '',
}) => {
  const sizeMap = {
    sm: { width: 90, height: 90 },
    md: { width: 140, height: 140 },
    lg: { width: 200, height: 200 },
    xl: { width: 260, height: 260 },
  };

  const currentSize = sizeMap[size];

  // Motion variants for mascot body
  const bodyVariants = {
    idle: {
      y: [0, -4, 0],
      transition: { repeat: Infinity, duration: 3, ease: 'easeInOut' },
    },
    happy: {
      y: [0, -8, 0],
      rotate: [0, -2, 2, 0],
      transition: { repeat: Infinity, duration: 1.2, ease: 'easeInOut' },
    },
    celebrating: {
      y: [0, -14, 0],
      scale: [1, 1.05, 1],
      transition: { repeat: Infinity, duration: 0.9, ease: 'easeOut' },
    },
    thinking: {
      rotate: [0, 3, 0],
      transition: { repeat: Infinity, duration: 2.5, ease: 'easeInOut' },
    },
    listening: {
      scale: [1, 1.03, 1],
      transition: { repeat: Infinity, duration: 1, ease: 'easeInOut' },
    },
    curious: {
      rotate: [0, 4, -4, 0],
      transition: { repeat: Infinity, duration: 2.2, ease: 'easeInOut' },
    },
    encouraging: {
      y: [0, -5, 0],
      rotate: [0, -1, 1, 0],
      transition: { repeat: Infinity, duration: 2, ease: 'easeInOut' },
    },
  };

  return (
    <div className={`relative flex flex-col items-center ${className}`}>
      {/* Speech Bubble */}
      {message && (
        <motion.div
          initial={{ opacity: 0, y: 10, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          className="relative mb-3 max-w-sm rounded-2xl border-2 border-panda-border bg-panda-card px-4 py-3 shadow-duo-card"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-semibold leading-relaxed text-gray-100">
              {highlightedWord ? (
                message.split(' ').map((w, idx) => {
                  const cleanW = w.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"']/g, '');
                  const cleanH = highlightedWord.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"']/g, '');
                  const isMatch = cleanW.toLowerCase() === cleanH.toLowerCase();

                  return (
                    <span
                      key={idx}
                      className={
                        isMatch
                          ? 'rounded bg-panda-green/30 px-1 font-bold text-panda-green-light underline decoration-panda-green decoration-2'
                          : ''
                      }
                    >
                      {w}{' '}
                    </span>
                  );
                })
              ) : (
                message
              )}
            </p>
            {onSpeak && (
              <button
                onClick={onSpeak}
                aria-label="Listen to Bao"
                className={`flex-shrink-0 rounded-full p-1.5 transition-colors ${
                  isSpeaking
                    ? 'bg-panda-green text-white animate-pulse'
                    : 'bg-panda-border text-gray-300 hover:bg-panda-green hover:text-white'
                }`}
              >
                <Volume2 className="h-4 w-4" />
              </button>
            )}
          </div>
          {/* Arrow pointing down to Bao */}
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-panda-card border-r-2 border-b-2 border-panda-border rotate-45" />
        </motion.div>
      )}

      {/* SVG Panda Container */}
      <motion.div
        variants={bodyVariants}
        animate={emotion}
        className="relative cursor-pointer select-none"
        style={{ width: currentSize.width, height: currentSize.height }}
      >
        <svg
          viewBox="0 0 200 200"
          className="w-full h-full filter drop-shadow-lg"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Ears */}
          <circle cx="50" cy="50" r="28" fill="#141F23" />
          <circle cx="50" cy="50" r="16" fill="#2B3B46" opacity="0.6" />
          <circle cx="150" cy="50" r="28" fill="#141F23" />
          <circle cx="150" cy="50" r="16" fill="#2B3B46" opacity="0.6" />

          {/* Listening DJ Headphones */}
          {emotion === 'listening' && (
            <g>
              <path
                d="M 40 85 A 65 65 0 0 1 160 85"
                fill="none"
                stroke="#58CC02"
                strokeWidth="10"
                strokeLinecap="round"
              />
              <rect x="24" y="70" width="22" height="36" rx="8" fill="#58CC02" />
              <rect x="154" y="70" width="22" height="36" rx="8" fill="#58CC02" />
              <circle cx="35" cy="88" r="4" fill="#FFFFFF" />
              <circle cx="165" cy="88" r="4" fill="#FFFFFF" />
            </g>
          )}

          {/* Body */}
          <ellipse cx="100" cy="148" rx="60" ry="46" fill="#FFFFFF" />
          {/* Dark Arms */}
          <ellipse cx="44" cy="140" rx="16" ry="24" fill="#141F23" transform="rotate(15 44 140)" />
          <ellipse cx="156" cy="140" rx="16" ry="24" fill="#141F23" transform="rotate(-15 156 140)" />

          {/* Head */}
          <ellipse cx="100" cy="100" rx="65" ry="58" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />

          {/* Eye Patches */}
          <ellipse cx="70" cy="95" rx="20" ry="24" fill="#141F23" transform="rotate(-18 70 95)" />
          <ellipse cx="130" cy="95" rx="20" ry="24" fill="#141F23" transform="rotate(18 130 95)" />

          {/* Eyes according to emotion */}
          {emotion === 'happy' || emotion === 'celebrating' ? (
            // Joyful curved squinting eyes
            <g stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" fill="none">
              <path d="M 60 96 Q 70 85 80 96" />
              <path d="M 120 96 Q 130 85 140 96" />
            </g>
          ) : emotion === 'thinking' ? (
            // Eyes looking upwards
            <g>
              <circle cx="70" cy="90" r="8" fill="#FFFFFF" />
              <circle cx="70" cy="88" r="4.5" fill="#141F23" />
              <circle cx="130" cy="90" r="8" fill="#FFFFFF" />
              <circle cx="130" cy="88" r="4.5" fill="#141F23" />
            </g>
          ) : (
            // Big cute eyes with shine
            <g>
              <circle cx="70" cy="96" r="9" fill="#1E293B" />
              <circle cx="68" cy="93" r="3.5" fill="#FFFFFF" />
              <circle cx="73" cy="98" r="1.5" fill="#FFFFFF" />

              <circle cx="130" cy="96" r="9" fill="#1E293B" />
              <circle cx="128" cy="93" r="3.5" fill="#FFFFFF" />
              <circle cx="133" cy="98" r="1.5" fill="#FFFFFF" />
            </g>
          )}

          {/* Cheeks Blush */}
          <ellipse cx="50" cy="115" rx="9" ry="5" fill="#FF8BA7" opacity="0.5" />
          <ellipse cx="150" cy="115" rx="9" ry="5" fill="#FF8BA7" opacity="0.5" />

          {/* Nose */}
          <ellipse cx="100" cy="110" rx="9" ry="6" fill="#141F23" />
          <circle cx="98" cy="108" r="2" fill="#FFFFFF" opacity="0.8" />

          {/* Mouth */}
          {emotion === 'happy' || emotion === 'celebrating' ? (
            <path
              d="M 90 120 Q 100 134 110 120"
              fill="#FF4B4B"
              stroke="#141F23"
              strokeWidth="2.5"
            />
          ) : (
            <path
              d="M 92 118 Q 100 125 108 118"
              fill="none"
              stroke="#141F23"
              strokeWidth="3"
              strokeLinecap="round"
            />
          )}

          {/* Emerald Bamboo Vest / Scarf Collar */}
          <path
            d="M 68 140 C 85 155, 115 155, 132 140 C 130 162, 70 162, 68 140 Z"
            fill="#58CC02"
          />
          <circle cx="100" cy="148" r="4" fill="#FFC800" />

          {/* Prop: Bamboo Stalk for Encouraging mode */}
          {emotion === 'encouraging' && (
            <g transform="translate(145, 100) rotate(-15)">
              <rect x="0" y="0" width="8" height="50" rx="4" fill="#89E219" />
              <line x1="0" y1="18" x2="8" y2="18" stroke="#46A302" strokeWidth="2" />
              <line x1="0" y1="34" x2="8" y2="34" stroke="#46A302" strokeWidth="2" />
              {/* Leaves */}
              <ellipse cx="-4" cy="15" rx="7" ry="3" fill="#58CC02" transform="rotate(-30 -4 15)" />
              <ellipse cx="12" cy="30" rx="7" ry="3" fill="#58CC02" transform="rotate(30 12 30)" />
            </g>
          )}

          {/* Thought bubble icon for Thinking mode */}
          {emotion === 'thinking' && (
            <g transform="translate(145, 30)">
              <circle cx="0" cy="0" r="14" fill="#FFC800" />
              <text x="0" y="5" textAnchor="middle" fill="#141F23" fontSize="16" fontWeight="bold">?</text>
            </g>
          )}
        </svg>

        {/* Floating Sparkles when Celebrating */}
        {emotion === 'celebrating' && (
          <div className="absolute -top-3 -right-3 text-panda-yellow animate-bounce">
            <Sparkles className="h-6 w-6" />
          </div>
        )}
      </motion.div>
    </div>
  );
};
