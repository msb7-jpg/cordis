import React from 'react';
import ReactDOM from 'react-dom/client';
import { MotionProvider } from '@ui/components/ui/motion/MotionProvider';
import { BroadcastView } from './BroadcastView';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <MotionProvider>
      <BroadcastView />
    </MotionProvider>
  </React.StrictMode>,
);
