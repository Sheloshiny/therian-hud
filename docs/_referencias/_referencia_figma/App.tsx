'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { YouTubePlayer } from './components/YouTubePlayer';
import { MixerChannel } from './components/MixerChannel';
import { VideoInput } from './components/VideoInput';
import { NightclubParticles } from './components/NightclubParticles';
import { DiscoBall } from './components/DiscoBall';
import svgPaths from "./imports/svg-4p0hj7991w";
import imgScreenshot20250702At2041391 from "figma:asset/39d5a03c25f69f06e552a26171f22bc475c36bb2.png";
import logoImage from 'figma:asset/69542904f30bd3ac0ef0e96b1d4a2895da9beb9d.png';

interface PlayerState {
  player: any;
  volume: number;
  speed: number;
  videoId: string | null;
  isReady: boolean;
  isPlaying: boolean;
  lastUpdated: number;
  startTime?: number;
  hasError?: boolean;
  errorMessage?: string;
  currentTime?: number;
  duration?: number;
  loopStart?: number;
  loopInterval?: NodeJS.Timeout;
}

interface ChannelSettings {
  volume: number;
  speed: number;
  isMuted: boolean;
  isLooping: boolean;
  loopDuration: number;
}

interface DemoVideo {
  videoId: string;
  startTime?: number;
  title?: string;
}

