import { Task } from '../../types/task.types';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Sparkles, ArrowRight, Shield } from 'lucide-react';

interface DefinitionMatchCardProps {
  definition: Task;
  confidence: number;
}

export function DefinitionMatchCard({ definition, confidence }: DefinitionMatchCardProps) {
  return (
    <Card className="p-4 border-indigo-200 bg-indigo-50/50 shadow-sm rounded-xl max-w-md my-2">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="bg-indigo-100 p-1.5 rounded-lg">
            <Sparkles className="w-4 h-4 text-indigo-600" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-indigo-900">{definition.name}</h4>
            <p className="text-[10px] text-indigo-500 font-mono">Matched</p>
          </div>
        </div>
        <Badge className="bg-indigo-100 text-indigo-800 text-[10px] px-2 py-0.5 rounded-full border-indigo-200">
          Confidence: {Math.round(confidence * 100)}%
        </Badge>
      </div>

      <p className="text-xs text-indigo-700 mt-2 line-clamp-2">{definition.description}</p>

      <div className="mt-3 pt-3 border-t border-indigo-100 flex items-center justify-between text-[11px] text-indigo-600">
        <div className="flex items-center gap-1">
          <Shield className="w-3.5 h-3.5" />
          <span>Risk Level: <span className="font-semibold">{definition.riskLevel}</span></span>
        </div>
        <div className="flex items-center gap-0.5 hover:underline cursor-pointer">
          <span>View details</span>
          <ArrowRight className="w-3 h-3" />
        </div>
      </div>
    </Card>
  );
}
