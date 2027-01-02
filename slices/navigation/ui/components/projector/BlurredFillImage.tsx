/**
 * @module slices/navigation/ui/components/BlurredFillImage
 * @description Renderizador de imagem com efeito de preenchimento desfocado (estilo Instagram) para evitar corte ou barras pretas quando a proporção difere do telão.
 */

/**
 * Propriedades do renderizador de imagem com fundo desfocado.
 */
interface BlurredFillImageProps {
  src: string;
  alt?: string;
  className?: string;
}

/**
 * Exibe a imagem principal em `object-contain` sobre uma cópia ampliada e desfocada que preenche o restante do quadro.
 */
export function BlurredFillImage({ src, alt = '', className = '' }: BlurredFillImageProps) {
  return (
    <div className={`relative h-full w-full overflow-hidden ${className}`}>
      <img
        src={src}
        alt=""
        aria-hidden="true"
        data-testid="blurred-fill-backdrop"
        decoding="async"
        className="pointer-events-none absolute inset-0 h-full w-full scale-110 transform-gpu backface-hidden object-cover brightness-75 saturate-125 blur-2xl"
      />
      <img
        src={src}
        alt={alt}
        data-testid="blurred-fill-foreground"
        decoding="async"
        className="relative z-10 h-full w-full transform-gpu backface-hidden object-contain transition-opacity duration-500"
      />
    </div>
  );
}
