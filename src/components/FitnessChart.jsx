import React, { useState, useEffect } from 'react';
import { TrendingUp, Award, BarChart3, Maximize2, Minimize2 } from 'lucide-react';

const FitnessChart = ({ results = null }) => {
  const [evolutionData, setEvolutionData] = useState([]);
  const [debugInfo, setDebugInfo] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    if (results?.fitness_evolution && results.fitness_evolution.length > 0) {
      console.log('✅ Fitness evolution loaded successfully');
      setEvolutionData(results.fitness_evolution);
      setDebugInfo('');
    } else {
      setEvolutionData([]);
      
      if (!results) {
        setDebugInfo('No hay resultados disponibles');
      } else if (!results.fitness_evolution) {
        setDebugInfo(`Falta propiedad 'fitness_evolution'. Propiedades disponibles: ${Object.keys(results).join(', ')}`);
      } else if (results.fitness_evolution.length === 0) {
        setDebugInfo('fitness_evolution está vacío');
      }
    }
  }, [results]);

  if (!evolutionData.length) {
    return (
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
        <div className="text-center py-8">
          <BarChart3 className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <p className="text-gray-500">No hay datos de evolución disponibles</p>
          <p className="text-sm text-gray-400">Carga un dataset y ejecuta optimización para ver la evolución del fitness</p>
          {debugInfo && (
            <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-xs text-yellow-700 font-mono">{debugInfo}</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  const allValues = evolutionData.flatMap(d => [d.best, d.average, d.worst]);
  const maxValue = Math.max(...allValues);
  const minValue = Math.min(...allValues);
  const valueRange = maxValue - minValue;

  const finalGeneration = evolutionData[evolutionData.length - 1];
  const improvementRatio = evolutionData.length > 1 ? 
    ((finalGeneration.best - evolutionData[0].best) / Math.abs(evolutionData[0].best)) * 100 : 0;

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200">
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            <h3 className="text-lg font-semibold text-gray-900">Evolución del Fitness</h3>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors duration-200"
              title={isExpanded ? "Contraer vista" : "Expandir vista"}
            >
              {isExpanded ? (
                <Minimize2 className="w-4 h-4 text-gray-600" />
              ) : (
                <Maximize2 className="w-4 h-4 text-gray-600" />
              )}
            </button>
          </div>
        </div>
        <p className="text-sm text-gray-600 mt-1">
          Evolución real durante {evolutionData.length} generaciones
        </p>
      </div>

      <div className="p-6">
        <div 
          className={`relative bg-gray-50 rounded-lg p-6 transition-all duration-300 ${
            isExpanded ? 'h-96' : 'h-80'
          }`}
        >
          <div className="absolute inset-6">
            {[0, 0.2, 0.4, 0.6, 0.8, 1].map(value => (
              <div
                key={value}
                className="absolute w-full border-t border-gray-300"
                style={{ bottom: `${value * 100}%` }}
              >
                <span className="absolute -left-16 -top-2 text-xs text-gray-500">
                  {(minValue + valueRange * value).toFixed(3)}
                </span>
              </div>
            ))}
          </div>

          <div className="absolute inset-6">
            {[0, 0.25, 0.5, 0.75, 1].map(value => (
              <div
                key={value}
                className="absolute h-full border-l border-gray-300"
                style={{ left: `${value * 100}%` }}
              >
                <span className="absolute -bottom-6 -left-3 text-xs text-gray-500">
                  {Math.round(evolutionData.length * value)}
                </span>
              </div>
            ))}
          </div>

          <div className="relative h-full">
            <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 100">
              <polyline
                fill="none"
                stroke="#10b981"
                strokeWidth="0.8"
                vectorEffect="non-scaling-stroke"
                points={evolutionData.map((data, index) => {
                  const x = (index / Math.max(1, evolutionData.length - 1)) * 100;
                  const y = 100 - ((data.best - minValue) / Math.max(0.001, valueRange)) * 100;
                  return `${x},${y}`;
                }).join(' ')}
              />
              
              <polyline
                fill="none"
                stroke="#f59e0b"
                strokeWidth="0.6"
                vectorEffect="non-scaling-stroke"
                points={evolutionData.map((data, index) => {
                  const x = (index / Math.max(1, evolutionData.length - 1)) * 100;
                  const y = 100 - ((data.average - minValue) / Math.max(0.001, valueRange)) * 100;
                  return `${x},${y}`;
                }).join(' ')}
              />
              
              <polyline
                fill="none"
                stroke="#ef4444"
                strokeWidth="0.4"
                vectorEffect="non-scaling-stroke"
                points={evolutionData.map((data, index) => {
                  const x = (index / Math.max(1, evolutionData.length - 1)) * 100;
                  const y = 100 - ((data.worst - minValue) / Math.max(0.001, valueRange)) * 100;
                  return `${x},${y}`;
                }).join(' ')}
              />

              {evolutionData.filter((_, index) => index % Math.max(1, Math.floor(evolutionData.length / 15)) === 0).map((data, filteredIndex) => {
                const originalIndex = evolutionData.indexOf(data);
                const x = (originalIndex / Math.max(1, evolutionData.length - 1)) * 100;
                return (
                  <g key={originalIndex}>
                    <circle
                      cx={x}
                      cy={100 - ((data.best - minValue) / Math.max(0.001, valueRange)) * 100}
                      r="1"
                      fill="#10b981"
                      vectorEffect="non-scaling-stroke"
                    />
                    <circle
                      cx={x}
                      cy={100 - ((data.average - minValue) / Math.max(0.001, valueRange)) * 100}
                      r="0.8"
                      fill="#f59e0b"
                      vectorEffect="non-scaling-stroke"
                    />
                    <circle
                      cx={x}
                      cy={100 - ((data.worst - minValue) / Math.max(0.001, valueRange)) * 100}
                      r="0.6"
                      fill="#ef4444"
                      vectorEffect="non-scaling-stroke"
                    />
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <div className="flex justify-center mt-4 space-x-6">
          <div className="flex items-center space-x-2">
            <div className="w-4 h-0.5 bg-green-500"></div>
            <span className="text-sm text-gray-600">Mejor fitness</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-0.5 bg-yellow-500"></div>
            <span className="text-sm text-gray-600">Fitness promedio</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-0.5 bg-red-500"></div>
            <span className="text-sm text-gray-600">Peor fitness</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FitnessChart;