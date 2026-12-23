import type { InputHTMLAttributes, Ref } from 'react';

export interface FileInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'className'> {
  ref?: Ref<HTMLInputElement>;
}

/**
 * Input de arquivo oculto reutilizável para acionamento programático via ref.
 */
export function FileInput(props: FileInputProps) {
  return <input type="file" className="hidden" {...props} />;
}
