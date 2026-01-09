import React, { useMemo, useState, useRef, useEffect } from 'react';
import { GraphData } from '../types';
import { ZoomIn, ZoomOut, RefreshCw, Move } from 'lucide-react';

interface Graph2DProps {
  data: GraphData;
  className?: string;
}

const Graph2D: React.FC<Graph2DProps> = ({ data, className = '' }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 600, height: 400 });
  
  // View State
  const [view, setView] = useState({
    centerX: 0,
    centerY: 0,
    zoom: 1,
    xRangeBase: 10,
    yRangeBase: 10
  });

  const [hoverInfo, setHoverInfo] = useState<{
    screenX: number;
    screenY: number;
    mathX: number;
    mathY: number;
  } | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{x: number, y: number} | null>(null);
  const viewStartRef = useRef(view);

  // Initialize View on Data Change
  useEffect(() => {
     // Fallback to [-10, 10] if ranges are undefined, though schema requires them
     const xMin = data.suggested_x_range?.[0] ?? -10;
     const xMax = data.suggested_x_range?.[1] ?? 10;
     const yMin = data.suggested_y_range?.[0] ?? -10;
     const yMax = data.suggested_y_range?.[1] ?? 10;
     
     setView({
       centerX: (xMin + xMax) / 2,
       centerY: (yMin + yMax) / 2,
       zoom: 1,
       xRangeBase: xMax - xMin,
       yRangeBase: yMax - yMin
     });
     setHoverInfo(null);
  }, [data]);

  // Handle Resize
  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.offsetWidth,
          height: Math.min(500, containerRef.current.offsetWidth * 0.75) // 4:3 aspect ratio max
        });
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const { width, height } = dimensions;

  // Computed math ranges based on view
  const xRangeCurrent = view.xRangeBase / view.zoom;
  const yRangeCurrent = view.yRangeBase / view.zoom;
  
  const xMin = view.centerX - xRangeCurrent / 2;
  const xMax = view.centerX + xRangeCurrent / 2;
  const yMin = view.centerY - yRangeCurrent / 2;
  const yMax = view.centerY + yRangeCurrent / 2;

  // Coordinate transforms
  const toScreenX = (x: number) => ((x - xMin) / (xMax - xMin)) * width;
  const toScreenY = (y: number) => height - ((y - yMin) / (yMax - yMin)) * height;
  
  const toMathX = (sx: number) => xMin + (sx / width) * (xMax - xMin);

  // Function evaluator
  const func = useMemo(() => {
     // eslint-disable-next-line no-new-func
     return new Function('x', `try { return ${data.javascript_formula}; } catch(e) { return NaN; }`);
  }, [data.javascript_formula]);

  // Calculations for rendering
  const graphDetails = useMemo(() => {
      let isFirst = true;
      let pathD = "";
      
      const step = (xMax - xMin) / width;
      // We extend slightly beyond view to ensure lines connect cleanly at edges
      const renderXMin = xMin - step * 10;
      const renderXMax = xMax + step * 10;

      for (let x = renderXMin; x <= renderXMax; x += step) {
        const y = func(x);
        
        if (isNaN(y) || !isFinite(y)) {
          isFirst = true;
          continue;
        }

        const clampedY = Math.max(yMin - yRangeCurrent * 10, Math.min(yMax + yRangeCurrent * 10, y));
        
        const screenX = toScreenX(x);
        const screenY = toScreenY(clampedY);

        if (isFirst) {
          pathD += `M ${screenX.toFixed(1)} ${screenY.toFixed(1)}`;
          isFirst = false;
        } else {
          pathD += ` L ${screenX.toFixed(1)} ${screenY.toFixed(1)}`;
        }
      }

      // Grid Lines
      const gridLinesX = [];
      const gridLinesY = [];
      
      // Adaptive grid steps
      const xGridStep = Math.pow(10, Math.floor(Math.log10(xRangeCurrent / 4)));
      const yGridStep = Math.pow(10, Math.floor(Math.log10(yRangeCurrent / 4)));

      const startXGrid = Math.floor(xMin / xGridStep) * xGridStep;
      for (let x = startXGrid; x < xMax; x += xGridStep) {
        gridLinesX.push({ val: x, pos: toScreenX(x) });
      }

      const startYGrid = Math.floor(yMin / yGridStep) * yGridStep;
      for (let y = startYGrid; y < yMax; y += yGridStep) {
        gridLinesY.push({ val: y, pos: toScreenY(y) });
      }

      // Key Points
      const visibleKeyPoints = (data.key_points || []).map(kp => {
         if (kp.x < xMin || kp.x > xMax || kp.y < yMin || kp.y > yMax) return null;
         return {
           ...kp,
           screenX: toScreenX(kp.x),
           screenY: toScreenY(kp.y)
         };
      }).filter(Boolean);

      return {
          pathD,
          gridLinesX,
          gridLinesY,
          visibleKeyPoints,
          yAxisX: toScreenX(0),
          xAxisY: toScreenY(0)
      };
  }, [xMin, xMax, yMin, yMax, width, height, func, data.key_points, toScreenX, toScreenY, yRangeCurrent, xRangeCurrent]);

  // Handlers
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const zoomFactor = 1.1;
    const direction = e.deltaY < 0 ? 1 : -1;
    const newZoom = Math.max(0.01, Math.min(1000, view.zoom * (direction > 0 ? zoomFactor : 1/zoomFactor)));
    setView(v => ({...v, zoom: newZoom}));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    viewStartRef.current = view;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    if (!isDragging) {
        const mathX = toMathX(mouseX);
        const mathY = func(mathX);
        
        if (!isNaN(mathY) && isFinite(mathY)) {
            setHoverInfo({
                screenX: mouseX,
                screenY: toScreenY(mathY),
                mathX,
                mathY
            });
        } else {
            setHoverInfo(null);
        }
    } else {
        setHoverInfo(null);
    }

    if (isDragging && dragStartRef.current) {
        const dx = e.clientX - dragStartRef.current.x;
        const dy = e.clientY - dragStartRef.current.y;
        
        const xPerPixel = xRangeCurrent / width;
        const yPerPixel = yRangeCurrent / height;

        setView(v => ({
            ...v,
            centerX: viewStartRef.current.centerX - dx * xPerPixel,
            centerY: viewStartRef.current.centerY + dy * yPerPixel
        }));
    }
  };

  const handleMouseUp = () => setIsDragging(false);
  const handleMouseLeave = () => {
      setIsDragging(false);
      setHoverInfo(null);
  };

  const resetView = () => {
     const xMin = data.suggested_x_range?.[0] ?? -10;
     const xMax = data.suggested_x_range?.[1] ?? 10;
     const yMin = data.suggested_y_range?.[0] ?? -10;
     const yMax = data.suggested_y_range?.[1] ?? 10;
     setView({
       centerX: (xMin + xMax) / 2,
       centerY: (yMin + yMax) / 2,
       zoom: 1,
       xRangeBase: xMax - xMin,
       yRangeBase: yMax - yMin
     });
  };

  return (
    <div className={`w-full bg-slate-900 border border-slate-700 rounded-xl overflow-hidden shadow-inner flex flex-col ${className}`}>
      
      {/* Controls Header */}
      <div className="flex items-center justify-between p-2 border-b border-slate-800 bg-slate-800/50">
        <div className="flex items-center gap-4 text-xs font-mono text-slate-400">
           <div className="flex items-center gap-1">
              <span className="text-slate-600">X:</span> 
              [{xMin.toFixed(1)}, {xMax.toFixed(1)}]
           </div>
           <div className="flex items-center gap-1">
              <span className="text-slate-600">Y:</span> 
              [{yMin.toFixed(1)}, {yMax.toFixed(1)}]
           </div>
        </div>

        <div className="flex gap-1">
          <button 
            onClick={() => setView(v => ({...v, zoom: v.zoom / 1.5}))}
            className="p-1.5 hover:bg-slate-700 rounded text-slate-300 transition-colors" 
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button 
            onClick={resetView}
            className="p-1.5 hover:bg-slate-700 rounded text-slate-300 transition-colors"
            title="Reset View"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button 
            onClick={() => setView(v => ({...v, zoom: v.zoom * 1.5}))}
            className="p-1.5 hover:bg-slate-700 rounded text-slate-300 transition-colors"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Graph Area */}
      <div 
        ref={containerRef}
        className={`relative cursor-crosshair active:cursor-grabbing touch-none select-none`}
        style={{ height: height }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onWheel={handleWheel}
      >
        {/* Instructions Overlay (fades out on interact) */}
        {!isDragging && !hoverInfo && view.zoom === 1 && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20">
                <div className="flex items-center gap-2 text-slate-400 text-sm">
                    <Move className="w-4 h-4" /> Drag to pan • Scroll to zoom
                </div>
            </div>
        )}

        <svg 
          width="100%" 
          height="100%" 
          viewBox={`0 0 ${width} ${height}`} 
          preserveAspectRatio="none"
          className="block"
        >
          {/* Grid X */}
          {graphDetails.gridLinesX.map((g, i) => (
             <g key={`gx-${i}`}>
               <line x1={g.pos} y1={0} x2={g.pos} y2={height} stroke="#334155" strokeWidth="1" strokeDasharray="4 4" />
               <text x={g.pos + 4} y={height - 5} fill="#64748b" fontSize="10">{parseFloat(g.val.toPrecision(4))}</text>
             </g>
          ))}

          {/* Grid Y */}
          {graphDetails.gridLinesY.map((g, i) => (
             <g key={`gy-${i}`}>
               <line x1={0} y1={g.pos} x2={width} y2={g.pos} stroke="#334155" strokeWidth="1" strokeDasharray="4 4" />
               <text x={4} y={g.pos - 4} fill="#64748b" fontSize="10">{parseFloat(g.val.toPrecision(4))}</text>
             </g>
          ))}

          {/* Axes */}
          {graphDetails.yAxisX >= 0 && graphDetails.yAxisX <= width && (
            <line x1={graphDetails.yAxisX} y1={0} x2={graphDetails.yAxisX} y2={height} stroke="#94a3b8" strokeWidth="2" />
          )}
          {graphDetails.xAxisY >= 0 && graphDetails.xAxisY <= height && (
            <line x1={0} y1={graphDetails.xAxisY} x2={width} y2={graphDetails.xAxisY} stroke="#94a3b8" strokeWidth="2" />
          )}

          {/* The Function Curve */}
          <path d={graphDetails.pathD} fill="none" stroke="#22d3ee" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />

          {/* Key Points */}
          {graphDetails.visibleKeyPoints.map((p, i) => (
             <g key={`p-${i}`}>
               <circle cx={p!.screenX} cy={p!.screenY} r="4" fill="#6366f1" stroke="white" strokeWidth="2" />
               <text 
                  x={p!.screenX + 8} 
                  y={p!.screenY - 8} 
                  fill="white" 
                  fontSize="11" 
                  fontWeight="bold"
                  stroke="#0f172a"
                  strokeWidth="3"
                  paintOrder="stroke"
               >
                 {p!.label}
               </text>
             </g>
          ))}

          {/* Interactive Hover Point */}
          {hoverInfo && !isDragging && (
             <g>
                {/* Vertical Tracing Line */}
                <line 
                    x1={hoverInfo.screenX} 
                    y1={0} 
                    x2={hoverInfo.screenX} 
                    y2={height} 
                    stroke="#fb7185" 
                    strokeWidth="1" 
                    strokeDasharray="2 2" 
                />
                
                {/* Point on Curve */}
                <circle 
                    cx={hoverInfo.screenX} 
                    cy={hoverInfo.screenY} 
                    r="5" 
                    fill="#fb7185" 
                    stroke="white" 
                    strokeWidth="2" 
                />

                {/* Tooltip Box */}
                <g transform={`translate(${
                    Math.min(width - 140, Math.max(10, hoverInfo.screenX + 15))
                }, ${
                    Math.min(height - 50, Math.max(10, hoverInfo.screenY - 40))
                })`}>
                    <rect width="130" height="45" rx="6" fill="rgba(15, 23, 42, 0.9)" stroke="#475569" />
                    <text x="10" y="20" fill="#94a3b8" fontSize="10" fontFamily="monospace">x: {hoverInfo.mathX.toFixed(3)}</text>
                    <text x="10" y="35" fill="#f8fafc" fontSize="11" fontWeight="bold" fontFamily="monospace">y: {hoverInfo.mathY.toFixed(3)}</text>
                </g>
             </g>
          )}

        </svg>
      </div>
    </div>
  );
};

export default Graph2D;