import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Play, Download, AlertCircle, CheckCircle, Sparkles, Database, X } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';

import MatrixGrid from '../components/MatrixGrid';
import Loader from '../components/Loader';
import FitnessChart from '../components/FitnessChart';
import { api, apiUtils } from '../service/api';
import { loadCompleteDataset, loadElementsOnly, loadRestrictionsOnly, availableDatasets } from '../service/datasetLoader';

const Home = () => {
  // Estados principales
  const [formData, setFormData] = useState({
    width: 15,
    height: 10,
    elements: [],
    restrictions: [],
    population_size: 50,
    generations: 100,
    mutation_rate: 0.1,
    crossover_rate: 0.8,
    max_time_seconds: 60,
    elite_size: 5
  });

  const [isLoading, setIsLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState("Inicializando algoritmo genético");
  const [results, setResults] = useState(null);
  const [apiConnected, setApiConnected] = useState(null);
  const [validationErrors, setValidationErrors] = useState([]);
  
  // Estados para datasets
  const [showDatasetModal, setShowDatasetModal] = useState(false);
  const [loadingDataset, setLoadingDataset] = useState(false);

  // Tipos disponibles
  const elementTypes = [
    { value: 'stand', label: 'Stand', color: 'blue' },
    { value: 'stage', label: 'Escenario', color: 'purple' },
    { value: 'food_area', label: 'Área de Comida', color: 'orange' },
    { value: 'rest_area', label: 'Área de Descanso', color: 'green' },
    { value: 'info_point', label: 'Punto de Información', color: 'gray' }
  ];

  const restrictionTypes = [
    { value: 'exit', label: 'Salida', color: 'green' },
    { value: 'bathroom', label: 'Baño', color: 'blue' },
    { value: 'obstacle', label: 'Obstáculo', color: 'red' },
    { value: 'emergency', label: 'Emergencia', color: 'yellow' },
    { value: 'fixed_element', label: 'Elemento Fijo', color: 'gray' }
  ];

  // Verificar conexión con API al cargar
  useEffect(() => {
    checkApiConnection();
  }, []);

  const checkApiConnection = async () => {
    const connection = await apiUtils.checkConnection();
    setApiConnected(connection.connected);
    
    if (!connection.connected) {
      toast.error(`Error de conexión: ${connection.message}`);
    }
  };

  // Función para cargar dataset
  const loadDataset = async (datasetName, type = 'complete') => {
    try {
      setLoadingDataset(true);
      let dataset;
      
      switch(type) {
        case 'elements':
          dataset = await loadElementsOnly(datasetName);
          setFormData(prev => ({
            ...prev,
            width: dataset.dimensions.width,
            height: dataset.dimensions.height,
            elements: dataset.elements
          }));
          toast.success(`Elementos del dataset "${dataset.name}" cargados`);
          break;
          
        case 'restrictions':
          dataset = await loadRestrictionsOnly(datasetName);
          setFormData(prev => ({
            ...prev,
            width: dataset.dimensions.width,
            height: dataset.dimensions.height,
            restrictions: dataset.restrictions
          }));
          toast.success(`Restricciones del dataset "${dataset.name}" cargadas`);
          break;
          
        default: // complete
          dataset = await loadCompleteDataset(datasetName);
          setFormData(prev => ({
            ...prev,
            width: dataset.dimensions.width,
            height: dataset.dimensions.height,
            elements: dataset.elements,
            restrictions: dataset.restrictions
          }));
          toast.success(`Dataset completo "${dataset.name}" cargado exitosamente`);
      }
      
      setShowDatasetModal(false);
    } catch (error) {
      toast.error(`Error cargando dataset: ${error.message}`);
    } finally {
      setLoadingDataset(false);
    }
  };

  // Agregar elemento
  const addElement = () => {
    const newElement = {
      id: `elemento_${Date.now()}`,
      type: 'stand',
      width: 3,
      height: 3,
      priority: 5,
      requires_access: true
    };
    setFormData(prev => ({
      ...prev,
      elements: [...prev.elements, newElement]
    }));
  };

  // Eliminar elemento
  const removeElement = (index) => {
    setFormData(prev => ({
      ...prev,
      elements: prev.elements.filter((_, i) => i !== index)
    }));
  };

  // Actualizar elemento
  const updateElement = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      elements: prev.elements.map((elem, i) => 
        i === index ? { ...elem, [field]: value } : elem
      )
    }));
  };

  // Agregar restricción
  const addRestriction = () => {
    const newRestriction = {
      id: `restriccion_${Date.now()}`,
      type: 'exit',
      coordinates: [{ x: 0, y: 0 }],
      description: ''
    };
    setFormData(prev => ({
      ...prev,
      restrictions: [...prev.restrictions, newRestriction]
    }));
  };

  // Eliminar restricción
  const removeRestriction = (index) => {
    setFormData(prev => ({
      ...prev,
      restrictions: prev.restrictions.filter((_, i) => i !== index)
    }));
  };

  // Actualizar restricción
  const updateRestriction = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      restrictions: prev.restrictions.map((restr, i) => 
        i === index ? { ...restr, [field]: value } : restr
      )
    }));
  };

  // Agregar coordenada a restricción
  const addCoordinate = (restrictionIndex) => {
    setFormData(prev => ({
      ...prev,
      restrictions: prev.restrictions.map((restr, i) => 
        i === restrictionIndex 
          ? { ...restr, coordinates: [...restr.coordinates, { x: 0, y: 0 }] }
          : restr
      )
    }));
  };

  // Eliminar coordenada de restricción
  const removeCoordinate = (restrictionIndex, coordIndex) => {
    setFormData(prev => ({
      ...prev,
      restrictions: prev.restrictions.map((restr, i) => 
        i === restrictionIndex 
          ? { ...restr, coordinates: restr.coordinates.filter((_, ci) => ci !== coordIndex) }
          : restr
      )
    }));
  };

  // Validar formulario
  const validateForm = () => {
    const validation = apiUtils.validateFormData(formData);
    setValidationErrors(validation.errors);
    return validation.isValid;
  };

  // Ejecutar optimización
  const optimizeLayout = async () => {
    if (!validateForm()) {
      toast.error('Por favor corrige los errores en el formulario');
      return;
    }

    if (!apiConnected) {
      toast.error('No hay conexión con la API');
      return;
    }

    setIsLoading(true);
    setResults(null);
    
    try {
      // Simular etapas de carga
      const stages = [
        "Inicializando algoritmo genético",
        "Generando población inicial", 
        "Evaluando soluciones",
        "Optimizando distribución"
      ];

      let currentStage = 0;
      const stageInterval = setInterval(() => {
        if (currentStage < stages.length - 1) {
          currentStage++;
          setLoadingStage(stages[currentStage]);
        }
      }, 2000);

      const requestData = apiUtils.formatOptimizationRequest(formData);
      const response = await api.optimizeLayout(requestData);

      clearInterval(stageInterval);
      
      setResults(response);
      toast.success(`¡Optimización completada! ${response.solutions.length} soluciones encontradas`);
      
    } catch (error) {
      console.error('Error:', error);
      toast.error(error.message || 'Error durante la optimización');
    } finally {
      setIsLoading(false);
      setLoadingStage("Inicializando algoritmo genético");
    }
  };

  // Exportar resultados
  const exportResults = () => {
    if (!results) return;
    
    const dataStr = JSON.stringify(results, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `eventoespacio_resultados_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    
    URL.revokeObjectURL(url);
    toast.success('Resultados exportados');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Toaster position="top-right" />
      
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-blue-700 rounded-lg flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">EventoEspacio</h1>
                <p className="text-sm text-gray-600">Sistema de Optimización Espacial</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              {/* Indicador de conexión */}
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${apiConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
                <span className="text-sm text-gray-600">
                  {apiConnected ? 'Conectado' : 'Desconectado'}
                </span>
              </div>
              
              {results && (
                <button
                  onClick={exportResults}
                  className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium py-2 px-4 rounded-lg transition-colors duration-200 flex items-center space-x-2"
                >
                  <Download className="w-4 h-4" />
                  <span>Exportar</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Panel de configuración */}
          <div className="lg:col-span-1 space-y-6">
            {/* Dimensiones del espacio */}
            <div className="bg-white rounded-xl shadow-lg border border-gray-200">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900">Dimensiones del Espacio</h2>
              </div>
              <div className="px-6 py-4 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Ancho</label>
                    <input
                      type="number"
                      min="5"
                      max="100"
                      value={formData.width}
                      onChange={(e) => setFormData(prev => ({ ...prev, width: parseInt(e.target.value) }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Alto</label>
                    <input
                      type="number"
                      min="5"
                      max="100"
                      value={formData.height}
                      onChange={(e) => setFormData(prev => ({ ...prev, height: parseInt(e.target.value) }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                    />
                  </div>
                </div>
                <div className="text-sm text-gray-600">
                  Área total: {formData.width * formData.height} celdas
                </div>
              </div>
            </div>

            {/* Elementos */}
            <div className="bg-white rounded-xl shadow-lg border border-gray-200">
              <div className="px-6 py-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-gray-900">Elementos ({formData.elements.length})</h2>
                  <button
                    onClick={addElement}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 flex items-center space-x-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Agregar</span>
                  </button>
                </div>
              </div>
              <div className="px-6 py-4">
                {formData.elements.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <div className="w-12 h-12 bg-gray-100 rounded-full mx-auto mb-3 flex items-center justify-center">
                      <Plus className="w-6 h-6 text-gray-400" />
                    </div>
                    <p>No hay elementos agregados</p>
                    <p className="text-sm">Haz clic en "Agregar" para comenzar</p>
                  </div>
                ) : (
                  <div className="space-y-4 max-h-64 overflow-y-auto">
                    {formData.elements.map((element, index) => (
                      <div key={index} className="border border-gray-200 rounded-lg p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <input
                            type="text"
                            value={element.id}
                            onChange={(e) => updateElement(index, 'id', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-sm"
                            placeholder="ID del elemento"
                          />
                          <button
                            onClick={() => removeElement(index)}
                            className="text-red-500 hover:text-red-700 p-1 ml-2"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            value={element.type}
                            onChange={(e) => updateElement(index, 'type', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-sm"
                          >
                            {elementTypes.map(type => (
                              <option key={type.value} value={type.value}>{type.label}</option>
                            ))}
                          </select>
                          <input
                            type="number"
                            min="1"
                            max="10"
                            value={element.priority}
                            onChange={(e) => updateElement(index, 'priority', parseInt(e.target.value))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-sm"
                            placeholder="Prioridad"
                          />
                        </div>
                        
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="number"
                            min="1"
                            max="20"
                            value={element.width}
                            onChange={(e) => updateElement(index, 'width', parseInt(e.target.value))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-sm"
                            placeholder="Ancho"
                          />
                          <input
                            type="number"
                            min="1"
                            max="20"
                            value={element.height}
                            onChange={(e) => updateElement(index, 'height', parseInt(e.target.value))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-sm"
                            placeholder="Alto"
                          />
                        </div>
                        
                        <label className="flex items-center space-x-2 text-sm">
                          <input
                            type="checkbox"
                            checked={element.requires_access}
                            onChange={(e) => updateElement(index, 'requires_access', e.target.checked)}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span>Requiere acceso directo</span>
                        </label>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Restricciones */}
            <div className="bg-white rounded-xl shadow-lg border border-gray-200">
              <div className="px-6 py-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-gray-900">Restricciones ({formData.restrictions.length})</h2>
                  <button
                    onClick={addRestriction}
                    className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium py-2 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 flex items-center space-x-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Agregar</span>
                  </button>
                </div>
              </div>
              <div className="px-6 py-4">
                {formData.restrictions.length === 0 ? (
                  <div className="text-center py-6 text-gray-500">
                    <p>No hay restricciones definidas</p>
                    <p className="text-sm">Las restricciones son opcionales</p>
                  </div>
                ) : (
                  <div className="space-y-4 max-h-48 overflow-y-auto">
                    {formData.restrictions.map((restriction, index) => (
                      <div key={index} className="border border-gray-200 rounded-lg p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <input
                            type="text"
                            value={restriction.id}
                            onChange={(e) => updateRestriction(index, 'id', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-sm"
                            placeholder="ID de restricción"
                          />
                          <button
                            onClick={() => removeRestriction(index)}
                            className="text-red-500 hover:text-red-700 p-1 ml-2"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        
                        <select
                          value={restriction.type}
                          onChange={(e) => updateRestriction(index, 'type', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-sm"
                        >
                          {restrictionTypes.map(type => (
                            <option key={type.value} value={type.value}>{type.label}</option>
                          ))}
                        </select>
                        
                        <input
                          type="text"
                          value={restriction.description}
                          onChange={(e) => updateRestriction(index, 'description', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-sm"
                          placeholder="Descripción (opcional)"
                        />
                        
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-gray-700">Coordenadas</span>
                            <button
                              onClick={() => addCoordinate(index)}
                              className="text-blue-600 hover:text-blue-800 text-sm"
                            >
                              + Agregar
                            </button>
                          </div>
                          <div className="space-y-2">
                            {restriction.coordinates.map((coord, coordIndex) => (
                              <div key={coordIndex} className="flex items-center space-x-2">
                                <input
                                  type="number"
                                  min="0"
                                  value={coord.x}
                                  onChange={(e) => {
                                    const newCoords = [...restriction.coordinates];
                                    newCoords[coordIndex].x = parseInt(e.target.value);
                                    updateRestriction(index, 'coordinates', newCoords);
                                  }}
                                  className="w-16 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-sm"
                                  placeholder="X"
                                />
                                <input
                                  type="number"
                                  min="0"
                                  value={coord.y}
                                  onChange={(e) => {
                                    const newCoords = [...restriction.coordinates];
                                    newCoords[coordIndex].y = parseInt(e.target.value);
                                    updateRestriction(index, 'coordinates', newCoords);
                                  }}
                                  className="w-16 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-sm"
                                  placeholder="Y"
                                />
                                <button
                                  onClick={() => removeCoordinate(index, coordIndex)}
                                  className="text-red-500 hover:text-red-700 p-1"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Errores de validación */}
            {validationErrors.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-center space-x-2 mb-2">
                  <AlertCircle className="w-5 h-5 text-red-500" />
                  <span className="font-medium text-red-800">Errores de Validación</span>
                </div>
                <ul className="text-sm text-red-700 space-y-1">
                  {validationErrors.map((error, index) => (
                    <li key={index}>• {error}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Botones de acción */}
            <div className="space-y-3">
              <button
                onClick={optimizeLayout}
                disabled={isLoading || !apiConnected}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Play className="w-5 h-5" />
                <span>{isLoading ? 'Optimizando...' : 'Optimizar Distribución'}</span>
              </button>
              
              {/* Botón para cargar datasets */}
              <button
                onClick={() => setShowDatasetModal(true)}
                className="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 flex items-center justify-center space-x-2"
              >
                <Database className="w-4 h-4" />
                <span>Cargar Dataset</span>
              </button>
            </div>
          </div>

          {/* Panel de resultados */}
          <div className="lg:col-span-2">
            {isLoading && (
              <Loader 
                message="Optimizando distribución espacial..."
                stage={loadingStage}
                showProgress={false}
              />
            )}

            {!isLoading && !results && (
              <div className="space-y-6">
                <div className="flex items-center justify-center h-96 bg-white rounded-xl shadow-lg border border-gray-200">
                  <div className="text-center">
                    <div className="w-24 h-24 bg-gradient-to-r from-blue-500 to-blue-700 rounded-full mx-auto mb-6 flex items-center justify-center">
                      <Sparkles className="w-12 h-12 text-white" />
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">
                      ¡Bienvenido a EventoEspacio!
                    </h3>
                    <p className="text-gray-600 mb-4 max-w-md">
                      Configura los elementos y restricciones de tu evento, 
                      luego haz clic en "Optimizar Distribución" para obtener 
                      las mejores configuraciones espaciales.
                    </p>
                    <div className="flex items-center justify-center space-x-4 text-sm text-gray-500">
                      <div className="flex items-center space-x-1">
                        <CheckCircle className="w-4 h-4 text-green-500" />
                        <span>Algoritmo Genético</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <CheckCircle className="w-4 h-4 text-green-500" />
                        <span>Múltiples Soluciones</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <CheckCircle className="w-4 h-4 text-green-500" />
                        <span>Optimización Inteligente</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* NUEVO: Gráfica histórica de fitness */}
                <FitnessChart results={null} showRealTime={true} />
              </div>
            )}

            {results && (
              <div className="space-y-6">
                {/* Resumen de resultados */}
                <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-semibold text-gray-900">Resultados de Optimización</h2>
                    <div className="flex items-center space-x-2 text-sm text-gray-600">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      <span>Completado en {results.execution_time?.toFixed(1)}s</span>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                    <div className="bg-blue-50 rounded-lg p-4">
                      <div className="text-2xl font-bold text-blue-600">{results.solutions?.length || 0}</div>
                      <div className="text-sm text-blue-800">Soluciones</div>
                    </div>
                    <div className="bg-green-50 rounded-lg p-4">
                      <div className="text-2xl font-bold text-green-600">{results.generations_completed}</div>
                      <div className="text-sm text-green-800">Generaciones</div>
                    </div>
                    <div className="bg-purple-50 rounded-lg p-4">
                      <div className="text-2xl font-bold text-purple-600">
                        {results.solutions?.[0]?.fitness_metrics?.total_score?.toFixed(1) || 0}
                      </div>
                      <div className="text-sm text-purple-800">Mejor Puntuación</div>
                    </div>
                    <div className="bg-orange-50 rounded-lg p-4">
                      <div className="text-2xl font-bold text-orange-600">
                        {results.solutions?.[0]?.fitness_metrics?.constraint_violations || 0}
                      </div>
                      <div className="text-sm text-orange-800">Violaciones</div>
                    </div>
                  </div>

                  <p className="text-gray-600 text-sm">
                    {results.message}
                  </p>
                </div>

                {/* NUEVO: Gráfica de Fitness con datos actuales */}
                <FitnessChart results={results} showRealTime={true} />

                {/* Mostrar soluciones */}
                {results.solutions?.map((solution, index) => (
                  <MatrixGrid
                    key={solution.id}
                    solution={solution}
                    showLegend={index === 0}
                    showMetrics={true}
                    interactive={true}
                    className="animate-fade-in"
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal de Datasets */}
      {showDatasetModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
            {/* Header del Modal */}
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-semibold text-gray-900">Cargar Dataset</h3>
                <p className="text-sm text-gray-600">Selecciona un dataset predefinido para tu evento</p>
              </div>
              <button
                onClick={() => setShowDatasetModal(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Contenido del Modal */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              {loadingDataset ? (
                <div className="flex items-center justify-center py-12">
                  <div className="text-center">
                    <div className="w-12 h-12 bg-blue-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                      <Database className="w-6 h-6 text-blue-600 animate-pulse" />
                    </div>
                    <p className="text-gray-600">Cargando dataset...</p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {Object.entries(availableDatasets).map(([key, dataset]) => (
                    <div key={key} className="border border-gray-200 rounded-lg p-6 hover:shadow-lg transition-shadow">
                      <div className="mb-4">
                        <h4 className="text-lg font-semibold text-gray-900 mb-2">{dataset.name}</h4>
                        <p className="text-sm text-gray-600 mb-3">{dataset.description}</p>
                        
                        <div className="space-y-2 text-xs text-gray-500">
                          <div className="flex justify-between">
                            <span>Dimensiones:</span>
                            <span className="font-mono">{dataset.dimensions.width}×{dataset.dimensions.height}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Elementos:</span>
                            <span className="font-semibold">{dataset.elementCount}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Complejidad:</span>
                            <span className={`font-medium ${
                              dataset.complexity === 'Alta densidad' ? 'text-red-600' :
                              dataset.complexity === 'Densidad media' ? 'text-yellow-600' : 'text-green-600'
                            }`}>
                              {dataset.complexity}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <button
                          onClick={() => loadDataset(key, 'complete')}
                          className="w-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-2 px-3 rounded-lg transition-colors"
                        >
                          Cargar Completo
                        </button>
                        
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => loadDataset(key, 'elements')}
                            className="bg-green-100 hover:bg-green-200 text-green-800 text-xs font-medium py-2 px-3 rounded-lg transition-colors"
                          >
                            Solo Elementos
                          </button>
                          <button
                            onClick={() => loadDataset(key, 'restrictions')}
                            className="bg-orange-100 hover:bg-orange-200 text-orange-800 text-xs font-medium py-2 px-3 rounded-lg transition-colors"
                          >
                            Solo Restricciones
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer del Modal */}
            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
              <div className="flex items-center justify-between text-sm text-gray-600">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-1">
                    <div className="w-3 h-3 bg-blue-600 rounded"></div>
                    <span>Completo: Elementos + Restricciones</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <div className="w-3 h-3 bg-green-600 rounded"></div>
                    <span>Solo Elementos</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <div className="w-3 h-3 bg-orange-600 rounded"></div>
                    <span>Solo Restricciones</span>
                  </div>
                </div>
                <button
                  onClick={() => setShowDatasetModal(false)}
                  className="text-gray-500 hover:text-gray-700 transition-colors"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Home;