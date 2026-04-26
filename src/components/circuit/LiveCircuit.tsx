import { useState, useEffect } from "react";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Sun, Battery, Activity, Power, Zap, AlertTriangle } from "lucide-react";

/**
 * Solar Charge Controller using MOSFET — live simulation
 *
 * Topology:
 *   Solar Panel (+) ─ Diode ─ MOSFET (Switch) ─ Battery (+)
 *   Solar Panel (-) ─────────────────────────── Battery (-)
 *
 * The charge controller monitors the battery voltage.
 * If Battery < 14.4V and Solar > Battery, MOSFET turns ON to charge.
 * If Battery >= 14.4V, MOSFET turns OFF (Overcharge protection).
 * If Solar < Battery, MOSFET turns OFF (Night mode).
 */
export const LiveCircuit = () => {
  const [sunlight, setSunlight] = useState<number>(80); // 0 to 100%
  const [batteryCharge, setBatteryCharge] = useState<number>(40); // start at 40%
  const [loadEnabled, setLoadEnabled] = useState<boolean>(false);
  const [chargingAllowed, setChargingAllowed] = useState<boolean>(true);
  const [chargeCycles, setChargeCycles] = useState<number>(0);

  // Hysteresis: cut-off at full, resume at 40%
  useEffect(() => {
    if (batteryCharge >= 98.5 && chargingAllowed) setChargingAllowed(false);
    else if (batteryCharge <= 40 && !chargingAllowed) setChargingAllowed(true);
  }, [batteryCharge, chargingAllowed]);

  // Load Automation: Turn OFF at 40% (LVD), turn ON at full charge
  useEffect(() => {
    if (batteryCharge <= 40 && loadEnabled) {
      setLoadEnabled(false);
    } else if (batteryCharge >= 98.5 && !loadEnabled) {
      setLoadEnabled(true);
      setChargeCycles(prev => prev + 1);
    }
  }, [batteryCharge, loadEnabled]);

  // Auto-charging simulation
  useEffect(() => {
    const timer = setInterval(() => {
      setBatteryCharge(prev => {
        const vSolar = (sunlight / 100) * 18.0;
        const vBatMin = 10.5;
        const vBatMax = 14.4;
        const vBat = vBatMin + (prev / 100) * (vBatMax - vBatMin);
        
        const vAvailable = Math.max(0, vSolar - 0.5); // 0.5V diode drop
        const isSunnyEnough = vAvailable > vBat;
        
        let newCharge = prev;
        
        // Use hysteresis state (chargingAllowed) instead of strict voltage cutoff
        if (isSunnyEnough && chargingAllowed) {
          const current = (vAvailable - vBat) / 1.5;
          // Add charge proportional to current. (Tuning value: 0.05% per 100ms per Amp)
          newCharge += current * 0.05;
        }

        // Subtract load current
        if (loadEnabled && prev > 40) {
          const loadCurrent = 20.0; // 20A constant load
          newCharge -= loadCurrent * 0.05; // Tuned scale for 20A
        }
        
        return Math.max(0, Math.min(100, newCharge));
      });
    }, 100);

    return () => clearInterval(timer);
  }, [sunlight, loadEnabled, chargingAllowed]);

  // Simulation calculations (for UI display)
  const vSolarMax = 18.0;
  const vSolar = (sunlight / 100) * vSolarMax;

  const vBatMin = 10.5;
  const vBatMax = 14.4;
  const vBat = vBatMin + (batteryCharge / 100) * (vBatMax - vBatMin);

  // Controller Logic
  const diodeDrop = 0.5;
  const vAvailable = Math.max(0, vSolar - diodeDrop);
  
  const isSunnyEnough = vAvailable > vBat;
  
  // MOSFET acts as the switch
  const mosfetOn = isSunnyEnough && chargingAllowed;

  // Charging Current (simulated with some internal resistance)
  const current = mosfetOn ? (vAvailable - vBat) / 1.5 : 0;
  
  const isLoadDrawing = loadEnabled && batteryCharge > 40;

  let statusText = "";
  if (!isSunnyEnough) statusText = "Low Solar (Night/Shade)";
  else if (!chargingAllowed) statusText = "Battery Full (Float/Off)";
  else statusText = "Charging Battery";

  return (
    <div className="w-full">
      {/* Header */}
      <div className="flex flex-col items-center text-center mb-10">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pill-bg text-pill-fg text-xs font-medium">
          <Activity className="h-3.5 w-3.5" />
          Live Circuit Simulation
        </span>
        <h1 className="mt-4 text-4xl md:text-5xl font-bold tracking-tight text-foreground">
          Solar Charge Controller using MOSFET
        </h1>
        <p className="mt-3 max-w-2xl text-schematic-muted">
          The MOSFET acts as a smart electronic switch. A microcontroller monitors the battery voltage and turns the MOSFET ON to charge, or OFF to prevent overcharging.
        </p>
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6 items-start">
        {/* Schematic Area */}
        <div className="flex flex-col gap-6">
          <div className="rounded-2xl border border-schematic-card-border bg-schematic-card p-4 md:p-6 overflow-x-auto">
            <Schematic
              mosfetOn={mosfetOn}
              current={current}
              batteryCharge={batteryCharge}
              sunlight={sunlight}
              isLoadDrawing={isLoadDrawing}
            />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-schematic-card-border bg-schematic-card p-4 flex items-start gap-3">
              <Sun className="h-5 w-5 text-amber-500 mt-0.5" />
              <div>
                <div className="text-sm font-semibold text-foreground">Solar Input</div>
                <div className="text-xl font-bold tabular-nums mt-1">{vSolar.toFixed(1)} V</div>
              </div>
            </div>
            <div className="rounded-xl border border-schematic-card-border bg-schematic-card p-4 flex items-start gap-3">
              <Power className={`h-5 w-5 mt-0.5 ${mosfetOn ? "text-status-on-fg" : "text-status-off-fg"}`} />
              <div>
                <div className="text-sm font-semibold text-foreground">MOSFET State</div>
                <div className="text-xl font-bold mt-1">{mosfetOn ? "ON (Conducting)" : "OFF (Blocked)"}</div>
              </div>
            </div>
            <div className="rounded-xl border border-schematic-card-border bg-schematic-card p-4 flex items-start gap-3">
              <Battery className="h-5 w-5 text-green-500 mt-0.5" />
              <div>
                <div className="text-sm font-semibold text-foreground">Battery Target</div>
                <div className="text-xl font-bold tabular-nums mt-1">{vBat.toFixed(1)} V</div>
              </div>
            </div>
          </div>
        </div>

        {/* Side panels */}
        <div className="flex flex-col gap-4">
          {/* Controls */}
          <div className="rounded-2xl border border-schematic-card-border bg-schematic-card p-5">
            <div className="text-sm font-semibold text-foreground mb-4">Environment Controls</div>
            
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-schematic-muted">Sunlight Intensity</span>
                <span className="text-xs font-bold text-foreground tabular-nums">{sunlight}%</span>
              </div>
              <Slider
                value={[sunlight]}
                min={0}
                max={100}
                step={1}
                onValueChange={(v) => setSunlight(v[0])}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-schematic-muted">Battery Charge Level (Auto)</span>
                <span className="text-xs font-bold text-foreground tabular-nums">{batteryCharge.toFixed(1)}%</span>
              </div>
              <div className="w-full h-2.5 bg-background border border-schematic-card-border rounded-full overflow-hidden mt-3">
                <div 
                  className="h-full bg-green-500 transition-all duration-300"
                  style={{ width: `${batteryCharge}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-schematic-card-border mt-4">
              <div className="flex items-start gap-3">
                <Zap className="h-5 w-5 text-schematic-muted mt-0.5" />
                <div>
                  <span className="text-sm font-semibold text-foreground block">DC Load Circuit</span>
                  <span className="text-xs text-schematic-muted">Draws 20.0A from the battery</span>
                </div>
              </div>
              <Switch 
                checked={loadEnabled} 
                onCheckedChange={setLoadEnabled}
                disabled={batteryCharge <= 40}
              />
            </div>
          </div>

          {/* Live state */}
          <div className="rounded-2xl border border-schematic-card-border bg-schematic-card p-5">
            <div className="text-sm font-semibold text-foreground mb-3">Charge Controller State</div>
            <Row label="Status" badge={statusText} on={mosfetOn} />
            <Row label="Solar Voltage" value={`${vSolar.toFixed(1)} V`} />
            <Row label="Battery Voltage" value={`${vBat.toFixed(1)} V`} />
            <Row label="Voltage Delta" value={`${(vAvailable - vBat).toFixed(1)} V`} />
            <Row
              label="Charge Current"
              value={`${current.toFixed(2)} A`}
              accent={mosfetOn}
            />
          </div>

          {/* Warnings */}
          {!chargingAllowed && (
            <div className="rounded-xl bg-status-off-bg/50 border border-status-off-bg p-4 flex gap-3">
              <AlertTriangle className="h-5 w-5 text-status-off-fg shrink-0" />
              <div className="text-xs text-foreground">
                <strong>Overcharge Protection Active.</strong> The battery reached 100% capacity. The MOSFET is off and will not resume charging until the battery drops to 40%.
              </div>
            </div>
          )}
          {!isSunnyEnough && chargingAllowed && (
            <div className="rounded-xl border border-schematic-card-border p-4 flex gap-3">
              <Sun className="h-5 w-5 text-schematic-muted shrink-0" />
              <div className="text-xs text-schematic-muted">
                <strong>Not Enough Sunlight.</strong> Solar voltage must exceed battery voltage to charge. The MOSFET is kept OFF.
              </div>
            </div>
          )}
          {batteryCharge <= 40 && (
            <div className="rounded-xl border border-status-off-bg p-4 flex gap-3 bg-status-off-bg/10">
              <AlertTriangle className="h-5 w-5 text-status-off-fg shrink-0" />
              <div className="text-xs text-foreground">
                <strong>Low Voltage Disconnect.</strong> Battery is at 40%. The DC Load has been automatically turned off and disabled to prevent deep discharge damage.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const Row = ({
  label,
  value,
  badge,
  on,
  accent,
}: {
  label: string;
  value?: string;
  badge?: string;
  on?: boolean;
  accent?: boolean;
}) => (
  <div className="flex items-center justify-between py-2 border-b border-schematic-card-border last:border-0">
    <span className="text-sm text-schematic-muted">{label}</span>
    {badge ? (
      <span
        className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded ${
          on ? "bg-status-on-bg text-status-on-fg" : "bg-schematic-card-border text-schematic-muted"
        }`}
      >
        {badge}
      </span>
    ) : (
      <span
        className={`text-sm font-mono tabular-nums ${
          accent ? "text-status-on-fg font-semibold" : "text-foreground"
        }`}
      >
        {value}
      </span>
    )}
  </div>
);

