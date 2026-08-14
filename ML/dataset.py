import numpy as np
import scipy.signal as signal
import torch
import os
from torch.utils.data import Dataset

try:
    import obspy
    from obspy import UTCDateTime
    OBSPY_AVAILABLE = True
except ImportError:
    OBSPY_AVAILABLE = False

# Event categories based on Apollo Passive Seismic Experiment specs
CLASSES = ["Deep Moonquake", "Shallow Moonquake", "Impact", "Thermal Moonquake"]
CLASS_TO_IDX = {c: i for i, c in enumerate(CLASSES)}
IDX_TO_CLASS = {i: c for i, c in enumerate(CLASSES)}

def load_real_lunar_seismic_trace(file_path: str, event_time_str: str = None, duration: float = 120.0, freqmin: float = 0.5, freqmax: float = 4.0):
    """
    Reads real Apollo seismic continuous binary data (MiniSEED / SAC) using ObsPy,
    applies bandpass noise filtering, and slices a time window around the seismic event.
    """
    if not OBSPY_AVAILABLE:
        raise ImportError("ObsPy is required to load real MiniSEED/SAC files. Install via 'pip install obspy'.")

    st = obspy.read(file_path)
    tr = st[0] # Select first channel trace
    
    # Apply bandpass filter to attenuate lunar background noise
    tr.filter('bandpass', freqmin=freqmin, freqmax=freqmax, corners=4, zerophase=True)
    
    if event_time_str:
        event_time = UTCDateTime(event_time_str)
        sliced_tr = tr.slice(starttime=event_time - 10.0, endtime=event_time + (duration - 10.0))
        waveform = sliced_tr.data
        sample_rate = sliced_tr.stats.sampling_rate
    else:
        waveform = tr.data[:int(tr.stats.sampling_rate * duration)]
        sample_rate = tr.stats.sampling_rate
        
    return waveform, sample_rate

def generate_synthetic_lunar_seismic_event(event_type: str, sample_rate: float = 6.6252, duration: float = 120.0):
    """
    Generates a realistic synthetic lunar seismic waveform based on Apollo seismic characteristics:
    - Deep Moonquake: ~1 Hz dominant, long decay coda (~1 hour scaled down), LP channel, tidal correlated
    - Shallow Moonquake: Higher frequency components, sharper onset, high magnitude
    - Impact: Known onset, strong dispersive coda
    - Thermal Moonquake: Small "ping" event, short impulsive onset, thermal cycle noise
    """
    num_samples = int(sample_rate * duration)
    t = np.linspace(0, duration, num_samples)
    waveform = np.zeros(num_samples)
    
    # Background noise (lunar thermal & instrument noise)
    noise = np.random.normal(0, 0.05, num_samples)
    
    if event_type == "Deep Moonquake":
        # Dominant period ~1 Hz, long coda envelope
        onset_idx = int(num_samples * 0.15)
        coda_t = t[onset_idx:] - t[onset_idx]
        envelope = np.exp(-coda_t / 30.0) * (1.0 - np.exp(-coda_t / 3.0))
        carrier = np.sin(2 * np.pi * 1.0 * coda_t) + 0.3 * np.sin(2 * np.pi * 1.5 * coda_t)
        waveform[onset_idx:] = carrier * envelope * 0.8
        
    elif event_type == "Shallow Moonquake":
        # Sharper onset, higher magnitude, broadband frequencies (0.8 - 2.5 Hz)
        onset_idx = int(num_samples * 0.10)
        coda_t = t[onset_idx:] - t[onset_idx]
        envelope = np.exp(-coda_t / 15.0) * (1.0 - np.exp(-coda_t / 1.0))
        carrier = np.sin(2 * np.pi * 1.8 * coda_t) + 0.5 * np.sin(2 * np.pi * 2.5 * coda_t) + 0.4 * np.sin(2 * np.pi * 0.9 * coda_t)
        waveform[onset_idx:] = carrier * envelope * 2.5
        
    elif event_type == "Impact":
        # Artificial/Natural Impact: Impulsive P wave, long scattering coda
        onset_idx = int(num_samples * 0.20)
        coda_t = t[onset_idx:] - t[onset_idx]
        envelope = np.exp(-coda_t / 25.0) * (1.0 - np.exp(-coda_t / 2.0))
        carrier = np.sin(2 * np.pi * 1.2 * coda_t) + 0.4 * np.sin(2 * np.pi * 0.6 * coda_t)
        waveform[onset_idx:] = carrier * envelope * 1.5
        
    elif event_type == "Thermal Moonquake":
        # Small impulsive "ping" event, rapid decay
        onset_idx = int(num_samples * 0.40)
        coda_t = t[onset_idx:] - t[onset_idx]
        envelope = np.exp(-coda_t / 2.0)
        carrier = np.sin(2 * np.pi * 2.2 * coda_t)
        waveform[onset_idx:] = carrier * envelope * 0.4

    full_signal = waveform + noise
    return full_signal

