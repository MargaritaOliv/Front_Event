import axios from 'axios';

// Configuración base de la API
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// Crear instancia de axios con configuración por defecto
const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
  timeout: 300000, // 5 minutos para optimizaciones largas
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para manejo de errores global
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error);
    
    if (error.code === 'ECONNABORTED') {
      throw new Error('La optimización está tomando más tiempo del esperado. Intenta con parámetros más pequeños.');
    }
    
    if (error.response) {
      // El servidor respondió con un código de error
      const { status, data } = error.response;
      
      switch (status) {
        case 400:
          throw new Error(data.detail || 'Solicitud inválida');
        case 422:
          // Mostrar detalles específicos de validación
          if (data.detail && Array.isArray(data.detail)) {
            const validationErrors = data.detail.map(err => `${err.loc?.join('.')}: ${err.msg}`).join(', ');
            throw new Error(`Error de validación: ${validationErrors}`);
          }
          throw new Error(data.detail || 'Error de validación en los datos enviados');
        case 500:
          throw new Error('Error interno del servidor');
        default:
          throw new Error(data.detail || `Error ${status}`);
      }
    } else if (error.request) {
      // No hubo respuesta del servidor
      throw new Error('No se pudo conectar con el servidor. Verifica que la API esté ejecutándose.');
    } else {
      // Error en la configuración de la solicitud
      throw new Error('Error en la configuración de la solicitud');
    }
  }
);

