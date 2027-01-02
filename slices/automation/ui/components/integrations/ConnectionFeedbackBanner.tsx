/**
 * @module slices/automation/ui/components/ConnectionFeedbackBanner
 * @description Banner reutilizável de status de teste de conexão (sucesso/erro) para modais de integração.
 */

import { AlertCircle, CheckCircle2 } from '@ui/components/ui/icons';
import { Surface } from '@ui/components/ui/surface';

/** Propriedades do banner de status de conexão. */
export interface ConnectionFeedbackBannerProps {
  feedback: {
    type: 'success' | 'error';
    text: string;
  };
}

/**
 * Renderiza feedback semântico de sucesso ou erro nos modais OBS e Lumikit.
 */
export function ConnectionFeedbackBanner({ feedback }: ConnectionFeedbackBannerProps) {
  const isError = feedback.type === 'error';
  return (
    <Surface
      tone={isError ? 'destructive' : 'positive'}
      border={isError ? 'destructive' : 'positive'}
      radius="lg"
      padding="bar-sm"
      gap="sm"
      textSize="caption"
      className="flex items-center"
    >
      {isError ? <AlertCircle className="h-3.5 w-3.5 shrink-0" /> : <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
      <span>{feedback.text}</span>
    </Surface>
  );
}
