import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { Toast } from '@douyinfe/semi-ui';

// 创建根元素并渲染应用
const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);

root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);