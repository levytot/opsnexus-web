import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Variable, ChevronRight } from 'lucide-react';

// Variable suggestion item
export interface VariableSuggestion {
  label: string;
  value: string;
  type: 'input' | 'step_output';
  stepId?: string;
  fieldName: string;
  fieldType?: string;
  description?: string;
}

interface VariableReferenceHelperProps {
  // Available inputs from inputs_schema
  availableInputs: Record<string, unknown>;
  // Available step outputs: Map of stepId -> output schema or step info
  availableStepOutputs: Map<string, { name: string; outputSchema?: Record<string, string> }>;
  // Callback when a variable is selected
  onSelect: (reference: string) => void;
  // Current text value (for detecting ${ trigger)
  textValue?: string;
  // Cursor position in the text
  cursorPosition?: number;
  // Whether to show the helper
  show?: boolean;
  // Position offset for the popup
  position?: { top?: number; left?: number };
}

export function VariableReferenceHelper({
  availableInputs,
  availableStepOutputs,
  onSelect,
  textValue = '',
  cursorPosition = 0,
  show = false,
  position
}: VariableReferenceHelperProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [category, setCategory] = useState<'all' | 'input' | 'step_output'>('all');
  const popupRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Build suggestions list
  const buildSuggestions = useCallback((): VariableSuggestion[] => {
    const suggestions: VariableSuggestion[] = [];

    // Add input variables
    if (availableInputs && typeof availableInputs === 'object') {
      const properties = (availableInputs as Record<string, Record<string, unknown>>).properties || availableInputs;
      Object.entries(properties).forEach(([key, schema]) => {
        const fieldType = typeof schema === 'object' && schema !== null 
          ? (schema as Record<string, unknown>).type as string 
          : 'string';
        suggestions.push({
          label: `inputs.${key}`,
          value: `\${inputs.${key}}`,
          type: 'input',
          fieldName: key,
          fieldType,
          description: typeof schema === 'object' && schema !== null 
            ? (schema as Record<string, unknown>).description as string 
            : undefined
        });
      });
    }

    // Add step output variables
    availableStepOutputs.forEach((stepInfo, stepId) => {
      // Add the whole output reference
      suggestions.push({
        label: `steps.${stepId}.output`,
        value: `\${steps.${stepId}.output}`,
        type: 'step_output',
        stepId,
        fieldName: 'output',
        description: `Output from "${stepInfo.name}"`
      });

      // Add individual output fields if schema is available
      if (stepInfo.outputSchema) {
        Object.entries(stepInfo.outputSchema).forEach(([field, type]) => {
          suggestions.push({
            label: `steps.${stepId}.output.${field}`,
            value: `\${steps.${stepId}.output.${field}}`,
            type: 'step_output',
            stepId,
            fieldName: field,
            fieldType: type,
            description: `Field from "${stepInfo.name}"`
          });
        });
      }
    });

    return suggestions;
  }, [availableInputs, availableStepOutputs]);

  // Filter suggestions based on search term and category
  const filteredSuggestions = buildSuggestions().filter(suggestion => {
    // Filter by category
    if (category !== 'all' && suggestion.type !== category) {
      return false;
    }
    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      return (
        suggestion.label.toLowerCase().includes(term) ||
        suggestion.fieldName.toLowerCase().includes(term) ||
        (suggestion.description && suggestion.description.toLowerCase().includes(term))
      );
    }
    return true;
  });

  // Detect ${ trigger in text
  useEffect(() => {
    if (!show && !textValue) {
      setIsOpen(false);
      return;
    }

    // Check if we're inside a ${...} expression
    const beforeCursor = textValue.substring(0, cursorPosition);
    const lastOpenBrace = beforeCursor.lastIndexOf('${');
    const lastCloseBrace = beforeCursor.lastIndexOf('}');

    if (lastOpenBrace > lastCloseBrace) {
      // We're inside a ${...} expression
      const partialRef = beforeCursor.substring(lastOpenBrace + 2);
      setSearchTerm(partialRef);
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  }, [textValue, cursorPosition, show]);

  // Reset selected index when suggestions change
  useEffect(() => {
    setSelectedIndex(0);
  }, [filteredSuggestions.length, searchTerm, category]);

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % filteredSuggestions.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => (prev - 1 + filteredSuggestions.length) % filteredSuggestions.length);
        break;
      case 'Enter':
      case 'Tab':
        if (filteredSuggestions[selectedIndex]) {
          e.preventDefault();
          handleSelect(filteredSuggestions[selectedIndex]);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        break;
    }
  };

  const handleSelect = (suggestion: VariableSuggestion) => {
    onSelect(suggestion.value);
    setIsOpen(false);
    setSearchTerm('');
  };

  // Close popup when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (popupRef.current && !popupRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!isOpen && !show) return null;

  return (
    <div
      ref={popupRef}
      className="absolute z-50 w-72 max-h-64 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden"
      style={position || { top: '100%', left: 0, marginTop: '4px' }}
      onKeyDown={handleKeyDown}
    >
      {/* Header with category filter */}
      <div className="px-3 py-2 border-b border-slate-200 bg-slate-50">
        <div className="flex items-center gap-2 mb-2">
          <Variable className="w-4 h-4 text-slate-500" />
          <span className="text-xs font-medium text-slate-600">Variable References</span>
        </div>
        <div className="flex gap-1">
          <button
            onClick={() => setCategory('all')}
            className={`px-2 py-0.5 text-xs rounded ${
              category === 'all' ? 'bg-indigo-100 text-indigo-700' : 'text-slate-500 hover:bg-slate-200'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setCategory('input')}
            className={`px-2 py-0.5 text-xs rounded ${
              category === 'input' ? 'bg-indigo-100 text-indigo-700' : 'text-slate-500 hover:bg-slate-200'
            }`}
          >
            Inputs
          </button>
          <button
            onClick={() => setCategory('step_output')}
            className={`px-2 py-0.5 text-xs rounded ${
              category === 'step_output' ? 'bg-indigo-100 text-indigo-700' : 'text-slate-500 hover:bg-slate-200'
            }`}
          >
            Step Outputs
          </button>
        </div>
      </div>

      {/* Search input */}
      <div className="px-3 py-2 border-b border-slate-100">
        <input
          ref={inputRef}
          type="text"
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          placeholder="Search variables..."
          className="w-full px-2 py-1 text-xs border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500"
          autoFocus
        />
      </div>

      {/* Suggestions list */}
      <div className="overflow-y-auto max-h-40 custom-scrollbar">
        {filteredSuggestions.length === 0 ? (
          <div className="px-3 py-4 text-center text-xs text-slate-400">
            No matching variables found
          </div>
        ) : (
          filteredSuggestions.map((suggestion, index) => (
            <button
              key={suggestion.value}
              onClick={() => handleSelect(suggestion)}
              className={`w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-50 transition-colors ${
                index === selectedIndex ? 'bg-indigo-50' : ''
              }`}
            >
              <div className={`p-1 rounded ${
                suggestion.type === 'input' ? 'bg-blue-100' : 'bg-green-100'
              }`}>
                {suggestion.type === 'input' ? (
                  <span className="text-[10px] font-bold text-blue-600">IN</span>
                ) : (
                  <ChevronRight className="w-3 h-3 text-green-600" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-mono text-slate-700 truncate">
                  {suggestion.label}
                </div>
                {suggestion.description && (
                  <div className="text-[10px] text-slate-400 truncate">
                    {suggestion.description}
                  </div>
                )}
              </div>
              {suggestion.fieldType && (
                <span className="text-[10px] text-slate-400 bg-slate-100 px-1 rounded">
                  {suggestion.fieldType}
                </span>
              )}
            </button>
          ))
        )}
      </div>

      {/* Footer with hint */}
      <div className="px-3 py-1.5 border-t border-slate-100 bg-slate-50">
        <p className="text-[10px] text-slate-400">
          Type <code className="bg-slate-200 px-1 rounded">${'{'}</code> to trigger autocomplete
        </p>
      </div>
    </div>
  );
}

// Helper hook for using variable references in text inputs
export function useVariableReference(
  availableInputs: Record<string, unknown>,
  availableStepOutputs: Map<string, { name: string; outputSchema?: Record<string, string> }>
) {
  const [showHelper, setShowHelper] = useState(false);
  const [cursorPosition, setCursorPosition] = useState(0);

  const handleSelect = (reference: string, currentValue: string, onChange: (value: string) => void) => {
    // Find the ${ position before cursor
    const beforeCursor = currentValue.substring(0, cursorPosition);
    const lastOpenBrace = beforeCursor.lastIndexOf('${');
    
    if (lastOpenBrace !== -1) {
      // Replace the ${...} with the selected reference
      const newValue = currentValue.substring(0, lastOpenBrace) + reference + currentValue.substring(cursorPosition);
      onChange(newValue);
    } else {
      // Just insert the reference at cursor
      const newValue = currentValue.substring(0, cursorPosition) + reference + currentValue.substring(cursorPosition);
      onChange(newValue);
    }
    
    setShowHelper(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) => {
    setCursorPosition(e.target.selectionStart || 0);
    
    // Check if we should show the helper
    const value = e.target.value;
    const cursorPos = e.target.selectionStart || 0;
    const beforeCursor = value.substring(0, cursorPos);
    const lastOpenBrace = beforeCursor.lastIndexOf('${');
    const lastCloseBrace = beforeCursor.lastIndexOf('}');
    
    if (lastOpenBrace > lastCloseBrace) {
      setShowHelper(true);
    } else {
      setShowHelper(false);
    }
  };

  return {
    showHelper,
    setShowHelper,
    cursorPosition,
    setCursorPosition,
    handleSelect,
    handleInputChange,
    availableInputs,
    availableStepOutputs
  };
}
