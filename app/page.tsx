'use client';

import React, { Suspense } from 'react';
import dynamic from 'next/dynamic';

const Scene = dynamic(() => import('./components/Scene'), {
  ssr: false,
  loading: () => (
    <div className="loading-screen">
      <div className="loader"></div>
      <p>Loading FloatingCity-HiRender...</p>
    </div>
  ),
});

export default function Home() {
  return (
    <main className="main-container">
      <div className="info-overlay">
        <h1>FloatingCity-HiRender</h1>
        <p>3D Procedurally Generated Floating City</p>
        <div className="controls-hint">
          <ul>
            <li>🖱️ Left Click + Drag: Rotate camera</li>
            <li>🖱️ Right Click + Drag: Pan camera</li>
            <li>🔄 Scroll: Zoom in/out</li>
          </ul>
        </div>
      </div>

      <Suspense fallback={<div>Loading scene...</div>}>
        <Scene />
      </Suspense>

      <style jsx>{`
        .main-container {
          width: 100vw;
          height: 100vh;
          margin: 0;
          padding: 0;
          overflow: hidden;
          background: #000;
        }

        .info-overlay {
          position: absolute;
          top: 20px;
          left: 20px;
          z-index: 100;
          background: rgba(0, 0, 0, 0.7);
          padding: 20px;
          border-radius: 10px;
          border: 1px solid rgba(255, 255, 255, 0.1);
          color: white;
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          backdrop-filter: blur(10px);
        }

        .info-overlay h1 {
          margin: 0 0 10px 0;
          font-size: 24px;
          font-weight: 600;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .info-overlay p {
          margin: 0 0 15px 0;
          font-size: 14px;
          color: #aaa;
        }

        .controls-hint {
          font-size: 12px;
          margin-top: 10px;
        }

        .controls-hint ul {
          list-style: none;
          padding: 0;
          margin: 0;
        }

        .controls-hint li {
          margin: 5px 0;
          color: #ccc;
        }

        .loading-screen {
          width: 100vw;
          height: 100vh;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
        }

        .loader {
          width: 50px;
          height: 50px;
          border: 5px solid rgba(255, 255, 255, 0.3);
          border-top-color: white;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }

        .loading-screen p {
          margin-top: 20px;
          font-size: 18px;
        }
      `}</style>
    </main>
  );
}