// Servicios de la API
export const api = {
  // Verificar estado de la API
  async health() {
    try {
      const response = await axios.get(`${API_BASE_URL}/health`);
      return response.data;
    } catch (error) {
      throw new Error('API no disponible');
    }
  },

  // Optimizar layout
  async optimizeLayout(requestData) {
    try {
      console.log('🚀 Enviando datos al backend:', JSON.stringify(requestData, null, 2));
      const response = await apiClient.post('/optimize-layout', requestData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // NUEVO: Obtener estadísticas de fitness
  async getFitnessStats() {
    try {
      const response = await apiClient.get('/fitness-stats');
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Validar solicitud
  async validateRequest(requestData) {
    try {
      const response = await apiClient.post('/validate-request', requestData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Obtener parámetros del algoritmo
  async getAlgorithmParams() {
    try {
      const response = await apiClient.get('/algorithm-params');
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Obtener tipos de elementos
  async getElementTypes() {
    try {
      const response = await apiClient.get('/element-types');
      return response.data;
    } catch (error) {
      throw error;
    }
  }
};

// Utilidades para manejo de datos
export const apiUtils = {
  // Validar conexión con la API
  async checkConnection() {
    try {
      await api.health();
      return { connected: true, message: 'Conexión exitosa' };
    } catch (error) {
      return { connected: false, message: error.message };
    }
  },

  // Formatear datos de solicitud
  formatOptimizationRequest(formData) {
    // Validar y limpiar datos antes de formatear
    const cleanedElements = (formData.elements || []).map(element => ({
      id: String(element.id || '').trim(),
      type: String(element.type || '').trim(),
      width: parseInt(element.width) || 1,
      height: parseInt(element.height) || 1,
      priority: parseInt(element.priority) || 1,
      requires_access: Boolean(element.requires_access)
    })).filter(element => 
      element.id && 
      element.type && 
      element.width > 0 && 
      element.height > 0 && 
      element.priority >= 1 && 
      element.priority <= 10
    );

    const cleanedRestrictions = (formData.restrictions || []).map(restriction => ({
      id: String(restriction.id || '').trim(),
      type: String(restriction.type || '').trim(),
      coordinates: (restriction.coordinates || []).map(coord => ({
        x: parseInt(coord.x) || 0,
        y: parseInt(coord.y) || 0
      })).filter(coord => 
        !isNaN(coord.x) && !isNaN(coord.y) && coord.x >= 0 && coord.y >= 0
      ),
      description: String(restriction.description || '').trim()
    })).filter(restriction => 
      restriction.id && 
      restriction.type && 
      restriction.coordinates && 
      restriction.coordinates.length > 0
    );

    const requestData = {
      dimensions: {
        width: parseInt(formData.width) || 15,
        height: parseInt(formData.height) || 10
      },
      elements: cleanedElements,
      restrictions: cleanedRestrictions,
      genetic_params: {
        population_size: parseInt(formData.population_size || 50),
        generations: parseInt(formData.generations || 100),
        mutation_rate: parseFloat(formData.mutation_rate || 0.1),
        crossover_rate: parseFloat(formData.crossover_rate || 0.8),
        max_time_seconds: parseInt(formData.max_time_seconds || 60),
        elite_size: parseInt(formData.elite_size || 5)
      }
    };

    console.log('📋 Datos formateados para el backend:', {
      dimensions: requestData.dimensions,
      elementCount: requestData.elements.length,
      restrictionCount: requestData.restrictions.length,
      elements: requestData.elements,
      restrictions: requestData.restrictions
    });

    return requestData;
  },

  // Validar datos antes de enviar (ajustado a los límites del backend)
  validateFormData(formData) {
    const errors = [];

    // Validar dimensiones
    if (!formData.width || formData.width < 5 || formData.width > 100) {
      errors.push('El ancho debe estar entre 5 y 100');
    }
    if (!formData.height || formData.height < 5 || formData.height > 100) {
      errors.push('El alto debe estar entre 5 y 100');
    }

    // Validar elementos
    if (!formData.elements || formData.elements.length === 0) {
      errors.push('Debe agregar al menos un elemento');
    }

    formData.elements?.forEach((element, index) => {
      if (!element.id || String(element.id).trim() === '') {
        errors.push(`Elemento ${index + 1}: ID es requerido`);
      }
      if (!element.type || String(element.type).trim() === '') {
        errors.push(`Elemento ${index + 1}: Tipo es requerido`);
      }
      // Ajustado a los límites del backend (1-10)
      if (!element.width || element.width < 1 || element.width > 10) {
        errors.push(`Elemento ${index + 1}: Ancho debe estar entre 1 y 10`);
      }
      if (!element.height || element.height < 1 || element.height > 10) {
        errors.push(`Elemento ${index + 1}: Alto debe estar entre 1 y 10`);
      }
      if (!element.priority || element.priority < 1 || element.priority > 10) {
        errors.push(`Elemento ${index + 1}: Prioridad debe estar entre 1 y 10`);
      }
    });

    // Validar IDs únicos de elementos
    const elementIds = formData.elements?.map(e => String(e.id).trim()).filter(id => id) || [];
    const duplicateElementIds = elementIds.filter((id, index) => elementIds.indexOf(id) !== index);
    if (duplicateElementIds.length > 0) {
      errors.push(`IDs de elementos duplicados: ${duplicateElementIds.join(', ')}`);
    }

    // Validar restricciones
    formData.restrictions?.forEach((restriction, index) => {
      if (!restriction.id || String(restriction.id).trim() === '') {
        errors.push(`Restricción ${index + 1}: ID es requerido`);
      }
      if (!restriction.type || String(restriction.type).trim() === '') {
        errors.push(`Restricción ${index + 1}: Tipo es requerido`);
      }
      if (!restriction.coordinates || restriction.coordinates.length === 0) {
        errors.push(`Restricción ${index + 1}: Debe tener al menos una coordenada`);
      } else {
        // Validar cada coordenada
        restriction.coordinates.forEach((coord, coordIndex) => {
          if (coord.x === undefined || coord.x === null || isNaN(coord.x)) {
            errors.push(`Restricción ${index + 1}, Coordenada ${coordIndex + 1}: X inválida`);
          }
          if (coord.y === undefined || coord.y === null || isNaN(coord.y)) {
            errors.push(`Restricción ${index + 1}, Coordenada ${coordIndex + 1}: Y inválida`);
          }
        });
      }
    });

    // Validar IDs únicos de restricciones
    const restrictionIds = formData.restrictions?.map(r => String(r.id).trim()).filter(id => id) || [];
    const duplicateRestrictionIds = restrictionIds.filter((id, index) => restrictionIds.indexOf(id) !== index);
    if (duplicateRestrictionIds.length > 0) {
      errors.push(`IDs de restricciones duplicados: ${duplicateRestrictionIds.join(', ')}`);
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  },

  // Generar datos de ejemplo
  generateExampleData() {
    return {
      width: 15,
      height: 10,
      elements: [
        {
          id: 'stand1',
          type: 'stand',
          width: 3,
          height: 3,
          priority: 7,
          requires_access: true
        },
        {
          id: 'stage1',
          type: 'stage',
          width: 5,
          height: 4,
          priority: 9,
          requires_access: true
        },
        {
          id: 'food_area1',
          type: 'food_area',
          width: 4,
          height: 3,
          priority: 6,
          requires_access: true
        }
      ],
      restrictions: [
        {
          id: 'exit1',
          type: 'exit',
          coordinates: [
            { x: 0, y: 4 },
            { x: 0, y: 5 }
          ],
          description: 'Salida principal'
        },
        {
          id: 'bathroom1',
          type: 'bathroom',
          coordinates: [
            { x: 1, y: 1 },
            { x: 2, y: 1 }
          ],
          description: 'Baños'
        }
      ],
      population_size: 50,
      generations: 100,
      mutation_rate: 0.1,
      crossover_rate: 0.8,
      max_time_seconds: 60,
      elite_size: 5
    };
  }
};

export default api;