/* ============== SCHEMATIC PRIMITIVES ============== */

const FlowArrows = ({ path, color, dur, count }: { path: string; color: string; dur: number; count: number }) => (
  <>
    {Array.from({ length: count }).map((_, i) => (
      <g fill={color} key={i}>
        <polygon points="-5,-4 6,0 -5,4">
          <animateMotion 
            dur={`${dur}s`} 
            repeatCount="indefinite" 
            begin={`-${(i / count) * dur}s`} 
            path={path} 
            rotate="auto" 
          />
        </polygon>
      </g>
    ))}
  </>
);

/* ============== SCHEMATIC ============== */

const Schematic = ({
  mosfetOn,
  current,
  batteryCharge,
  sunlight,
  isLoadDrawing,
}: {
  mosfetOn: boolean;
  current: number;
  batteryCharge: number;
  sunlight: number;
  isLoadDrawing: boolean;
}) => {
  const line = "hsl(var(--schematic-line))";
  const muted = "hsl(var(--schematic-muted))";
  const active = "hsl(var(--node-active))";

  // dynamic current flow animation speed
  const flowSpeed = Math.max(0.2, 2 - current * 0.4); // Faster when more current

  return (
    <svg viewBox="0 0 820 400" className="w-full h-auto min-w-[600px]" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="solarGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#f59e0b" stopOpacity={sunlight / 100} />
          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
        </radialGradient>
        
        {/* Animated dashes for current flow */}
        <style>
          {`
            @keyframes flow {
              from { stroke-dashoffset: 24; }
              to { stroke-dashoffset: 0; }
            }
            .current-flow {
              stroke-dasharray: 12 12;
              animation: flow ${flowSpeed}s linear infinite;
            }
            @keyframes flow-load {
              from { stroke-dashoffset: 16; }
              to { stroke-dashoffset: 0; }
            }
            .load-flow {
              stroke-dasharray: 8 8;
              animation: flow-load 1s linear infinite;
            }
          `}
        </style>
      </defs>

      {/* ===== WIRES ===== */}
      <g stroke={line} strokeWidth="1.6" fill="none" strokeLinecap="square">
        {/* Top rail (+) */}
        <path d="M 60 120 L 228 120" /> {/* Solar to Diode */}
        <path d="M 248 120 L 400 120" /> {/* Diode to MOSFET */}
        <path d="M 460 120 L 640 120 L 640 174" /> {/* MOSFET to Battery */}
        <path d="M 640 120 L 760 120 L 760 182" /> {/* Battery to Load */}

        {/* Bottom rail (-) */}
        <path d="M 60 280 L 760 280" /> {/* GND Rail */}
        <path d="M 640 280 L 640 220" /> {/* Battery to GND */}
        <path d="M 760 280 L 760 218" /> {/* Load to GND */}
        
        {/* Controller Connections */}
        <path d="M 340 120 L 340 240 L 390 240" /> {/* V_solar Sense (below components) */}
        <path d="M 540 120 L 540 240 L 470 240" /> {/* V_bat Sense (below components) */}
        <path d="M 430 220 L 430 150" /> {/* Gate Drive (straight up) */}
      </g>

      {/* ===== ANIMATED SIGNAL FLOW (Charging) ===== */}
      {mosfetOn && (
        <g stroke={active} strokeWidth="2.5" fill="none" className="current-flow">
          <path d="M 60 120 L 228 120" />
          <path d="M 248 120 L 400 120" />
          <path d="M 460 120 L 628 120 Q 640 120 640 132 L 640 174" />
          <path d="M 640 220 L 640 268 Q 640 280 628 280 L 60 280" />
          <FlowArrows path="M 60 120 L 228 120" color={active} dur={flowSpeed * 0.8} count={2} />
          <FlowArrows path="M 248 120 L 400 120" color={active} dur={flowSpeed * 0.8} count={1} />
          <FlowArrows path="M 460 120 L 628 120 Q 640 120 640 132 L 640 174" color={active} dur={flowSpeed * 1.2} count={3} />
          <FlowArrows path="M 640 220 L 640 268 Q 640 280 628 280 L 60 280" color={active} dur={flowSpeed * 2} count={4} />
        </g>
      )}

      {/* ===== ANIMATED SIGNAL FLOW (Load Discharging) ===== */}
      {isLoadDrawing && (
        <g stroke="#ef4444" strokeWidth="2.5" fill="none" className="load-flow">
          <path d="M 640 174 L 640 132 Q 640 120 652 120 L 748 120 Q 760 120 760 132 L 760 182" />
          <path d="M 760 218 L 760 268 Q 760 280 748 280 L 652 280 Q 640 280 640 268 L 640 220" />
          <FlowArrows path="M 640 174 L 640 132 Q 640 120 652 120 L 748 120 Q 760 120 760 132 L 760 182" color="#ef4444" dur={0.4} count={3} />
          <FlowArrows path="M 760 218 L 760 268 Q 760 280 748 280 L 652 280 Q 640 280 640 268 L 640 220" color="#ef4444" dur={0.4} count={3} />
        </g>
      )}

      {/* ===== Solar Panel ===== */}
      <g transform="translate(60, 200)">
        <rect x="-40" y="-80" width="80" height="160" fill="hsl(var(--schematic-card))" stroke={line} strokeWidth="2" rx="4" />
        <line x1="-40" y1="-40" x2="40" y2="-40" stroke={line} strokeWidth="1" />
        <line x1="-40" y1="0" x2="40" y2="0" stroke={line} strokeWidth="1" />
        <line x1="-40" y1="40" x2="40" y2="40" stroke={line} strokeWidth="1" />
        <line x1="0" y1="-80" x2="0" y2="80" stroke={line} strokeWidth="1" />
        <circle cx="0" cy="0" r="100" fill="url(#solarGlow)" style={{ mixBlendMode: "screen" }} pointerEvents="none" />
        <text x="0" y="100" textAnchor="middle" fontSize="12" fill={line} fontWeight="600">Solar Panel</text>
        <circle cx="0" cy="-80" r="4" fill={line} /> {/* Positive terminal */}
        <circle cx="0" cy="80" r="4" fill={line} /> {/* Negative terminal */}
        <text x="15" y="-65" fontSize="11" fill={line} fontWeight="bold">+</text>
        <text x="15" y="75" fontSize="11" fill={line} fontWeight="bold">−</text>
      </g>

      {/* ===== Blocking Diode ===== */}
      <g transform="translate(240, 120)">
        <polygon points="-12,-10 -12,10 8,0" fill="hsl(var(--schematic-card))" stroke={line} strokeWidth="1.6" />
        <line x1="8" y1="-10" x2="8" y2="10" stroke={line} strokeWidth="2" />
        <text x="-2" y="-20" textAnchor="middle" fontSize="11" fill={line} fontWeight="600">Blocking Diode</text>
      </g>

      {/* ===== Series MOSFET (High Side P-Channel / N-Channel representation) ===== */}
      <g transform="translate(430, 120)">
        <circle r="30" fill="hsl(var(--schematic-card))" stroke={line} strokeWidth="1.4" />
        {/* Source lead */}
        <line x1="-30" y1="0" x2="-14" y2="0" stroke={mosfetOn ? active : line} strokeWidth="2" />
        <line x1="-14" y1="-12" x2="-14" y2="12" stroke={line} strokeWidth="2" />
        {/* Drain lead */}
        <line x1="14" y1="-12" x2="14" y2="12" stroke={line} strokeWidth="2" />
        <line x1="14" y1="0" x2="30" y2="0" stroke={mosfetOn ? active : line} strokeWidth="2" />
        {/* Channel (solid = ON, dashed = OFF) */}
        {mosfetOn ? (
          <rect x="-6" y="-10" width="12" height="20" fill={active} />
        ) : (
          <g>
            <line x1="-6" y1="-10" x2="6" y2="-10" stroke={line} strokeWidth="2" />
            <line x1="-6" y1="0" x2="6" y2="0" stroke={line} strokeWidth="2" />
            <line x1="-6" y1="10" x2="6" y2="10" stroke={line} strokeWidth="2" />
          </g>
        )}
        {/* Gate */}
        <line x1="-10" y1="20" x2="10" y2="20" stroke={line} strokeWidth="2" />
        <line x1="0" y1="20" x2="0" y2="30" stroke={mosfetOn ? active : line} strokeWidth="2" />
        <text x="0" y="-38" textAnchor="middle" fontSize="12" fill={line} fontWeight="600">MOSFET</text>
        <text x="14" y="36" textAnchor="start" fontSize="10" fill={line} fontWeight="600">GATE</text>
      </g>

      {/* ===== Charge Controller IC ===== */}
      <g transform="translate(430, 240)">
        <rect x="-40" y="-20" width="80" height="40" fill="hsl(var(--schematic-card))" stroke={line} strokeWidth="1.6" rx="3" />
        <text x="0" y="-4" textAnchor="middle" fontSize="10" fill={line} fontWeight="600">Charge</text>
        <text x="0" y="8" textAnchor="middle" fontSize="10" fill={line} fontWeight="600">Controller</text>
        
        {/* Connection points to Controller */}
        <circle cx="-40" cy="0" r="2.5" fill={line} /> {/* V_solar Sense */}
        <circle cx="40" cy="0" r="2.5" fill={line} /> {/* V_bat Sense */}
        <circle cx="0" cy="-20" r="2.5" fill={line} /> {/* Gate Drive out */}
      </g>

      {/* ===== Battery ===== */}
      <g transform="translate(640, 200)">
        <rect x="-24" y="-20" width="48" height="40" fill="hsl(var(--schematic-card))" stroke={line} strokeWidth="2" rx="2" />
        <rect x="-10" y="-26" width="20" height="6" fill={line} />
        {/* Fill indicator */}
        <rect x="-22" y={20 - (batteryCharge / 100) * 38} width="44" height={(batteryCharge / 100) * 38} fill={mosfetOn ? "rgba(34, 197, 94, 0.4)" : "rgba(34, 197, 94, 0.2)"} />
        <text x="0" y="6" textAnchor="middle" fontSize="12" fill={line} fontWeight="bold">{batteryCharge.toFixed(1)}%</text>
        <text x="0" y="40" textAnchor="middle" fontSize="12" fill={line} fontWeight="600">12V Battery</text>
        
        <text x="-35" y="-15" fontSize="14" fill={active} fontWeight="bold">+</text>
        <text x="-35" y="25" fontSize="14" fill={line} fontWeight="bold">−</text>
      </g>

      {/* ===== DC Load ===== */}
      <g transform="translate(760, 200)">
        <circle r="18" fill={isLoadDrawing ? "#ef4444" : "hsl(var(--schematic-card))"} stroke={line} strokeWidth="2" opacity={isLoadDrawing ? 0.2 : 1} />
        <circle r="18" fill="none" stroke={line} strokeWidth="2" />
        <path d="M -6 6 L -6 -2 L 0 -8 L 6 -2 L 6 6" stroke={isLoadDrawing ? "#ef4444" : line} strokeWidth="2" fill="none" />
        <text x="-28" y="4" textAnchor="end" fontSize="11" fill={line} fontWeight="600">DC Load</text>
        {isLoadDrawing && (
          <circle r="26" fill="#ef4444" opacity="0.2">
            <animate attributeName="opacity" values="0.1;0.3;0.1" dur="1s" repeatCount="indefinite" />
          </circle>
        )}
      </g>

      {/* ===== Junction dots ===== */}
      <circle cx="340" cy="120" r="3.5" fill={line} />
      <circle cx="540" cy="120" r="3.5" fill={line} />
      <circle cx="640" cy="120" r="3.5" fill={line} />
      <circle cx="640" cy="280" r="3.5" fill={line} />

      {/* Node labels */}
      <text x="340" y="105" fontSize="11" fill={line} fontWeight="600">V_solar Sense</text>
      <text x="540" y="105" fontSize="11" fill={line} fontWeight="600">V_bat Sense</text>
    </svg>
  );
};