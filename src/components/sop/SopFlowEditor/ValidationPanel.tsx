import { CheckCircle2, AlertCircle, AlertTriangle, XCircle } from 'lucide-react';
import { WorkflowValidationResult, getValidationSummary } from '../utils/workflowValidator';

interface ValidationPanelProps {
  validation: WorkflowValidationResult;
  onStepClick?: (stepId: string) => void;
}

export function ValidationPanel({ validation, onStepClick }: ValidationPanelProps) {
  const summary = getValidationSummary(validation);

  // Get status color and icon
  const getStatusInfo = () => {
    if (validation.isValid) {
      return {
        icon: CheckCircle2,
        color: 'text-green-600',
        bg: 'bg-green-50',
        border: 'border-green-200',
        message: 'Workflow is valid'
      };
    }
    if (summary.errorCount > 0) {
      return {
        icon: XCircle,
        color: 'text-red-600',
        bg: 'bg-red-50',
        border: 'border-red-200',
        message: `${summary.errorCount} error(s) found`
      };
    }
    return {
      icon: AlertTriangle,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
      border: 'border-amber-200',
      message: `${summary.warningCount} warning(s)`
    };
  };

  const statusInfo = getStatusInfo();
  const StatusIcon = statusInfo.icon;

  return (
    <div className={`border rounded-lg ${statusInfo.border} ${statusInfo.bg}`}>
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <StatusIcon className={`w-5 h-5 ${statusInfo.color}`} />
          <span className={`text-sm font-medium ${statusInfo.color}`}>
            {statusInfo.message}
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span>{summary.validSteps}/{summary.totalSteps} steps valid</span>
          {summary.warningCount > 0 && (
            <span className="flex items-center gap-1 text-amber-600">
              <AlertTriangle className="w-3 h-3" />
              {summary.warningCount}
            </span>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="max-h-48 overflow-y-auto custom-scrollbar">
        {/* Workflow-level errors */}
        {validation.workflowErrors.length > 0 && (
          <div className="px-4 py-2 border-b border-slate-200">
            <h4 className="text-xs font-medium text-slate-600 mb-1">Workflow Errors</h4>
            <ul className="space-y-1">
              {validation.workflowErrors.map((error, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs text-red-600">
                  <AlertCircle className="w-3 h-3 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Workflow-level warnings */}
        {validation.workflowWarnings.length > 0 && (
          <div className="px-4 py-2 border-b border-slate-200">
            <h4 className="text-xs font-medium text-slate-600 mb-1">Workflow Warnings</h4>
            <ul className="space-y-1">
              {validation.workflowWarnings.map((warning, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs text-amber-600">
                  <AlertTriangle className="w-3 h-3 mt-0.5 shrink-0" />
                  <span>{warning}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Step-level issues */}
        {Array.from(validation.stepResults.values()).some(
          r => !r.validation.valid || r.variableErrors.length > 0 || r.connectionErrors.length > 0
        ) && (
          <div className="px-4 py-2">
            <h4 className="text-xs font-medium text-slate-600 mb-1">Step Issues</h4>
            <ul className="space-y-1">
              {Array.from(validation.stepResults.values())
                .filter(r => !r.validation.valid || r.variableErrors.length > 0 || r.connectionErrors.length > 0)
                .map(result => (
                  <li key={result.stepId}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        onStepClick?.(result.stepId);
                      }}
                      className="flex items-start gap-2 text-xs hover:bg-white/50 rounded p-1 -m-1 transition-colors w-full text-left"
                    >
                      <AlertCircle className="w-3 h-3 mt-0.5 shrink-0 text-red-500" />
                      <div className="flex-1">
                        <span className="font-medium text-slate-700">{result.stepId}:</span>
                        <ul className="ml-2 mt-0.5 space-y-0.5">
                          {result.validation.errors.map((err, idx) => (
                            <li key={idx} className="text-red-600">{err}</li>
                          ))}
                          {result.variableErrors.map((err, idx) => (
                            <li key={idx} className="text-orange-600">{err}</li>
                          ))}
                          {result.connectionErrors.map((err, idx) => (
                            <li key={idx} className="text-purple-600">{err}</li>
                          ))}
                        </ul>
                      </div>
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        )}

        {/* Success message when valid */}
        {validation.isValid && (
          <div className="px-4 py-3 text-center">
            <CheckCircle2 className="w-8 h-8 text-green-500 mx-auto mb-1" />
            <p className="text-xs text-green-600 font-medium">All validations passed!</p>
            <p className="text-[10px] text-slate-400 mt-0.5">Your workflow is ready to save.</p>
          </div>
        )}
      </div>
    </div>
  );
}
