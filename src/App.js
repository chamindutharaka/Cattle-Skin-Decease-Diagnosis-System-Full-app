import React, { useState, useEffect } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Line } from "react-chartjs-2";

// --- Register ChartJS Components ---
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

// --- Icons ---
const IconUpload = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
);
const IconThermometer = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"/></svg>
);
const IconDroplet = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2.69l5.74 5.74a8 8 0 1 1-11.31 0z"/></svg>
);
const IconActivity = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
);
const IconRefresh = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
);
const IconDownload = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
);

export default function App() {
  const [preview, setPreview] = useState(null);
  const [file, setFile] = useState(null);
  
  // Input States
  const [temperature, setTemperature] = useState("");
  const [humidity, setHumidity] = useState("");
  
  // App States
  const [diagnosisText, setDiagnosisText] = useState("No image analyzed yet");
  const [isLoading, setIsLoading] = useState(false);
  const [contextInfo, setContextInfo] = useState([]);
  
  // Data States
  const [iotData, setIotData] = useState({ temperature: null, humidity: null });
  const [historyData, setHistoryData] = useState([]);
  const [dateFilter, setDateFilter] = useState("");

  // --- 1. Auto-Refresh Live Data ---
  useEffect(() => {
    const fetchIoTData = async () => {
      try {
        const response = await fetch("http://127.0.0.1:2200/iot-data");
        const data = await response.json();
        if (!data.error) {
          setIotData({ temperature: data.temperature, humidity: data.humidity });
        }
      } catch (error) { /* Silent fail */ }
    };
    fetchIoTData();
    const intervalId = setInterval(fetchIoTData, 2000);
    return () => clearInterval(intervalId);
  }, []);

  // --- 2. Fetch Historical Data (For Chart & Table) ---
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const response = await fetch("http://127.0.0.1:2200/historical-data");
        const data = await response.json();
        if (Array.isArray(data)) {
          setHistoryData(data);
        }
      } catch (error) {
        console.error("Failed to load history");
      }
    };
    fetchHistory();
  }, []);

  // --- Helper: Fill Inputs from IoT ---
  const syncWithSensors = () => {
    if (iotData.temperature !== null) setTemperature(iotData.temperature);
    if (iotData.humidity !== null) setHumidity(iotData.humidity);
  };

  const previewImage = (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;
    setFile(selectedFile);
    setContextInfo([]);
    setDiagnosisText("No image analyzed yet");
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result);
    reader.readAsDataURL(selectedFile);
  };

  const generateContextBoxes = (temp, hum) => {
    const messages = [];
    if (!isNaN(temp)) {
      if (temp >= 41) messages.push({ type: "danger", text: `High Body Temp (${temp}°C) indicates severe fever.` });
      else if (temp >= 40) messages.push({ type: "warning", text: `Elevated Body Temp (${temp}°C) may indicate infection.` });
      else messages.push({ type: "normal", text: `Normal Body Temp (${temp}°C).` });
    }
    if (!isNaN(hum)) {
      if (hum >= 75) messages.push({ type: "danger", text: `High Humidity (${hum}%) favors disease vectors.` });
      else if (hum >= 65) messages.push({ type: "warning", text: `Moderate Humidity (${hum}%) increases risk.` });
      else messages.push({ type: "normal", text: `Normal Humidity (${hum}%).` });
    }
    setContextInfo(messages);
  };

  const uploadImage = async () => {
    if (!file) {
      alert("Please upload an image first.");
      return;
    }
    setIsLoading(true);
    setDiagnosisText("Analyzing image...");
    setContextInfo([]);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("http://127.0.0.1:2200/predict", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();

      if (data.error) {
        setDiagnosisText(data.error);
      } else if (data.prediction) {
        setDiagnosisText(`Prediction: ${data.prediction} (${data.confidence}% confidence)`);
      } else {
        setDiagnosisText("No visible cattle skin disease detected.");
      }
      generateContextBoxes(parseFloat(temperature), parseFloat(humidity));
    } catch {
      setDiagnosisText("Server error during prediction.");
    } finally {
      setIsLoading(false);
    }
  };

  // --- Chart Configuration ---
  const chartData = {
    labels: historyData.slice(-15).map(d => d.Timestamp || d.Date || ""), // Last 15 records
    datasets: [
      {
        label: 'Temperature (°C)',
        data: historyData.slice(-15).map(d => d.Temperature),
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.2)',
        tension: 0.4,
        fill: true,
      },
      {
        label: 'Humidity (%)',
        data: historyData.slice(-15).map(d => d.Humidity),
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59, 130, 246, 0.2)',
        tension: 0.4,
        fill: true,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: { labels: { color: '#94a3b8' } },
    },
    scales: {
      y: { grid: { color: '#334155' }, ticks: { color: '#94a3b8' } },
      x: { grid: { display: false }, ticks: { color: '#94a3b8' } },
    }
  };

  // --- Filtered Table Data ---
  const filteredHistory = historyData.filter(item => {
    if (!dateFilter) return true;
    const itemDate = item.Timestamp || item.Date || "";
    return itemDate.includes(dateFilter);
  });

  return (
    <>
      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600&display=swap');
          @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
          @keyframes pulse { 0% { opacity: 0.5; } 50% { opacity: 1; } 100% { opacity: 0.5; } }
          @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
          
          .custom-input:focus { border-color: #10b981 !important; box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.2); }
          .upload-area:hover { border-color: #10b981; background: rgba(16, 185, 129, 0.05); }
          .btn-primary:hover { transform: translateY(-1px); box-shadow: 0 4px 12px rgba(16, 185, 129, 0.4); }
          .btn-primary:active { transform: translateY(0); }
          .live-dot { animation: pulse 2s infinite; }
          
          /* Scrollbar for table */
          .custom-scroll::-webkit-scrollbar { width: 8px; height: 8px; }
          .custom-scroll::-webkit-scrollbar-track { background: #1e293b; }
          .custom-scroll::-webkit-scrollbar-thumb { background: #475569; border-radius: 4px; }
          .custom-scroll::-webkit-scrollbar-thumb:hover { background: #64748b; }
        `}
      </style>

      <div style={styles.page}>
        <div style={styles.container}>
          {/* Header */}
          <header style={styles.header}>
            <div style={styles.logoBadge}>
              <span style={{ fontSize: "24px" }}>🐄</span>
            </div>
            <div>
              <h1 style={styles.title}>Cattle Diagnostic AI</h1>
              <p style={styles.subtitle}>Smart Skin Disease Analysis & Environmental Context</p>
            </div>
          </header>

          {/* MAIN GRID: Input & Diagnosis */}
          <div style={styles.grid}>
            {/* Left Column: Input & Upload */}
            <div style={styles.panel}>
              <label style={{...styles.uploadBox, ...(preview ? styles.uploadBoxHasImage : {})}} className="upload-area">
                <input type="file" accept="image/*" hidden onChange={previewImage} />
                {preview ? (
                  <img src={preview} alt="preview" style={styles.previewImage} />
                ) : (
                  <div style={styles.uploadPlaceholder}>
                    <div style={styles.iconCircle}><IconUpload /></div>
                    <span style={{ fontWeight: "600" }}>Click to Upload Image</span>
                    <span style={{ fontSize: "12px", opacity: 0.6 }}>Supports JPG, PNG</span>
                  </div>
                )}
              </label>

              {/* Environmental Data Section */}
              <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                <div style={styles.sectionTitle}>Environmental Data</div>
                <button onClick={syncWithSensors} style={styles.smallBtn}>
                   <IconRefresh /> Sync with Sensors
                </button>
              </div>

              <div style={styles.inputGroup}>
                <div style={styles.inputWrapper}>
                  <span style={styles.inputIcon}><IconThermometer /></span>
                  <input
                    type="number"
                    placeholder="Temp (°C)"
                    value={temperature}
                    onChange={(e) => setTemperature(e.target.value)}
                    style={styles.input}
                    className="custom-input"
                  />
                </div>
                <div style={styles.inputWrapper}>
                  <span style={styles.inputIcon}><IconDroplet /></span>
                  <input
                    type="number"
                    placeholder="Humidity (%)"
                    value={humidity}
                    onChange={(e) => setHumidity(e.target.value)}
                    style={styles.input}
                    className="custom-input"
                  />
                </div>
              </div>

              <button 
                onClick={uploadImage} 
                style={{...styles.button, opacity: isLoading ? 0.7 : 1}} 
                className="btn-primary"
                disabled={isLoading}
              >
                {isLoading ? <><div style={styles.spinner}></div> Analyzing...</> : <>Run AI Diagnosis</>}
              </button>
            </div>

            {/* Right Column: Results & IoT */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={styles.resultCard}>
                <div style={styles.cardHeader}>
                  <IconActivity />
                  <span>Diagnosis Result</span>
                </div>
                <div style={styles.diagnosisBody}>
                  <h3 style={styles.diagnosisText}>{diagnosisText}</h3>
                </div>
              </div>

              <div style={styles.contextStack}>
                 {contextInfo.map((item, index) => (
                  <div key={index} style={{
                      ...styles.alertBox,
                      borderLeftColor: item.type === "danger" ? "#ef4444" : item.type === "warning" ? "#f59e0b" : "#10b981",
                      backgroundColor: item.type === "danger" ? "rgba(239, 68, 68, 0.1)" : item.type === "warning" ? "rgba(245, 158, 11, 0.1)" : "rgba(16, 185, 129, 0.1)"
                    }}
                  >
                    <strong style={{ color: item.type === "danger" ? "#ef4444" : item.type === "warning" ? "#f59e0b" : "#10b981" }}>
                      {item.type === "danger" ? "Critical" : item.type === "warning" ? "Warning" : "Normal"}
                    </strong>
                    <div style={{ marginTop: "4px" }}>{item.text}</div>
                  </div>
                ))}
              </div>

              <div style={styles.iotPanel}>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px'}}>
                   <div style={{display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: '600', color: '#94a3b8', textTransform: 'uppercase'}}>
                      <span className="live-dot" style={{color: '#10b981', fontSize: '20px', lineHeight: 0}}>•</span> Live IoT Sensors
                   </div>
                   <div style={{fontSize: '11px', color: '#64748b'}}>Device: {iotData.device_id || "ESP32-01"}</div>
                </div>
                <div style={styles.iotGrid}>
                  <div style={styles.iotItem}>
                    <span style={styles.iotLabel}>Temperature</span>
                    <span style={styles.iotValue}>{iotData.temperature ?? "--"}°C</span>
                  </div>
                  <div style={styles.iotItem}>
                    <span style={styles.iotLabel}>Humidity</span>
                    <span style={styles.iotValue}>{iotData.humidity ?? "--"}%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* NEW SECTION: DASHBOARD (CHART & TABLE) */}
          <div style={{marginTop: '40px'}}>
             <h2 style={{color: '#e2e8f0', fontSize: '20px', marginBottom: '20px', display:'flex', alignItems:'center', gap:'10px'}}>
               <IconActivity /> Historical Analysis & Trends
             </h2>
             
             <div style={styles.grid}>
                {/* CHART */}
                <div style={styles.panel}>
                   <div style={styles.sectionTitle}>Environment Trends (Last 15 readings)</div>
                   <div style={{height: '250px', marginTop: '15px'}}>
                      <Line data={chartData} options={chartOptions} />
                   </div>
                </div>

                {/* TABLE */}
                <div style={styles.panel}>
                   <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom:'15px'}}>
                      <div style={styles.sectionTitle}>Data Logs</div>
                      <input 
                        type="date" 
                        style={styles.dateInput} 
                        onChange={(e) => setDateFilter(e.target.value)} 
                      />
                   </div>
                   
                   <div className="custom-scroll" style={{overflowY: 'auto', maxHeight: '250px'}}>
                      <table style={{width: '100%', borderCollapse: 'collapse', fontSize: '14px'}}>
                        <thead style={{position: 'sticky', top: 0, backgroundColor: '#1e293b'}}>
                          <tr style={{textAlign: 'left', color: '#94a3b8', borderBottom: '1px solid #334155'}}>
                            <th style={{padding: '8px'}}>Time</th>
                            <th style={{padding: '8px'}}>Temp</th>
                            <th style={{padding: '8px'}}>Hum</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredHistory.map((row, idx) => (
                            <tr key={idx} style={{borderBottom: '1px solid #334155', color: '#cbd5e1'}}>
                              <td style={{padding: '8px'}}>{row.Timestamp || row.Date}</td>
                              <td style={{padding: '8px'}}>{row.Temperature}°C</td>
                              <td style={{padding: '8px'}}>{row.Humidity}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {filteredHistory.length === 0 && (
                        <div style={{textAlign: 'center', padding: '20px', color: '#64748b'}}>No records found</div>
                      )}
                   </div>
                </div>
             </div>
          </div>
          {/* END NEW SECTION */}

        </div>
      </div>
    </>
  );
}

// --- Styles Object (Updated) ---
const styles = {
  page: {
    minHeight: "100vh",
    backgroundColor: "#0f172a", 
    backgroundImage: "radial-gradient(circle at 50% 0%, #1e293b 0%, #0f172a 100%)",
    color: "#e2e8f0",
    fontFamily: "'Inter', sans-serif",
    display: "flex",
    justifyContent: "center",
    padding: "40px 20px",
  },
  container: { width: "100%", maxWidth: "1000px", animation: "fadeIn 0.5s ease-out" },
  header: { display: "flex", alignItems: "center", gap: "16px", marginBottom: "32px" },
  logoBadge: {
    width: "50px", height: "50px", backgroundColor: "rgba(16, 185, 129, 0.2)",
    borderRadius: "12px", display: "flex", alignItems: "center", justifyContent: "center",
    border: "1px solid rgba(16, 185, 129, 0.3)",
  },
  title: { margin: "0 0 4px 0", fontSize: "24px", fontWeight: "600", letterSpacing: "-0.5px" },
  subtitle: { margin: 0, color: "#94a3b8", fontSize: "14px" },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: "24px" },
  panel: {
    backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "16px",
    padding: "24px", display: "flex", flexDirection: "column", gap: "20px",
    boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
  },
  uploadBox: {
    border: "2px dashed #475569", borderRadius: "12px", height: "220px",
    display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
    transition: "all 0.2s ease", position: "relative", overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.02)",
  },
  uploadBoxHasImage: { border: "none", padding: 0 },
  uploadPlaceholder: { display: "flex", flexDirection: "column", alignItems: "center", gap: "10px", color: "#94a3b8" },
  iconCircle: {
    width: "40px", height: "40px", borderRadius: "50%", backgroundColor: "#334155",
    display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "5px", color: "#e2e8f0",
  },
  previewImage: { width: "100%", height: "100%", objectFit: "cover", borderRadius: "12px" },
  sectionTitle: { fontSize: "12px", textTransform: "uppercase", letterSpacing: "1px", color: "#64748b", fontWeight: "600" },
  inputGroup: { display: "flex", gap: "12px" },
  inputWrapper: { position: "relative", flex: 1 },
  inputIcon: {
    position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)",
    color: "#94a3b8", pointerEvents: "none",
  },
  input: {
    width: "100%", backgroundColor: "#0f172a", border: "1px solid #334155", borderRadius: "8px",
    padding: "12px 12px 12px 40px", color: "white", fontSize: "14px", outline: "none",
    transition: "all 0.2s", boxSizing: 'border-box'
  },
  button: {
    backgroundColor: "#10b981", color: "#fff", border: "none", borderRadius: "8px",
    padding: "14px", fontSize: "16px", fontWeight: "600", cursor: "pointer",
    display: "flex", alignItems: "center", justifyContent: "center", gap: "10px",
    transition: "all 0.2s", marginTop: "auto",
  },
  smallBtn: {
    backgroundColor: "#334155", color: "#e2e8f0", border: "none", borderRadius: "6px",
    padding: "6px 10px", fontSize: "11px", fontWeight: "600", cursor: "pointer",
    display: "flex", alignItems: "center", gap: "6px"
  },
  dateInput: {
    backgroundColor: "#0f172a", border: "1px solid #334155", color: "#cbd5e1",
    padding: "4px 8px", borderRadius: "6px", fontSize: "12px", outline: "none"
  },
  spinner: {
    width: "18px", height: "18px", border: "2px solid rgba(255,255,255,0.3)",
    borderTop: "2px solid #fff", borderRadius: "50%", animation: "spin 1s linear infinite",
  },
  resultCard: {
    backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "16px",
    padding: "20px", boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)",
  },
  cardHeader: {
    display: "flex", alignItems: "center", gap: "8px", color: "#94a3b8",
    fontSize: "13px", fontWeight: "600", textTransform: "uppercase", marginBottom: "12px",
  },
  diagnosisBody: {
    backgroundColor: "#0f172a", borderRadius: "8px", padding: "16px", borderLeft: "4px solid #10b981",
  },
  diagnosisText: { margin: 0, fontSize: "16px", fontWeight: "500", lineHeight: "1.5" },
  contextStack: { display: "flex", flexDirection: "column", gap: "10px" },
  alertBox: {
    padding: "12px 16px", borderRadius: "8px", borderLeftWidth: "4px",
    borderLeftStyle: "solid", fontSize: "14px", lineHeight: "1.4",
  },
  iotPanel: {
    backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "16px", padding: "20px", marginTop: "auto",
  },
  iotGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" },
  iotItem: {
    backgroundColor: "#0f172a", borderRadius: "8px", padding: "12px",
    display: "flex", flexDirection: "column", gap: "4px",
  },
  iotLabel: { fontSize: "12px", color: "#64748b" },
  iotValue: { fontSize: "18px", fontWeight: "600", color: "#f8fafc" },
};