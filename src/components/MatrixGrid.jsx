import React, { useState, useEffect } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Info, Eye, Download, Share2 } from 'lucide-react';

const MatrixGrid = ({ 
  solution, 
  showLegend = true, 
  showMetrics = true,
  interactive = true,
  className = "" 
}) => {
  const [zoom, setZoom] = useState(1);
  const [selectedCell, setSelectedCell] = useState(null);
  const [showTooltip, setShowTooltip] = useState(false);

  if (!solution || !solution.layout_matrix) {
    return (
      <div className="flex items-center justify-center h-64 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
        <div className="text-center">
          <div className="w-16 h-16 bg-gray-200 rounded-full mx-auto mb-4 flex items-center justify-center">
            <Eye className="w-8 h-8 text-gray-400" />
          </div>
          <p className="text-gray-500 font-medium">No hay distribución para mostrar</p>
          <p className="text-gray-400 text-sm">Ejecuta una optimización para ver los resultados</p>
        </div>
      </div>
    );
  }

  const matrix = solution.layout_matrix;
  const height = matrix.length;
  const width = matrix[0]?.length || 0;

  // Función para obtener el estilo de celda según su contenido
  const getCellStyle = (cell) => {
    if (cell === 0) {
      return {
        className: "bg-gray-100 text-gray-400 hover:bg-gray-200",
        symbol: "·",
        label: "Pasillo"
      };
    }

    // Restricciones
    const restrictionStyles = {
      'B': { className: "bg-blue-100 text-blue-800 hover:bg-blue-200", symbol: "🚻", label: "Baño" },
      'E': { className: "bg-green-100 text-green-800 hover:bg-green-200", symbol: "🚪", label: "Salida" },
      'OB': { className: "bg-red-100 text-red-800 hover:bg-red-200", symbol: "🚫", label: "Obstáculo" },
      'EM': { className: "bg-yellow-100 text-yellow-800 hover:bg-yellow-200", symbol: "🚨", label: "Emergencia" },
      'FX': { className: "bg-gray-100 text-gray-800 hover:bg-gray-200", symbol: "📦", label: "Fijo" }
    };

    if (restrictionStyles[cell]) {
      return restrictionStyles[cell];
    }

    // Elementos (por defecto)
    return {
      className: "bg-purple-100 text-purple-800 hover:bg-purple-200 font-semibold",
      symbol: cell.length <= 3 ? cell : cell.substring(0, 3),
      label: `Elemento: ${cell}`
    };
  };  

  // Función para manejar click en celda
  const handleCellClick = (x, y, cell) => {
    if (!interactive) return;
    
    setSelectedCell({ x, y, cell, ...getCellStyle(cell) });
    setShowTooltip(true);
  };

  // Funciones de zoom
  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.2, 2));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.2, 0.4));
  const handleResetZoom = () => setZoom(1);

  // Obtener elementos únicos para la leyenda
  const getUniqueElements = () => {
    const elements = new Set();
    matrix.forEach(row => {
      row.forEach(cell => {
        if (cell !== 0) {
          elements.add(cell);
        }
      });
    });
    return Array.from(elements);
  };

  return (
    <div className={`bg-white rounded-xl shadow-lg border border-gray-200 ${className}`}>
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              Distribución #{solution.id}
            </h3>
            <p className="text-sm text-gray-600">
              {width} × {height} celdas • Puntuación: {solution.fitness_metrics?.total_score?.toFixed(1)}
            </p>
          </div>
          
          {/* Controles */}
          {interactive && (
            <div className="flex items-center space-x-2">
              <button
                onClick={handleZoomOut}
                className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                title="Alejar"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-sm text-gray-600 font-mono min-w-[3rem] text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                onClick={handleZoomIn}
                className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                title="Acercar"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                onClick={handleResetZoom}
                className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                title="Restablecer zoom"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="p-6">
        {/* Grid Container */}
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Matriz */}
          <div className="flex-1">
            <div className="overflow-auto max-h-96 scrollbar-thin">
              <div 
                className="inline-block border border-gray-300 rounded-lg overflow-hidden"
                style={{ transform: `scale(${zoom})`, transformOrigin: 'top left' }}
              >
                {/* Coordenadas superiores */}
                <div className="flex">
                  <div className="w-6 h-6"></div>
                  {Array.from({ length: width }).map((_, x) => (
                    <div key={x} className="w-6 h-6 bg-gray-50 border-r border-gray-300 flex items-center justify-center text-xs font-mono text-gray-600">
                      {x}
                    </div>
                  ))}
                </div>

                {/* Filas de la matriz */}
                {matrix.map((row, y) => (
                  <div key={y} className="flex">
                    {/* Coordenada lateral */}
                    <div className="w-6 h-6 bg-gray-50 border-b border-gray-300 flex items-center justify-center text-xs font-mono text-gray-600">
                      {y}
                    </div>
                    
                    {/* Celdas de la fila */}
                    {row.map((cell, x) => {
                      const cellStyle = getCellStyle(cell);
                      return (
                        <div
                          key={x}
                          className={`w-6 h-6 border-r border-b border-gray-300 flex items-center justify-center text-xs cursor-pointer transition-all duration-200 ${cellStyle.className}`}
                          onClick={() => handleCellClick(x, y, cell)}
                          title={`(${x},${y}) - ${cellStyle.label}`}
                        >
                          {cellStyle.symbol}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Panel lateral */}
          <div className="lg:w-80 space-y-4">
            {/* Leyenda */}
            {showLegend && (
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-3 flex items-center">
                  <Info className="w-4 h-4 mr-2" />
                  Leyenda
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 bg-gray-100 border border-gray-300 rounded flex items-center justify-center text-xs">·</div>
                    <span className="text-gray-600">Pasillo libre</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 bg-blue-100 border border-gray-300 rounded flex items-center justify-center text-xs">🚻</div>
                    <span className="text-gray-600">Baño</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 bg-green-100 border border-gray-300 rounded flex items-center justify-center text-xs">🚪</div>
                    <span className="text-gray-600">Salida</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 bg-purple-100 border border-gray-300 rounded flex items-center justify-center text-xs font-bold">E</div>
                    <span className="text-gray-600">Elementos</span>
                  </div>
                </div>

                {/* Elementos únicos */}
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <h5 className="font-medium text-gray-700 mb-2">Elementos en esta distribución:</h5>
                  <div className="space-y-1">
                    {getUniqueElements().filter(el => !['B', 'E', 'OB', 'EM', 'FX'].includes(el)).map(element => (
                      <div key={element} className="flex items-center space-x-2 text-sm">
                        <div className="w-3 h-3 bg-purple-100 border border-purple-300 rounded"></div>
                        <span className="text-gray-600 font-mono">{element}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Métricas */}
            {showMetrics && solution.fitness_metrics && (
              <div className="bg-white border border-gray-200 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-3">Métricas de Calidad</h4>
                <div className="space-y-3">
                  {[
                    { label: "Puntuación Total", value: solution.fitness_metrics.total_score, max: 100, color: "blue" },
                    { label: "Accesibilidad", value: solution.fitness_metrics.accessibility_score, max: 100, color: "green" },
                    { label: "Flujo", value: solution.fitness_metrics.flow_score, max: 100, color: "purple" },
                    { label: "Separación", value: solution.fitness_metrics.separation_score, max: 100, color: "orange" }
                  ].map(metric => (
                    <div key={metric.label}>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-sm text-gray-600">{metric.label}</span>
                        <span className="text-sm font-medium">{metric.value?.toFixed(1)}</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className={`bg-${metric.color}-500 h-2 rounded-full transition-all duration-500`}
                          style={{ width: `${(metric.value / metric.max) * 100}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tooltip de celda seleccionada */}
      {showTooltip && selectedCell && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={() => setShowTooltip(false)}>
          <div className="bg-white rounded-lg p-4 max-w-sm mx-4 shadow-xl" onClick={e => e.stopPropagation()}>
            <h4 className="font-medium text-gray-900 mb-2">Información de Celda</h4>
            <div className="space-y-2 text-sm">
              <div><span className="text-gray-600">Posición:</span> <span className="font-mono">({selectedCell.x}, {selectedCell.y})</span></div>
              <div><span className="text-gray-600">Contenido:</span> <span className="font-medium">{selectedCell.label}</span></div>
              <div className="flex items-center space-x-2">
                <span className="text-gray-600">Vista:</span>
                <div className={`w-6 h-6 border border-gray-300 rounded flex items-center justify-center text-xs ${selectedCell.className}`}>
                  {selectedCell.symbol}
                </div>
              </div>
            </div>
            <button 
              onClick={() => setShowTooltip(false)}
              className="mt-3 w-full bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium py-2 px-4 rounded-lg transition-colors text-sm"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default MatrixGrid;