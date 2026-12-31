import type { Preview } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionProvider } from '../apps/ui/src/components/ui/motion/MotionProvider';
import { TooltipProvider } from '../apps/ui/src/components/ui/tooltip';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import '../apps/ui/src/index.css';

const preview: Preview = {
  parameters: {
    layout: 'centered',
    backgrounds: {
      default: 'slate-pro-canvas',
      values: [
        { name: 'slate-pro-canvas', value: '#09090b' },
        { name: 'slate-pro-surface', value: '#111114' },
        { name: 'slate-pro-panel', value: '#18181b' },
        { name: 'projector-black', value: '#000000' },
        { name: 'light-check', value: '#f4f4f5' },
      ],
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    a11y: {
      test: 'todo',
    },
  },
  decorators: [
    Story => {
      const queryClient = new QueryClient({
        defaultOptions: {
          queries: {
            retry: false,
            staleTime: Number.POSITIVE_INFINITY,
            refetchOnWindowFocus: false,
          },
          mutations: {
            retry: false,
          },
        },
      });
      return (
        <QueryClientProvider client={queryClient}>
          <MotionProvider>
            <TooltipProvider delayDuration={150}>
              <div className="dark text-foreground antialiased">
                <Story />
              </div>
            </TooltipProvider>
          </MotionProvider>
        </QueryClientProvider>
      );
    },
  ],
};

export default preview;
