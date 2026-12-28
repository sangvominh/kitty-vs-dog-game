import { playSound } from '../game/audio/gameAudio';
import { useSettingsStore } from '../lib/settingsStore';

export function SoundToggle({ className = '' }: { className?: string }) {
  const soundEnabled = useSettingsStore((s) => s.soundEnabled);
  const setSoundEnabled = useSettingsStore((s) => s.setSoundEnabled);
  const label = soundEnabled ? 'Tắt tiếng' : 'Bật tiếng';

  return (
    <button
      type="button"
      onClick={() => {
        setSoundEnabled(!soundEnabled);
        // Lets the player hear that sound is back
        playSound('coin');
      }}
      aria-label={label}
      title={label}
      className={`btn btn-icon ${className}`}
    >
      <span aria-hidden="true" className="material-icons-round">
        {soundEnabled ? 'volume_up' : 'volume_off'}
      </span>
    </button>
  );
}