// Neobrutalism-style Button Component
function NeoBrutalButton({ 
  children, 
  onClick, 
  variant = "primary", 
  size = "md", 
  className = "",
  ...props 
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "outline";
  size?: "sm" | "md" | "lg";
  className?: string;
  [key: string]: any;
}) {
  const baseClasses = "border-2 border-black font-['Space_Grotesk',_sans-serif] font-bold transition-all duration-200 ease-out transform active:translate-x-1 active:translate-y-1 active:shadow-none";
  
  const variantClasses = {
    primary: "bg-[#da1e7c] text-white shadow-[2px_2px_0px_0px_#000000] hover:shadow-[3px_3px_0px_0px_#000000]",
    secondary: "bg-white text-black shadow-[2px_2px_0px_0px_#000000] hover:shadow-[3px_3px_0px_0px_#000000]",
    outline: "bg-transparent border-[#da1e7c] text-[#da1e7c] shadow-[2px_2px_0px_0px_#da1e7c] hover:shadow-[3px_3px_0px_0px_#da1e7c]"
  };
  
  const sizeClasses = {
    sm: "px-2 py-1 text-xs",
    md: "px-3 py-1 text-sm",
    lg: "px-4 py-2 text-base"
  };
  
  return (
    <button
      onClick={onClick}
      className={`${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

// Neobrutalism-style Slider Component
function NeoBrutalSlider({
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  className = ""
}: {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number) => void;
  className?: string;
}) {
  const percentage = ((value - min) / (max - min)) * 100;
  
  return (
    <div className={`relative w-full ${className}`}>
      <div className="h-3 bg-white border-2 border-black shadow-[2px_2px_0px_0px_#000000] relative">
        <div 
          className="h-full bg-[#da1e7c] transition-all duration-200"
          style={{ width: `${percentage}%` }}
        />
        <div 
          className="absolute top-[-2px] w-5 h-5 bg-white border-2 border-black shadow-[1px_1px_0px_0px_#000000] cursor-pointer hover:shadow-[2px_2px_0px_0px_#000000] transition-all duration-200"
          style={{ left: `${percentage}%`, transform: 'translateX(-50%)' }}
          onMouseDown={(e) => {
            const slider = e.currentTarget.parentElement;
            const rect = slider!.getBoundingClientRect();
            const handleMouseMove = (e: MouseEvent) => {
              const x = e.clientX - rect.left;
              const newPercentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
              const newValue = Math.round(((newPercentage / 100) * (max - min) + min) / step) * step;
              onChange(newValue);
            };
            const handleMouseUp = () => {
              document.removeEventListener('mousemove', handleMouseMove);
              document.removeEventListener('mouseup', handleMouseUp);
            };
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
          }}
        />
      </div>
    </div>
  );
}

// YouTube Video Frame Component
function YouTubeFrame({ videoId, startTime, onReady, onError, onStateChange, channelNumber }: {
  videoId: string;
  startTime: number;
  onReady: (player: any) => void;
  onError: (errorCode: number) => void;
  onStateChange: (event: any) => void;
  channelNumber: number;
}) {
  return (
    <div className="youtube-frame h-[200px] w-full relative bg-black border-2 border-black shadow-[3px_3px_0px_0px_#000000] overflow-hidden">
      {videoId ? (
        <YouTubePlayer
          key={`ch${channelNumber}-${videoId}-t${startTime}`}
          videoId={videoId}
          startTime={startTime}
          onReady={onReady}
          onError={onError}
          onStateChange={onStateChange}
          className="w-full h-full"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-white">
          <div className="text-center">
            <div className="text-[20px] mb-1 opacity-50">🎵</div>
            <p className="text-[17px] font-['Space_Grotesk',_sans-serif] font-medium">Load video</p>
          </div>
        </div>
      )}
    </div>
  );
}

// Play Button Component
function PlayButton({ onClick, isPlaying }: { onClick: () => void; isPlaying: boolean }) {
  return (
    <NeoBrutalButton
      onClick={onClick}
      variant={isPlaying ? "primary" : "secondary"}
      size="sm"
      className="h-8 px-2 flex items-center gap-2"
    >
      <svg className="w-4 h-4" fill="none" preserveAspectRatio="none" viewBox="0 0 24 24">
        <path 
          d={isPlaying ? "M6 19h4V5H6v14zm8-14v14h4V5h-4z" : svgPaths.p3a3e7400} 
          fill="currentColor" 
        />
      </svg>
    </NeoBrutalButton>
  );
}

// Channel Controls Component
function ChannelControls({ channelNumber, currentTime, duration, isPlaying, onPlay }: {
  channelNumber: number;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  onPlay: () => void;
}) {
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex items-center gap-2 w-full">
      <PlayButton onClick={onPlay} isPlaying={isPlaying} />
      <div className="flex-1 font-['Space_Grotesk',_sans-serif] font-medium text-[#424242] text-[14px] text-center tracking-[0.5px]">
        <p className="leading-[18px] whitespace-pre">{formatTime(currentTime)} / {formatTime(duration)}</p>
      </div>
    </div>
  );
}

// Upload Field Component
function UploadField({ channelNumber, onVideoLoad }: {
  channelNumber: number;
  onVideoLoad: (videoId: string, startTime: number) => void;
}) {
  // User-provided curated video list (excluding videos with embedding restrictions)
  const randomVideoList = [
    { videoId: 'JhfUZJXYtQQ', startTime: 0, title: 'Random Video 1' },
    { videoId: '27zx1ZV7nHQ', startTime: 11, title: 'Random Video 2' },
    { videoId: 'znW8Zf6jvGg', startTime: 0, title: 'Random Video 3' },
    { videoId: 'j_QLzthSkfM', startTime: 0, title: 'Random Video 4' },
    { videoId: 'EvwJcC5I1C8', startTime: 39, title: 'Random Video 5' },
    { videoId: 'WcZWSfKJ--8', startTime: 0, title: 'Random Video 6' },
    { videoId: '9Jn0PmbgWWE', startTime: 0, title: 'Random Video 7' },
    { videoId: '5IsSpAOD6K8', startTime: 0, title: 'Random Video 8' },
    { videoId: '_fx5pa2r_lo', startTime: 0, title: 'Random Video 9' },
    { videoId: 'dFggLJxv9zA', startTime: 0, title: 'Random Video 10' },
    { videoId: 'TUvwpqSlKyc', startTime: 0, title: 'Random Video 11' },
    { videoId: 'DpCJrfQiaA0', startTime: 0, title: 'Random Video 12' },
    { videoId: 'zTiEQB67HOs', startTime: 0, title: 'Random Video 13' },
    { videoId: 'lhAr_UeroCk', startTime: 0, title: 'Random Video 14' },
    { videoId: 'kqB5ign5i_g', startTime: 69, title: 'Random Video 15' },
    { videoId: 'ykPXNhqQM8E', startTime: 0, title: 'Random Video 16' },
    { videoId: 'AC672VUs22g', startTime: 0, title: 'Random Video 17' },
    { videoId: 'esfSH6qmuH0', startTime: 0, title: 'Random Video 18' },
    { videoId: 'a8K6QUPmv8Q', startTime: 0, title: 'Random Video 19' }
  ];

  const handleRandomVideo = () => {
    const randomVideo = randomVideoList[Math.floor(Math.random() * randomVideoList.length)];
    onVideoLoad(randomVideo.videoId, randomVideo.startTime);
    console.log(`🎲 Random video loaded for Channel ${channelNumber}: ${randomVideo.title}`);
  };

  return (
    <div className="w-full">
      <VideoInput
        channelNumber={channelNumber}
        onVideoLoad={onVideoLoad}
        onRandomVideo={handleRandomVideo}
      />
    </div>
  );
}

// Slider Component
function DJSlider({ label, value, min = 0, max = 100, step = 1, onChange, showIcon = false }: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number) => void;
  showIcon?: boolean;
}) {
  return (
    <div className="w-full py-1 mb-4">
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-1">
          <span className="font-['Space_Grotesk',_sans-serif] font-semibold text-[#424242] text-[14px] tracking-[0.5px]">{label}</span>
          {showIcon && (
            <div className="w-[16px] h-[16px]">
              <svg className="w-full h-full" fill="none" preserveAspectRatio="none" viewBox="0 0 18 18">
                <path d={svgPaths.p1f779080} fill="#424242" />
              </svg>
            </div>
          )}
        </div>
        <span className="font-['Space_Grotesk',_sans-serif] font-bold text-[#424242] text-[14px] tracking-[0.5px]">
          {label === 'Speed' ? `${value}x` : `${value}%`}
        </span>
      </div>
      <div className="w-full">
        <NeoBrutalSlider
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={onChange}
          className="w-full"
        />
      </div>
    </div>
  );
}

// Button Group Component
function ButtonGroup({ options, activeOption, onChange }: {
  options: string[];
  activeOption: string;
  onChange: (option: string) => void;
}) {
  return (
    <div className="flex w-full gap-1">
      {options.map((option) => (
        <NeoBrutalButton
          key={option}
          onClick={() => onChange(option)}
          variant={activeOption === option ? "primary" : "secondary"}
          size="sm"
          className="flex-1 h-7 px-2"
        >
          <span className="font-['Space_Grotesk',_sans-serif] font-bold text-[11px] tracking-[1.25px] uppercase">
            {option}
          </span>
        </NeoBrutalButton>
      ))}
    </div>
  );
}

// Channel Component
function Channel({ 
  channelNumber, 
  title, 
  videoId, 
  startTime, 
  settings,
  playerState,
  onVideoLoad,
  onPlayerReady,
  onPlayerError,
  onPlayerStateChange,
  onSettingsChange,
  onChannelPlay,
  onQuickSeek
}: {
  channelNumber: number;
  title: string;
  videoId: string;
  startTime: number;
  settings: ChannelSettings;
  playerState?: PlayerState;
  onVideoLoad: (videoId: string, startTime: number) => void;
  onPlayerReady: (player: any) => void;
  onPlayerError: (errorCode: number) => void;
  onPlayerStateChange: (event: any) => void;
  onSettingsChange: (settings: Partial<ChannelSettings>) => void;
  onChannelPlay: () => void;
  onQuickSeek: (seconds: number) => void;
}) {
  return (
    <div className="channel-container bg-[yellow] border-2 border-black shadow-[4px_4px_0px_0px_#000000] p-2 flex gap-4 items-start justify-center overflow-clip">
      {/* Left Column - Video and Controls */}
      <div className="flex flex-col gap-2 w-[60%]">
        <YouTubeFrame
          videoId={videoId}
          startTime={startTime}
          onReady={onPlayerReady}
          onError={onPlayerError}
          onStateChange={onPlayerStateChange}
          channelNumber={channelNumber}
        />
        <div className="px-2">
          <div className="mb-2">
            <ChannelControls
              channelNumber={channelNumber}
              currentTime={playerState?.currentTime || 0}
              duration={playerState?.duration || 0}
              isPlaying={playerState?.isPlaying || false}
              onPlay={onChannelPlay}
            />
          </div>
          <UploadField channelNumber={channelNumber} onVideoLoad={onVideoLoad} />
        </div>
      </div>

      {/* Right Column - DJ Controls */}
      <div className="dj-controls-width flex flex-col gap-1 w-[40%]">
        <DJSlider
          label="Volume"
          value={settings.volume}
          min={0}
          max={100}
          step={1}
          onChange={(value) => onSettingsChange({ volume: value })}
          showIcon={true}
        />
        
        <div className="border-2 border-black shadow-[2px_2px_0px_0px_#000000] bg-white p-3 w-full">
          <div className="mb-2">
            <DJSlider
              label="Speed"
              value={settings.speed}
              min={0.25}
              max={2}
              step={0.25}
              onChange={(value) => onSettingsChange({ speed: value })}
            />
          </div>
          
          <div className="mb-2">
            <div className="font-['Space_Grotesk',_sans-serif] font-bold text-[14px] text-black mb-1">
              <p>Looper</p>
            </div>
            <ButtonGroup
              options={['OFF', '1s', '4s', '10s']}
              activeOption={settings.isLooping ? `${settings.loopDuration}s` : 'OFF'}
              onChange={(option) => {
                if (option === 'OFF') {
                  onSettingsChange({ isLooping: false });
                } else {
                  const duration = parseInt(option.replace('s', ''));
                  onSettingsChange({ isLooping: true, loopDuration: duration });
                }
              }}
            />
          </div>
          
          <div>
            <div className="font-['Space_Grotesk',_sans-serif] font-bold text-[14px] text-black mb-1">
              <p>Quick Seek</p>
            </div>
            <ButtonGroup
              options={['-10s', '-5s', '+5s', '+10s']}
              activeOption=""
              onChange={(option) => {
                // Parse the time value from the button option
                let seconds = 0;
                if (option === '-10s') seconds = -10;
                else if (option === '-5s') seconds = -5;
                else if (option === '+5s') seconds = 5;
                else if (option === '+10s') seconds = 10;
                
                onQuickSeek(seconds);
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// Mixer Controls Component
function MixerControls({ 
  masterVolume, 
  crossFaderValue, 
  isGlobalPlay,
  showPlayAllIntro,
  isClubMode,
  onMasterVolumeChange, 
  onCrossFaderChange, 
  onGlobalPlay,
  onClubToggle
}: {
  masterVolume: number;
  crossFaderValue: number;
  isGlobalPlay: boolean;
  showPlayAllIntro: boolean;
  isClubMode: boolean;
  onMasterVolumeChange: (value: number) => void;
  onCrossFaderChange: (value: number) => void;
  onGlobalPlay: () => void;
  onClubToggle: () => void;
}) {
  // Function to get crossfader status text with plain language
  const getCrossfaderStatus = (value: number): string => {
    if (value >= 45 && value <= 55) {
      return "Centered";
    } else if (value < 45) {
      // Left side bias
      if (value <= 15) return "L Heavy";
      else if (value <= 35) return "L Medium";
      else return "L Light";
    } else {
      // Right side bias
      if (value >= 85) return "R Heavy";
      else if (value >= 65) return "R Medium";
      else return "R Light";
    }
  };

  return (
    <div className="mixer-controls border-2 border-black shadow-[4px_4px_0px_0px_#000000] bg-white p-2 w-full max-w-[160px] mx-auto h-full flex flex-col gap-2 items-center justify-start mb-8">
      <div className="font-['Space_Grotesk',_sans-serif] font-black text-[16px] text-black text-center">
        <p className="mb-16">Mixer Controls</p>
      </div>
      
      <NeoBrutalButton
        onClick={onGlobalPlay}
        variant={isGlobalPlay ? "primary" : "secondary"}
        size="lg"
        className={`h-8 px-3 flex items-center gap-1 mb-8 ${showPlayAllIntro ? 'play-all-intro' : ''}`}
      >
        <svg className="w-4 h-4" fill="none" preserveAspectRatio="none" viewBox="0 0 24 24">
          <path 
            d={isGlobalPlay ? "M6 19h4V5H6v14zm8-14v14h4V5h-4z" : svgPaths.p3a3e7400} 
            fill="currentColor" 
          />
        </svg>
        <span className="font-['Space_Grotesk',_sans-serif] font-bold text-[12px] tracking-[1.25px] uppercase">
          {isGlobalPlay ? 'Pause All' : 'Play All'}
        </span>
      </NeoBrutalButton>
      
      <div className="w-full">
        <DJSlider
          label="Mast VOL"
          value={masterVolume}
          min={0}
          max={100}
          step={1}
          onChange={onMasterVolumeChange}
          showIcon={true}
        />
      </div>
      
      <div className="w-full mb-8">
        <div className="mb-2">
          <div className="font-['Space_Grotesk',_sans-serif] font-semibold text-[#424242] text-[14px] tracking-[0.5px] mb-1">
            <p className="text-center">Crossfader</p>
          </div>
          <div className="flex justify-between">
            <span className="font-['Space_Grotesk',_sans-serif] font-medium text-[#424242] text-[13px] tracking-[0.5px]">Left</span>
            <span className="font-['Space_Grotesk',_sans-serif] font-medium text-[#424242] text-[13px] tracking-[0.5px]">Right</span>
          </div>
        </div>
        <div className="w-full mb-2">
          <NeoBrutalSlider
            value={crossFaderValue}
            min={0}
            max={100}
            step={1}
            onChange={onCrossFaderChange}
            className="w-full"
          />
        </div>
        {/* Crossfader Status Indicator */}
        <div className="text-center">
          <div className="font-['Space_Grotesk',_sans-serif] font-medium text-[#424242] text-[12px] tracking-[0.5px]">
            <p>{getCrossfaderStatus(crossFaderValue)}</p>
          </div>
        </div>
      </div>
      
      <NeoBrutalButton 
        variant={isClubMode ? "primary" : "outline"} 
        size="sm" 
        className="h-8 px-2 flex items-center"
        onClick={onClubToggle}
      >
        <span className="font-['Space_Grotesk',_sans-serif] font-bold text-[11px] tracking-[1.25px] uppercase">
          Club Mode
        </span>
      </NeoBrutalButton>
    </div>
  );
}

export default function App() {
  // Player states
  const [players, setPlayers] = useState<{ [key: number]: PlayerState }>({});
  
  // Channel settings
  const [channelSettings, setChannelSettings] = useState<{ [key: number]: ChannelSettings }>({
    1: { volume: 70, speed: 1, isMuted: false, isLooping: false, loopDuration: 4 },
    2: { volume: 65, speed: 1, isMuted: false, isLooping: true, loopDuration: 4 },
    3: { volume: 48, speed: 1, isMuted: false, isLooping: false, loopDuration: 4 },
    4: { volume: 48, speed: 2, isMuted: false, isLooping: true, loopDuration: 10 }
  });
  
  // Video IDs and titles
  const [videoData, setVideoData] = useState({
    1: { videoId: '0J2QdDbelmY', startTime: 4, title: 'The White Stripes - Seven Nation Army' },
    2: { videoId: 'XebF2cgmFmU', startTime: 44, title: 'eating a meal... a succulent chinese meal...' },
    3: { videoId: 'fe4EK4HSPkI', startTime: 70, title: 'Kids – MGMT' },
    4: { videoId: 'yBLdQ1a4-JI', startTime: 13, title: 'AHHHHH' }
  });
  
  // Global controls
  const [masterVolume, setMasterVolume] = useState(75);
  const [crossFaderValue, setCrossFaderValue] = useState(50);
  const [isGlobalPlay, setIsGlobalPlay] = useState(false);
  const [showPlayAllIntro, setShowPlayAllIntro] = useState(true);
  const [isClubMode, setIsClubMode] = useState(false);

  // Auto-load demo videos on app start (paused by default)
  useEffect(() => {
    console.log('🚀 SMART AUTO-PLAY PREVENTION ACTIVE');
    console.log('🔇 Videos start muted then unmuted after pause confirmation');
    console.log('⏸️ Multiple pause attempts during initialization only');
    console.log('🎛️ User controls (Play All, individual play buttons) work without interference');
    console.log('🎯 Demo videos loading: Seven Nation Army, Chinese Meal, Kids by MGMT, AHHHHH');
    console.log('✅ Perfect balance: no auto-play on load, full user control after load');
    console.log('💫 Play All button pulsing to guide first interaction');
    
    // Log initial loop settings for debugging
    console.log('🔄 LOOP SETTINGS CONFIGURED:');
    console.log(`   • Channel 1: ${channelSettings[1]?.isLooping ? `${channelSettings[1].loopDuration}s loop` : 'No loop'}`);
    console.log(`   • Channel 2: ${channelSettings[2]?.isLooping ? `${channelSettings[2].loopDuration}s loop` : 'No loop'} ${channelSettings[2]?.isLooping ? '✓' : ''}`);
    console.log(`   • Channel 3: ${channelSettings[3]?.isLooping ? `${channelSettings[3].loopDuration}s loop` : 'No loop'}`);
    console.log(`   • Channel 4: ${channelSettings[4]?.isLooping ? `${channelSettings[4].loopDuration}s loop` : 'No loop'} ${channelSettings[4]?.isLooping ? '✓' : ''}`);
    console.log('🎵 Channels 2 & 4 will auto-loop when Play All is pressed!');
    
    // Stop intro animation after 20 seconds if user hasn't clicked yet
    const introTimeout = setTimeout(() => {
      if (showPlayAllIntro) {
        setShowPlayAllIntro(false);
        console.log('⏰ Auto-stopping Play All intro animation after 20 seconds');
      }
    }, 20000);
    
    return () => clearTimeout(introTimeout);
  }, [channelSettings]);

  // Time tracking for all players
  useEffect(() => {
    const interval = setInterval(() => {
      Object.entries(players).forEach(([channelNumber, playerState]) => {
        if (playerState?.isReady && !playerState.hasError && playerState.player) {
          try {
            // Enhanced null checks for player and player methods
            if (!playerState.player || 
                typeof playerState.player.getCurrentTime !== 'function' || 
                typeof playerState.player.getDuration !== 'function') {
              return;
            }
            
            // Additional safety check - ensure player object still exists
            if (playerState.player === null || playerState.player === undefined) {
              console.warn(`⚠️ Player object is null for Channel ${channelNumber}`);
              return;
            }
            
            const currentTime = playerState.player.getCurrentTime();
            const duration = playerState.player.getDuration();
            
            // Validate the time values before updating state
            if (typeof currentTime === 'number' && !isNaN(currentTime) && currentTime >= 0 &&
                typeof duration === 'number' && !isNaN(duration) && duration > 0) {
              setPlayers(prev => ({
                ...prev,
                [parseInt(channelNumber)]: {
                  ...prev[parseInt(channelNumber)],
                  currentTime,
                  duration
                }
              }));
            }
          } catch (error) {
            // More detailed error logging for debugging
            if (error instanceof TypeError) {
              if (error.message.includes('null')) {
                console.warn(`⚠️ Time tracking: null reference error in Channel ${channelNumber} - ${error.message}`);
              } else if (error.message.includes('undefined')) {
                console.warn(`⚠️ Time tracking: undefined reference error in Channel ${channelNumber} - ${error.message}`);
              } else {
                console.warn(`⚠️ Time tracking: type error in Channel ${channelNumber}:`, error.message);
              }
            } else {
              console.warn(`⚠️ Time tracking: unexpected error in Channel ${channelNumber}:`, error);
            }
          }
        }
      });
    }, 1000); // Update every second

    return () => clearInterval(interval);
  }, [players]);

  // Cleanup loop intervals on unmount
  useEffect(() => {
    return () => {
      Object.values(players).forEach(playerState => {
        if (playerState?.loopInterval) {
          clearInterval(playerState.loopInterval);
        }
      });
    };
  }, []);

  // Video load callback
  const handleVideoLoad = useCallback((channelNumber: number, videoId: string, startTime: number = 0) => {
    setVideoData(prev => ({
      ...prev,
      [channelNumber]: { ...prev[channelNumber], videoId, startTime }
    }));
  }, []);

  // Player ready callback
  const handlePlayerReady = useCallback((channelNumber: number, player: any) => {
    console.log(`✅ Player ${channelNumber} is ready and configured`);
    
    setPlayers(prev => ({
      ...prev,
      [channelNumber]: {
        ...prev[channelNumber],
        player,
        isReady: true,
        isPlaying: false,
        hasError: false,
        errorMessage: '',
        lastUpdated: Date.now()
      }
    }));

    // Apply initial volume and speed settings
    setTimeout(() => {
      try {
        const channelSetting = channelSettings[channelNumber];
        
        // Apply volume
        const channelVolume = channelSetting?.volume || 50;
        const leftWeight = (100 - crossFaderValue) / 100;
        const rightWeight = crossFaderValue / 100;
        const crossfadeMultiplier = channelNumber <= 2 ? leftWeight : rightWeight;
        const finalVolume = (channelVolume * masterVolume * crossfadeMultiplier) / 100;
        
        player.setVolume(finalVolume);
        console.log(`🔊 Set initial volume for Channel ${channelNumber} to ${finalVolume}%`);
        
        // Apply speed
        const channelSpeed = channelSetting?.speed || 1;
        player.setPlaybackRate(channelSpeed);
        console.log(`⚡ Set initial speed for Channel ${channelNumber} to ${channelSpeed}x`);
        
      } catch (error) {
        console.warn(`⚠️ Error setting initial settings for channel ${channelNumber}:`, error);
      }
    }, 100);
  }, [channelSettings, masterVolume, crossFaderValue]);

  // Player error callback
  const handlePlayerError = useCallback((channelNumber: number, errorCode: number) => {
    let errorMessage = '';
    
    switch (errorCode) {
      case 2:
        errorMessage = 'Invalid video ID';
        break;
      case 5:
        errorMessage = 'HTML5 player error';
        break;
      case 100:
        errorMessage = 'Video not found';
        break;
      case 101:
      case 150:
        errorMessage = 'Video cannot be embedded (restricted by owner)';
        break;
      default:
        errorMessage = `Unknown error (${errorCode})`;
    }
    
    console.error(`❌ Player ${channelNumber} error: ${errorCode} - ${errorMessage}`);
    
    // Update player state to reflect error
    setPlayers(prev => ({
      ...prev,
      [channelNumber]: {
        ...prev[channelNumber],
        hasError: true,
        errorMessage,
        isPlaying: false,
        isReady: false
      }
    }));
    
    // If this is an embedding restriction error, suggest using the random button
    if (errorCode === 101 || errorCode === 150) {
      console.log(`💡 Suggestion: Try clicking the Random button (🎲) to load a different video for Channel ${channelNumber}`);
    }
  }, []);

  // Handle looping functionality - get current player state when called
  const activateLoopForChannel = useCallback((channelNumber: number, settings: ChannelSettings) => {
    // Get current player state at time of call, not from closure
    setPlayers(currentPlayers => {
      const playerState = currentPlayers[channelNumber];
      if (!playerState?.isReady || !playerState.player) {
        console.warn(`⚠️ Loop activation failed - Channel ${channelNumber} player not ready (ready: ${playerState?.isReady}, hasPlayer: ${!!playerState?.player})`);
        return currentPlayers;
      }

      // Clear existing loop interval
      if (playerState.loopInterval) {
        clearInterval(playerState.loopInterval);
        console.log(`🧹 Cleared existing loop interval for Channel ${channelNumber}`);
      }

      if (settings.isLooping) {
        console.log(`🔄 Attempting to start ${settings.loopDuration}s loop for Channel ${channelNumber}`);
        
        // Use the original video start time from videoData as the loop start point
        // This ensures we always return to the exact same time the video was configured to start at
        const originalStartTime = videoData[channelNumber]?.startTime || 0;
        const loopStart = originalStartTime;
        console.log(`📍 Loop start time set to original start time ${loopStart.toFixed(2)}s for Channel ${channelNumber} (respecting videoData configuration)`);
        
        const loopInterval = setInterval(() => {
          try {
            // Get fresh player state on each interval check
            setPlayers(latestPlayers => {
              const currentPlayerState = latestPlayers[channelNumber];
              const player = currentPlayerState?.player;
              
              // Enhanced null checks for player state and object
              if (!currentPlayerState || 
                  !player || 
                  player === null || 
                  player === undefined ||
                  currentPlayerState.hasError) {
                return latestPlayers;
              }
              
              // Check actual player state instead of stored state for more reliable checking
              let actuallyPlaying = false;
              try {
                // YouTube player state: -1 (unstarted), 0 (ended), 1 (playing), 2 (paused), 3 (buffering), 5 (cued)
                const playerState = player.getPlayerState();
                actuallyPlaying = (playerState === 1); // 1 = playing
              } catch (error) {
                // Fallback to stored state if we can't get actual state
                actuallyPlaying = currentPlayerState.isPlaying;
              }
              
              if (!actuallyPlaying) {
                return latestPlayers;
              }
              
              // Check if player methods exist and are functions
              if (typeof player.getCurrentTime !== 'function' || 
                  typeof player.seekTo !== 'function') {
                console.warn(`⚠️ Loop: Channel ${channelNumber} player methods not available`);
                return latestPlayers;
              }
              
              // Safe getCurrentTime call with error handling
              let currentTime;
              try {
                currentTime = player.getCurrentTime();
              } catch (timeError) {
                console.warn(`⚠️ Loop: Channel ${channelNumber} error getting current time:`, timeError);
                return latestPlayers;
              }
              
              // Validate current time with additional checks
              if (typeof currentTime !== 'number' || 
                  isNaN(currentTime) || 
                  currentTime < 0) {
                return latestPlayers;
              }
              
              const elapsedTime = currentTime - loopStart;
              
              if (elapsedTime >= settings.loopDuration) {
                try {
                  player.seekTo(loopStart, true);
                  console.log(`🔄 Channel ${channelNumber} looped back to ${loopStart.toFixed(2)}s (elapsed: ${elapsedTime.toFixed(2)}s)`);
                } catch (seekError) {
                  console.warn(`⚠️ Loop: Channel ${channelNumber} error during seekTo:`, seekError);
                  // Don't clear the interval for seek errors, just skip this iteration
                  return latestPlayers;
                }
              }
              
              return latestPlayers;
            });
          } catch (error) {
            console.warn(`⚠️ Loop error for channel ${channelNumber}:`, error);
            
            // Enhanced error handling for different error types
            if (error instanceof TypeError) {
              if (error.message.includes('null') || error.message.includes('undefined')) {
                console.warn(`🛑 Clearing loop for Channel ${channelNumber} due to null/undefined reference errors`);
                clearInterval(loopInterval);
              } else if (error.message.includes('src')) {
                console.warn(`🛑 Clearing loop for Channel ${channelNumber} due to source/iframe error`);
                clearInterval(loopInterval);
              }
            }
          }
        }, 100); // Check every 100ms for accurate looping

        console.log(`✅ Loop interval created for Channel ${channelNumber} (${settings.loopDuration}s duration)`);
        
        return {
          ...currentPlayers,
          [channelNumber]: {
            ...currentPlayers[channelNumber],
            loopStart,
            loopInterval
          }
        };
      } else {
        // Stop looping
        console.log(`⏹️ Stopped looping for Channel ${channelNumber}`);
        return {
          ...currentPlayers,
          [channelNumber]: {
            ...currentPlayers[channelNumber],
            loopStart: undefined,
            loopInterval: undefined
          }
        };
      }
    });
  }, []);

  // Legacy function for backward compatibility
  const handleLoopingChange = useCallback((channelNumber: number, settings: ChannelSettings) => {
    activateLoopForChannel(channelNumber, settings);
  }, [activateLoopForChannel]);

  // Player state change callback
  const handlePlayerStateChange = useCallback((channelNumber: number, event: any) => {
    const state = event.data;
    const isPlaying = state === 1; // 1 = playing
    const isPaused = state === 2; // 2 = paused
    const isBuffering = state === 3; // 3 = buffering
    const player = event.target;
    
    // State mapping for debugging
    const stateNames = {
      '-1': 'unstarted',
      '0': 'ended',
      '1': 'playing',
      '2': 'paused',
      '3': 'buffering',
      '5': 'cued'
    };
    
    console.log(`🎬 Channel ${channelNumber} state change: ${stateNames[state] || state} (${state})`);
    
    let currentTime = 0;
    let duration = 0;
    
    try {
      currentTime = player.getCurrentTime();
      duration = player.getDuration();
    } catch (error) {
      console.warn(`Error getting time info for channel ${channelNumber}:`, error);
    }
    
    setPlayers(prev => ({
      ...prev,
      [channelNumber]: {
        ...prev[channelNumber],
        isPlaying,
        currentTime,
        duration,
        lastUpdated: Date.now()
      }
    }));
    
    // Handle loop activation/deactivation based on play state changes
    const channelSetting = channelSettings[channelNumber];
    const currentPlayerState = players[channelNumber];
    
    if (isPlaying && channelSetting?.isLooping) {
      // Player started playing and should be looping - ensure loop is active
      if (!currentPlayerState?.loopInterval) {
        console.log(`🔄 State Change - Player ${channelNumber} started playing, activating ${channelSetting.loopDuration}s loop`);
        setTimeout(() => {
          console.log(`⏰ State Change Timeout - Now activating loop for Channel ${channelNumber}`);
          activateLoopForChannel(channelNumber, channelSetting);
        }, 700); // Longer delay to ensure player state is stable
      } else {
        console.log(`✅ Channel ${channelNumber} already has active loop interval`);
      }
    } else if (isPaused && currentPlayerState?.loopInterval) {
      // Player paused - clear any active loops
      console.log(`⏸️ State Change - Channel ${channelNumber} paused, clearing loop`);
      clearInterval(currentPlayerState.loopInterval);
      setPlayers(prev => ({
        ...prev,
        [channelNumber]: {
          ...prev[channelNumber],
          loopInterval: undefined
        }
      }));
      console.log(`⏹️ State Change - Cleared loop for Channel ${channelNumber} (player paused)`);
    } else if (isPlaying && !channelSetting?.isLooping) {
      console.log(`➡️ Channel ${channelNumber} started playing but has no loop configured`);
    } else if (isBuffering) {
      console.log(`⏳ Channel ${channelNumber} is buffering`);
    }
  }, [channelSettings, players, activateLoopForChannel]);

  // Channel settings change
  const handleChannelSettingsChange = useCallback((channelNumber: number, settings: Partial<ChannelSettings>) => {
    const oldSettings = channelSettings[channelNumber];
    const newSettings = { ...oldSettings, ...settings };
    
    setChannelSettings(prev => ({
      ...prev,
      [channelNumber]: newSettings
    }));

    // Apply settings to player if ready
    const playerState = players[channelNumber];
    if (playerState?.isReady && !playerState.hasError && playerState.player) {
      try {
        // Apply volume with master volume and crossfader
        if (settings.volume !== undefined) {
          const leftWeight = (100 - crossFaderValue) / 100;
          const rightWeight = crossFaderValue / 100;
          const crossfadeMultiplier = channelNumber <= 2 ? leftWeight : rightWeight;
          const finalVolume = (settings.volume * masterVolume * crossfadeMultiplier) / 100;
          playerState.player.setVolume(finalVolume);
          console.log(`🔊 Channel ${channelNumber} volume: ${settings.volume}% → final: ${finalVolume}%`);
        }
        
        // Apply speed
        if (settings.speed !== undefined) {
          playerState.player.setPlaybackRate(settings.speed);
          console.log(`⚡ Channel ${channelNumber} speed: ${settings.speed}x`);
        }
        
        // Handle looping
        if (settings.isLooping !== undefined || settings.loopDuration !== undefined) {
          activateLoopForChannel(channelNumber, newSettings);
        }
      } catch (error) {
        console.warn(`Error applying settings to channel ${channelNumber}:`, error);
      }
    }
  }, [players, masterVolume, crossFaderValue, channelSettings, activateLoopForChannel]);

  // Master volume change with crossfader application
  const handleMasterVolumeChange = useCallback((volume: number) => {
    setMasterVolume(volume);
    
    // Apply master volume to all channels immediately
    Object.entries(players).forEach(([channelNumber, playerState]) => {
      if (playerState?.isReady && !playerState.hasError && playerState.player) {
        try {
          const channelVolume = channelSettings[parseInt(channelNumber)]?.volume || 50;
          const leftWeight = (100 - crossFaderValue) / 100;
          const rightWeight = crossFaderValue / 100;
          
          // Apply crossfader logic
          let crossfadeMultiplier = 1;
          if (parseInt(channelNumber) <= 2) {
            // Channels 1-2 (left side)
            crossfadeMultiplier = leftWeight;
          } else {
            // Channels 3-4 (right side)
            crossfadeMultiplier = rightWeight;
          }
          
          const finalVolume = (channelVolume * volume * crossfadeMultiplier) / 100;
          playerState.player.setVolume(finalVolume);
        } catch (error) {
          console.warn(`Error applying master volume to channel ${channelNumber}:`, error);
        }
      }
    });
  }, [players, channelSettings, crossFaderValue]);

  // Crossfader change
  const handleCrossFaderChange = useCallback((value: number) => {
    setCrossFaderValue(value);
    
    // Apply crossfade logic to all channels
    const leftWeight = (100 - value) / 100;
    const rightWeight = value / 100;
    
    Object.entries(players).forEach(([channelNumber, playerState]) => {
      if (playerState?.isReady && !playerState.hasError && playerState.player) {
        try {
          const channelVolume = channelSettings[parseInt(channelNumber)]?.volume || 50;
          const crossfadeMultiplier = parseInt(channelNumber) <= 2 ? leftWeight : rightWeight;
          const finalVolume = (channelVolume * masterVolume * crossfadeMultiplier) / 100;
          
          playerState.player.setVolume(finalVolume);
        } catch (error) {
          console.warn(`Error adjusting crossfade volume for channel ${channelNumber}:`, error);
        }
      }
    });
  }, [players, channelSettings, masterVolume]);

  // Individual channel play/pause
  const handleChannelPlay = useCallback((channelNumber: number) => {
    const playerState = players[channelNumber];
    if (!playerState?.isReady || playerState.hasError || !playerState.player) {
      console.warn(`Channel ${channelNumber} player not ready`);
      return;
    }

    try {
      const channelSetting = channelSettings[channelNumber];
      
      if (playerState.isPlaying) {
        playerState.player.pauseVideo();
        console.log(`⏸️ Paused Channel ${channelNumber}`);
        
        // Clear any active loops when pausing individual channel
        if (playerState.loopInterval) {
          clearInterval(playerState.loopInterval);
          setPlayers(prev => ({
            ...prev,
            [channelNumber]: {
              ...prev[channelNumber],
              loopInterval: undefined
            }
          }));
          console.log(`⏹️ Individual Pause - Cleared loop for Channel ${channelNumber}`);
        }
      } else {
        playerState.player.playVideo();
        console.log(`▶️ Playing Channel ${channelNumber}`);
        
        // Activate looping if channel has loop settings enabled
        if (channelSetting?.isLooping) {
          console.log(`🔄 Individual Play - Activating ${channelSetting.loopDuration}s loop for Channel ${channelNumber}`);
          setTimeout(() => {
            activateLoopForChannel(channelNumber, channelSetting);
          }, 800); // Longer delay to ensure playback has started
        }
      }
    } catch (error) {
      console.warn(`Error toggling play state for channel ${channelNumber}:`, error);
    }
  }, [players, channelSettings, activateLoopForChannel]);

  // Quick seek functionality
  const handleQuickSeek = useCallback((channelNumber: number, seconds: number) => {
    const playerState = players[channelNumber];
    if (!playerState?.isReady || playerState.hasError || !playerState.player) {
      console.warn(`⚠️ Channel ${channelNumber} player not ready for seek - State: ${!playerState ? 'no state' : !playerState.isReady ? 'not ready' : playerState.hasError ? 'has error' : 'no player'}`);
      return;
    }

    try {
      // Enhanced null checks for player object and methods
      if (!playerState.player || 
          playerState.player === null || 
          playerState.player === undefined ||
          typeof playerState.player.getCurrentTime !== 'function' || 
          typeof playerState.player.seekTo !== 'function') {
        console.warn(`⚠️ Channel ${channelNumber} player or methods not available for seek operation`);
        return;
      }

      // Additional safety check before calling getCurrentTime
      let currentTime;
      try {
        currentTime = playerState.player.getCurrentTime();
      } catch (timeError) {
        console.warn(`⚠️ Channel ${channelNumber} error getting current time:`, timeError);
        return;
      }

      if (typeof currentTime !== 'number' || isNaN(currentTime) || currentTime < 0) {
        console.warn(`⚠️ Channel ${channelNumber} invalid current time: ${currentTime}`);
        return;
      }

      const newTime = Math.max(0, currentTime + seconds);
      
      // Safe seek operation with additional try-catch
      try {
        playerState.player.seekTo(newTime, true);
        console.log(`⏩ Channel ${channelNumber} seek: ${currentTime.toFixed(2)}s → ${newTime.toFixed(2)}s (${seconds > 0 ? '+' : ''}${seconds}s)`);
      } catch (seekError) {
        console.warn(`⚠️ Channel ${channelNumber} error during seekTo operation:`, seekError);
        return;
      }
      
    } catch (error) {
      console.warn(`⚠️ Error seeking in channel ${channelNumber}:`, error);
      
      // Enhanced error context
      if (error instanceof TypeError) {
        if (error.message.includes('null')) {
          console.warn(`🔍 Null reference error detected - player object is null`);
        } else if (error.message.includes('undefined')) {
          console.warn(`🔍 Undefined reference error detected - player method is undefined`);
        } else if (error.message.includes('src')) {
          console.warn(`🔍 Source-related error detected - possible iframe/player destruction`);
        } else {
          console.warn(`🔍 Type error detected:`, error.message);
        }
      } else {
        console.warn(`🔍 Unexpected error type:`, error);
      }
    }
  }, [players]);

  // Global play/pause
  const handleGlobalPlayPause = useCallback(() => {
    const newPlayState = !isGlobalPlay;
    setIsGlobalPlay(newPlayState);
    
    // Stop the intro animation once user clicks Play All
    if (showPlayAllIntro) {
      setShowPlayAllIntro(false);
      console.log('🎯 User found the Play All button - removing intro animations');
    }
    
    console.log(`🎛️ Master ${newPlayState ? 'PLAY ALL' : 'PAUSE ALL'} clicked`);
    console.log('📊 Current channel loop settings:');
    Object.entries(channelSettings).forEach(([chNum, settings]) => {
      console.log(`   Channel ${chNum}: ${settings.isLooping ? `${settings.loopDuration}s loop ENABLED` : 'No loop'}`);
    });
    
    Object.entries(players).forEach(([channelNumber, playerState]) => {
      if (playerState && playerState.isReady && !playerState.hasError && playerState.player) {
        try {
          const channelNum = parseInt(channelNumber);
          const channelSetting = channelSettings[channelNum];
          
          if (newPlayState) {
            console.log(`▶️ Global Play - Starting Channel ${channelNumber}`);
            playerState.player.playVideo();
            
            // Activate looping if channel has loop settings enabled
            if (channelSetting?.isLooping) {
              console.log(`🔄 Global Play - Will activate ${channelSetting.loopDuration}s loop for Channel ${channelNumber} in 1500ms`);
              setTimeout(() => {
                console.log(`⏰ Timeout reached - Now activating loop for Channel ${channelNumber}`);
                activateLoopForChannel(channelNum, channelSetting);
              }, 1500); // Longer delay to ensure playback has definitely started
            } else {
              console.log(`➡️ Global Play - No loop configured for Channel ${channelNumber}`);
            }
          } else {
            console.log(`⏸️ Global Pause - Stopping Channel ${channelNumber}`);
            playerState.player.pauseVideo();
            
            // Clear any active loops when pausing
            if (playerState.loopInterval) {
              clearInterval(playerState.loopInterval);
              setPlayers(prev => ({
                ...prev,
                [channelNum]: {
                  ...prev[channelNum],
                  loopInterval: undefined
                }
              }));
              console.log(`⏹️ Global Pause - Cleared loop for Channel ${channelNumber}`);
            }
          }
        } catch (error) {
          console.warn(`Error in global play/pause for channel ${channelNumber}:`, error);
        }
      } else {
        console.warn(`⚠️ Channel ${channelNumber} not ready for global play (ready: ${playerState?.isReady}, hasError: ${playerState?.hasError}, hasPlayer: ${!!playerState?.player})`);
      }
    });
  }, [isGlobalPlay, players, showPlayAllIntro, channelSettings, activateLoopForChannel]);

  // Club mode toggle
  const handleClubToggle = useCallback(() => {
    const newClubMode = !isClubMode;
    setIsClubMode(newClubMode);
    console.log(`🪩 Club mode ${newClubMode ? 'ACTIVATED' : 'DEACTIVATED'} - ${newClubMode ? 'Party lights ON!' : 'Party lights OFF'}`);
  }, [isClubMode]);

  return (
    <div className={`h-screen w-full overflow-hidden max-h-screen relative transition-all duration-500 ${isClubMode ? 'club-mode-background' : 'bg-[yellow]'}`}>
      {/* Nightclub Particles */}
      <NightclubParticles isActive={isClubMode} />
      
      {/* Disco Ball */}
      <DiscoBall isActive={isClubMode} isClubMode={isClubMode} />
      
      {/* Attribution Caption */}
      <div className={`fixed bottom-4 right-4 z-30 transition-colors duration-500`}>
        <div className={`bg-white border-2 border-black shadow-[2px_2px_0px_0px_#000000] px-3 py-2 transition-all duration-500 ${isClubMode ? 'bg-white border-[yellow] shadow-[2px_2px_0px_0px_yellow]' : 'bg-white border-black shadow-[2px_2px_0px_0px_#000000]'}`}>
          <p className="font-['Space_Grotesk',_sans-serif] font-medium text-[12px] leading-[14px] tracking-[0.3px] whitespace-nowrap text-black">
            Created with Figma AI and imagination by Prof Krit Murhy OBE
          </p>
        </div>
      </div>
      
      <div className="flex flex-col h-full relative z-10" style={{ position: 'relative', zIndex: 10 }}>
        {/* Header */}
        <div className="py-3 mb-4 px-6">
          {/* Neobrutalist Logo and Caption - Side by Side */}
          <div className="flex items-end gap-2">
            {/* Main Logo Container - Left Side */}
            <div className="relative inline-block">
              {/* Geometric accent shapes */}
              <div className="absolute -top-2 -left-2 w-8 h-8 bg-[#da1e7c] border-2 border-black shadow-[3px_3px_0px_0px_#000000] transform rotate-12 z-10"></div>
              <div className="absolute -top-1 right-[-40px] w-6 h-6 bg-white border-2 border-black shadow-[2px_2px_0px_0px_#000000] transform -rotate-12 z-10"></div>
              <div className="absolute -bottom-2 right-[-20px] w-4 h-4 bg-[yellow] border-2 border-black shadow-[2px_2px_0px_0px_#000000] transform rotate-45 z-10"></div>
              
              {/* Typography layers with dramatic shadows */}
              <div className="relative">
                {/* Shadow Layer 4 - Deepest (Dark Pink) */}
                <div className="absolute top-4 left-4 font-['Space_Grotesk',_sans-serif] font-black text-[38px] leading-[40px] tracking-[-2px] text-[#8B2252] select-none transform -skew-x-1">
                  YOUTUBE DJ
                </div>
                
                {/* Shadow Layer 3 - Mid (Bright Pink) */}
                <div className="absolute top-3 left-3 font-['Space_Grotesk',_sans-serif] font-black text-[38px] leading-[40px] tracking-[-2px] text-[#da1e7c] select-none transform -skew-x-1">
                  YOUTUBE DJ
                </div>
                
                {/* Shadow Layer 2 - Light (White) */}
                <div className="absolute top-1 left-1 font-['Space_Grotesk',_sans-serif] font-black text-[38px] leading-[40px] tracking-[-2px] text-white select-none transform -skew-x-1 stroke-black" style={{ WebkitTextStroke: '1px black' }}>
                  YOUTUBE DJ
                </div>
                
                {/* Main Text Layer - Front (Black with border) */}
                <div className="relative font-['Space_Grotesk',_sans-serif] font-black text-[38px] leading-[40px] tracking-[-2px] text-black select-none border-4 border-black bg-[yellow] px-4 py-2 shadow-[6px_6px_0px_0px_#000000] transform -skew-x-1">
                  YOUTUBE DJ
                </div>
              </div>
              
              {/* Additional geometric elements */}
              <div className="absolute -bottom-3 -left-4 w-12 h-3 bg-[#da1e7c] border-2 border-black shadow-[3px_3px_0px_0px_#000000] transform -rotate-6"></div>
              <div className="absolute top-0 right-[-60px] w-3 h-12 bg-white border-2 border-black shadow-[2px_2px_0px_0px_#000000] transform rotate-12"></div>
            </div>
            
            {/* Subtitle/Caption in Neobrutalist Style - With 64px Left Padding */}
            <div className="relative inline-block mb-2 pl-16">
              {/* Subtitle shadow */}
              <div className="absolute top-1 left-1 bg-[#da1e7c] border-2 border-black px-4 py-2 shadow-[3px_3px_0px_0px_#000000]">
                <p className="font-['Space_Grotesk',_sans-serif] font-bold text-[14px] leading-[18px] tracking-[0.5px] text-white select-none">
                </p>
              </div>
              
              {/* Main subtitle */}
              <div className="relative bg-black border-2 border-black px-4 py-2 shadow-[4px_4px_0px_0px_#000000]">
                <p className="font-['Space_Grotesk',_sans-serif] font-bold text-[14px] leading-[18px] tracking-[0.5px] text-white">
                  Mix up to 4 videos simultaneously to create beautiful chaos
                </p>
              </div>
              
              {/* Small accent dot */}
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-[yellow] border-2 border-black shadow-[2px_2px_0px_0px_#000000] rounded-full"></div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex px-3 pb-2 overflow-hidden min-h-0">
          <div className="flex gap-3 items-stretch w-full h-full">
            {/* Left Channels (1-2) */}
            <div className="flex flex-col gap-1 w-[45%]">
              <Channel
                channelNumber={1}
                title={videoData[1].title}
                videoId={videoData[1].videoId}
                startTime={videoData[1].startTime}
                settings={channelSettings[1]}
                playerState={players[1]}
                onVideoLoad={(videoId, startTime) => handleVideoLoad(1, videoId, startTime)}
                onPlayerReady={(player) => handlePlayerReady(1, player)}
                onPlayerError={(errorCode) => handlePlayerError(1, errorCode)}
                onPlayerStateChange={(event) => handlePlayerStateChange(1, event)}
                onSettingsChange={(settings) => handleChannelSettingsChange(1, settings)}
                onChannelPlay={() => handleChannelPlay(1)}
                onQuickSeek={(seconds) => handleQuickSeek(1, seconds)}
              />
              <Channel
                channelNumber={2}
                title={videoData[2].title}
                videoId={videoData[2].videoId}
                startTime={videoData[2].startTime}
                settings={channelSettings[2]}
                playerState={players[2]}
                onVideoLoad={(videoId, startTime) => handleVideoLoad(2, videoId, startTime)}
                onPlayerReady={(player) => handlePlayerReady(2, player)}
                onPlayerError={(errorCode) => handlePlayerError(2, errorCode)}
                onPlayerStateChange={(event) => handlePlayerStateChange(2, event)}
                onSettingsChange={(settings) => handleChannelSettingsChange(2, settings)}
                onChannelPlay={() => handleChannelPlay(2)}
                onQuickSeek={(seconds) => handleQuickSeek(2, seconds)}
              />
            </div>

            {/* Mixer Controls */}
            <div className="w-[10%] min-w-[160px] flex items-stretch justify-center">
              <MixerControls
                masterVolume={masterVolume}
                crossFaderValue={crossFaderValue}
                isGlobalPlay={isGlobalPlay}
                showPlayAllIntro={showPlayAllIntro}
                isClubMode={isClubMode}
                onMasterVolumeChange={handleMasterVolumeChange}
                onCrossFaderChange={handleCrossFaderChange}
                onGlobalPlay={handleGlobalPlayPause}
                onClubToggle={handleClubToggle}
              />
            </div>

            {/* Right Channels (3-4) */}
            <div className="flex flex-col gap-1 w-[45%]">
              <Channel
                channelNumber={3}
                title={videoData[3].title}
                videoId={videoData[3].videoId}
                startTime={videoData[3].startTime}
                settings={channelSettings[3]}
                playerState={players[3]}
                onVideoLoad={(videoId, startTime) => handleVideoLoad(3, videoId, startTime)}
                onPlayerReady={(player) => handlePlayerReady(3, player)}
                onPlayerError={(errorCode) => handlePlayerError(3, errorCode)}
                onPlayerStateChange={(event) => handlePlayerStateChange(3, event)}
                onSettingsChange={(settings) => handleChannelSettingsChange(3, settings)}
                onChannelPlay={() => handleChannelPlay(3)}
                onQuickSeek={(seconds) => handleQuickSeek(3, seconds)}
              />
              <Channel
                channelNumber={4}
                title={videoData[4].title}
                videoId={videoData[4].videoId}
                startTime={videoData[4].startTime}
                settings={channelSettings[4]}
                playerState={players[4]}
                onVideoLoad={(videoId, startTime) => handleVideoLoad(4, videoId, startTime)}
                onPlayerReady={(player) => handlePlayerReady(4, player)}
                onPlayerError={(errorCode) => handlePlayerError(4, errorCode)}
                onPlayerStateChange={(event) => handlePlayerStateChange(4, event)}
                onSettingsChange={(settings) => handleChannelSettingsChange(4, settings)}
                onChannelPlay={() => handleChannelPlay(4)}
                onQuickSeek={(seconds) => handleQuickSeek(4, seconds)}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}