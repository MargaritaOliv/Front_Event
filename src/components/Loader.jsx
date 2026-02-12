import { Loader2, Zap, Brain, Target } from 'lucide-react';

const Loader = ({ 
  message = "Optimizando distribución...", 
  showProgress = false, 
  progress = 0,
  stage = "Inicializando algoritmo genético"
}) => {
  const stages = [
    { icon: Brain, text: "Inicializando algoritmo genético", color: "text-blue-500" },
    { icon: Zap, text: "Generando población inicial", color: "text-yellow-500" },
    { icon: Target, text: "Evaluando soluciones", color: "text-green-500" },
    { icon: Loader2, text: "Optimizando distribución", color: "text-purple-500" }
  ];

  const currentStage = stages.find(s => s.text === stage) || stages[0];
  const StageIcon = currentStage.icon;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="relative inline-block">
            <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mb-4 mx-auto">
              <StageIcon className={`w-8 h-8 ${currentStage.color} animate-spin`} />
            </div>
            {/* Anillos de carga */}
            <div className="absolute inset-0 rounded-full border-2 border-primary-200 animate-pulse"></div>
            <div className="absolute inset-2 rounded-full border-2 border-primary-300 animate-ping"></div>
          </div>
          
          <h3 className="text-xl font-semibold text-gray-900 mb-2">
            {message}
          </h3>
          <p className="text-sm text-gray-600">
            {stage}
          </p>
        </div>

        {/* Barra de progreso */}
        {showProgress && (
          <div className="mb-6">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium text-gray-700">Progreso</span>
              <span className="text-sm font-medium text-primary-600">{Math.round(progress)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-gradient-to-r from-primary-500 to-primary-600 h-2 rounded-full transition-all duration-500 ease-out"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>
        )}

        {/* Stages */}
        <div className="space-y-3">
          {stages.map((stageItem, index) => {
            const Icon = stageItem.icon;
            const isActive = stageItem.text === stage;
            const isCompleted = stages.findIndex(s => s.text === stage) > index;
            
            return (
              <div 
                key={index}
                className={`flex items-center space-x-3 p-2 rounded-lg transition-all duration-300 ${
                  isActive ? 'bg-primary-50 border-l-4 border-primary-500' : 
                  isCompleted ? 'bg-green-50' : 'bg-gray-50'
                }`}
              >
                <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                  isActive ? 'bg-primary-100' : 
                  isCompleted ? 'bg-green-100' : 'bg-gray-100'
                }`}>
                  <Icon className={`w-4 h-4 ${
                    isActive ? stageItem.color + ' animate-pulse' : 
                    isCompleted ? 'text-green-600' : 'text-gray-400'
                  }`} />
                </div>
                <span className={`text-sm ${
                  isActive ? 'text-primary-700 font-medium' : 
                  isCompleted ? 'text-green-700' : 'text-gray-500'
                }`}>
                  {stageItem.text}
                </span>
                {isCompleted && (
                  <div className="ml-auto">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Tips durante la carga */}
        <div className="mt-6 p-4 bg-blue-50 rounded-lg">
          <h4 className="text-sm font-medium text-blue-900 mb-2">💡 Tip</h4>
          <p className="text-xs text-blue-700">
            El algoritmo genético está explorando miles de configuraciones posibles 
            para encontrar la distribución óptima que maximice el flujo de personas 
            y respete todas las restricciones.
          </p>
        </div>

        {/* Animated dots */}
        <div className="flex justify-center mt-4 space-x-1">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="w-2 h-2 bg-primary-400 rounded-full animate-bounce"
              style={{ animationDelay: `${i * 0.1}s` }}
            ></div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Componente de carga simple para uso en formularios
export const SimpleLoader = ({ size = "md", color = "primary" }) => {
  const sizeClasses = {
    sm: "w-4 h-4",
    md: "w-6 h-6",
    lg: "w-8 h-8"
  };

  const colorClasses = {
    primary: "text-primary-600",
    white: "text-white",
    gray: "text-gray-600"
  };

  return (
    <Loader2 className={`${sizeClasses[size]} ${colorClasses[color]} animate-spin`} />
  );
};

// Loader para elementos específicos
export const ElementLoader = ({ className = "" }) => {
  return (
    <div className={`animate-pulse ${className}`}>
      <div className="bg-gray-200 rounded h-4 w-3/4 mb-2"></div>
      <div className="bg-gray-200 rounded h-3 w-1/2"></div>
    </div>
  );
};

export const MatrixSkeleton = ({ width = 10, height = 8 }) => {
  return (
    <div className="space-y-1">
      {Array.from({ length: height }).map((_, y) => (
        <div key={y} className="flex space-x-1">
          {Array.from({ length: width }).map((_, x) => (
            <div
              key={x}
              className="w-6 h-6 bg-gray-200 animate-pulse rounded"
            ></div>
          ))}
        </div>
      ))}
    </div>
  );
};

export default Loader;