def signal_to_spectrogram(waveform: np.ndarray, sample_rate: float = 6.6252, nperseg: int = 32, noverlap: int = 24):
    """
    Converts 1D seismic time-series signal into a 2D Spectrogram image tensor for CNN processing.
    """
    frequencies, times, Sxx = signal.spectrogram(waveform, fs=sample_rate, nperseg=nperseg, noverlap=noverlap)
    # Log scale spectrogram with epsilon to avoid log(0)
    Sxx_log = np.log10(Sxx + 1e-10)
    # Normalize between 0 and 1
    Sxx_norm = (Sxx_log - Sxx_log.min()) / (Sxx_log.max() - Sxx_log.min() + 1e-8)
    return Sxx_norm

class LunarSeismicDataset(Dataset):
    def __init__(self, catalog_df=None, mseed_dir: str = None, num_samples_per_class: int = 250, sample_rate: float = 6.6252, duration: float = 120.0):
        self.data = []
        self.labels = []
        
        # If catalog dataframe and mseed directory are provided, load REAL data using ObsPy
        if catalog_df is not None and mseed_dir is not None and OBSPY_AVAILABLE:
            print(f"📡 Loading real Apollo seismic files via ObsPy from {mseed_dir}...")
            for idx, row in catalog_df.iterrows():
                file_path = os.path.join(mseed_dir, row['file_name'])
                if os.path.exists(file_path) and row['event_type'] in CLASS_TO_IDX:
                    try:
                        wf, sr = load_real_lunar_seismic_trace(file_path, event_time_str=row.get('time'), duration=duration)
                        spec = signal_to_spectrogram(wf, sample_rate=sr)
                        spec_tensor = torch.tensor(spec, dtype=torch.float32).unsqueeze(0)
                        self.data.append(spec_tensor)
                        self.labels.append(CLASS_TO_IDX[row['event_type']])
                    except Exception as e:
                        print(f"Skipping {row['file_name']} due to error: {e}")
        else:
            if catalog_df is not None or mseed_dir is not None:
                print("⚠️ ObsPy or real data paths not found. Falling back to synthetic Apollo seismic signal generation...")
            # Fallback / Default: Synthetic Apollo seismic generator
            for cls_name in CLASSES:
                cls_idx = CLASS_TO_IDX[cls_name]
                for _ in range(num_samples_per_class):
                    wf = generate_synthetic_lunar_seismic_event(cls_name, sample_rate=sample_rate, duration=duration)
                    spec = signal_to_spectrogram(wf, sample_rate=sample_rate)
                    spec_tensor = torch.tensor(spec, dtype=torch.float32).unsqueeze(0)
                    self.data.append(spec_tensor)
                    self.labels.append(cls_idx)

    def __len__(self):
        return len(self.labels)

    def __getitem__(self, idx):
        return self.data[idx], self.labels[idx]
