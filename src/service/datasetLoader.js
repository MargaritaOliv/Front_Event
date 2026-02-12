// datasetLoader.js - Cargador de datasets desde archivos CSV en public/

import Papa from 'papaparse';

// Metadatos de los datasets disponibles
export const availableDatasets = {
  large_event: {
    name: "Feria Tecnológica Grande",
    description: "Evento masivo con 30 elementos (múltiples pabellones, escenarios, food courts)",
    dimensions: { width: 35, height: 25 },
    elementCount: 30,
    complexity: "Alta densidad"
  },
  medium_event: {
    name: "Conferencia Empresarial", 
    description: "Evento corporativo con 17 elementos (stands especializados, escenario, áreas networking)",
    dimensions: { width: 25, height: 15 },
    elementCount: 17,
    complexity: "Densidad media"
  },
  small_event: {
    name: "Workshop Íntimo",
    description: "Evento pequeño con 8 elementos (stands básicos, escenario, food court, áreas descanso)",
    dimensions: { width: 15, height: 10 },
    elementCount: 8,
    complexity: "Baja densidad"
  }
};

// Función para parsear coordenadas desde string separado por comas
function parseCoordinates(coordinatesX, coordinatesY) {
  try {
    if (!coordinatesX || !coordinatesY) {
      console.warn('Coordenadas vacías o undefined');
      return [{ x: 0, y: 0 }];
    }

    // Remover comillas y dividir por comas
    const xValues = String(coordinatesX).replace(/"/g, '').split(',').map(x => parseInt(x.trim()));
    const yValues = String(coordinatesY).replace(/"/g, '').split(',').map(y => parseInt(y.trim()));
    
    // Crear array de coordenadas {x, y}
    const coordinates = [];
    const minLength = Math.min(xValues.length, yValues.length);
    
    for (let i = 0; i < minLength; i++) {
      if (!isNaN(xValues[i]) && !isNaN(yValues[i])) {
        coordinates.push({
          x: xValues[i],
          y: yValues[i]
        });
      }
    }
    
    return coordinates.length > 0 ? coordinates : [{ x: 0, y: 0 }];
  } catch (error) {
    console.error('Error parseando coordenadas:', error);
    return [{ x: 0, y: 0 }]; // Coordenada por defecto
  }
}

// Función para cargar dataset de elementos desde CSV
export async function loadElementsDataset(datasetName) {
  try {
    const response = await fetch(`/datasets/elements/${datasetName}_elements.csv`);
    
    if (!response.ok) {
      throw new Error(`No se pudo cargar el archivo: ${response.status} - ${response.statusText}`);
    }
    
    const csvText = await response.text();
    
    if (!csvText.trim()) {
      throw new Error('El archivo CSV está vacío');
    }
    
    const parsed = Papa.parse(csvText, {
      header: true,
      dynamicTyping: false, // Mantener como strings para procesar manualmente
      skipEmptyLines: true,
      transformHeader: (header) => header.trim()
    });

    if (parsed.errors.length > 0) {
      console.warn('Advertencias al parsear CSV de elementos:', parsed.errors);
    }

    if (!parsed.data || parsed.data.length === 0) {
      throw new Error('No se encontraron datos en el archivo CSV');
    }

    // Procesar y validar cada elemento
    const elements = parsed.data.map(row => {
      // Convertir requires_access a boolean
      let requiresAccess = true;
      if (row.requires_access !== undefined) {
        requiresAccess = row.requires_access === 'true' || row.requires_access === true;
      }

      return {
        id: String(row.id || '').trim(),
        type: String(row.type || '').trim(),
        width: parseInt(row.width) || 1,
        height: parseInt(row.height) || 1,
        priority: parseInt(row.priority) || 1,
        requires_access: requiresAccess
      };
    });

    // Filtrar elementos con datos válidos
    const validElements = elements.filter(element => {
      const isValid = element.id && 
                     element.type && 
                     element.width > 0 && 
                     element.height > 0 && 
                     element.priority >= 1 && 
                     element.priority <= 10;
      
      if (!isValid) {
        console.warn('Elemento inválido filtrado:', element);
      }
      
      return isValid;
    });

    console.log(`Elementos cargados: ${validElements.length}/${elements.length}`);
    
    if (validElements.length === 0) {
      throw new Error('No se encontraron elementos válidos en el archivo');
    }
    
    return validElements;

  } catch (error) {
    console.error(`Error cargando dataset de elementos ${datasetName}:`, error);
    throw new Error(`No se pudo cargar el dataset de elementos: ${datasetName}`);
  }
}

// Función para cargar dataset de restricciones desde CSV
export async function loadRestrictionsDataset(datasetName) {
  try {
    const response = await fetch(`/datasets/restrictions/${datasetName}_restrictions.csv`);
    
    if (!response.ok) {
      throw new Error(`No se pudo cargar el archivo: ${response.status} - ${response.statusText}`);
    }
    
    const csvText = await response.text();
    
    if (!csvText.trim()) {
      throw new Error('El archivo CSV de restricciones está vacío');
    }
    
    const parsed = Papa.parse(csvText, {
      header: true,
      dynamicTyping: false, // Mantener como strings para parsear coordenadas manualmente
      skipEmptyLines: true,
      transformHeader: (header) => header.trim()
    });

    if (parsed.errors.length > 0) {
      console.warn('Advertencias al parsear CSV de restricciones:', parsed.errors);
    }

    if (!parsed.data || parsed.data.length === 0) {
      throw new Error('No se encontraron datos en el archivo CSV de restricciones');
    }

    // Procesar cada fila del CSV de restricciones
    const restrictions = parsed.data.map(row => {
      const coordinates = parseCoordinates(row.coordinates_x, row.coordinates_y);
      
      return {
        id: String(row.id || '').trim(),
        type: String(row.type || '').trim(),
        coordinates: coordinates,
        description: String(row.description || '').trim()
      };
    });

    // Filtrar restricciones con datos válidos
    const validRestrictions = restrictions.filter(restriction => {
      const isValid = restriction.id && 
                     restriction.type && 
                     restriction.coordinates && 
                     restriction.coordinates.length > 0;
      
      if (!isValid) {
        console.warn('Restricción inválida filtrada:', restriction);
      }
      
      return isValid;
    });

    console.log(`Restricciones cargadas: ${validRestrictions.length}/${restrictions.length}`);
    return validRestrictions;

  } catch (error) {
    console.error(`Error cargando dataset de restricciones ${datasetName}:`, error);
    throw new Error(`No se pudo cargar el dataset de restricciones: ${datasetName}`);
  }
}

// Función completa para cargar un dataset completo
export async function loadCompleteDataset(datasetName) {
  try {
    const [elements, restrictions] = await Promise.all([
      loadElementsDataset(datasetName),
      loadRestrictionsDataset(datasetName)
    ]);

    const metadata = availableDatasets[datasetName];
    
    if (!metadata) {
      throw new Error(`Dataset '${datasetName}' no encontrado en metadatos`);
    }
    
    console.log('Dataset cargado exitosamente:', {
      name: metadata.name,
      elements: elements.length,
      restrictions: restrictions.length,
      dimensions: metadata.dimensions
    });
    
    return {
      name: metadata.name,
      description: metadata.description,
      dimensions: metadata.dimensions,
      elements,
      restrictions,
      elementCount: elements.length,
      restrictionCount: restrictions.length
    };

  } catch (error) {
    console.error(`Error cargando dataset completo ${datasetName}:`, error);
    throw error;
  }
}

// Función para cargar solo elementos (sin restricciones)
export async function loadElementsOnly(datasetName) {
  try {
    const elements = await loadElementsDataset(datasetName);
    const metadata = availableDatasets[datasetName];
    
    if (!metadata) {
      throw new Error(`Dataset '${datasetName}' no encontrado en metadatos`);
    }
    
    return {
      name: metadata.name,
      description: `Solo elementos: ${metadata.description}`,
      dimensions: metadata.dimensions,
      elements,
      restrictions: [], // Sin restricciones
      elementCount: elements.length
    };

  } catch (error) {
    console.error(`Error cargando solo elementos ${datasetName}:`, error);
    throw error;
  }
}

// Función para cargar solo restricciones (sin elementos)
export async function loadRestrictionsOnly(datasetName) {
  try {
    const restrictions = await loadRestrictionsDataset(datasetName);
    const metadata = availableDatasets[datasetName];
    
    if (!metadata) {
      throw new Error(`Dataset '${datasetName}' no encontrado en metadatos`);
    }
    
    return {
      name: metadata.name,
      description: `Solo restricciones: ${metadata.description}`,
      dimensions: metadata.dimensions,
      elements: [], // Sin elementos
      restrictions,
      restrictionCount: restrictions.length
    };

  } catch (error) {
    console.error(`Error cargando solo restricciones ${datasetName}:`, error);
    throw error;
  }
}

// Función para validar que un dataset existe
export function validateDatasetName(datasetName) {
  return Object.keys(availableDatasets).includes(datasetName);
}

// Función para obtener lista de datasets disponibles
export function getAvailableDatasetNames() {
  return Object.keys(availableDatasets);
}

// Función para obtener metadatos de un dataset específico
export function getDatasetMetadata(datasetName) {
  return availableDatasets[datasetName] || null;
}

// Función para obtener estadísticas de todos los datasets
export function getDatasetStats() {
  return Object.entries(availableDatasets).map(([key, dataset]) => ({
    key,
    name: dataset.name,
    elementCount: dataset.elementCount,
    complexity: dataset.complexity,
    area: dataset.dimensions.width * dataset.dimensions.height
  }));
}