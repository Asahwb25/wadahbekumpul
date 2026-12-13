import React from 'react';

export default function MobileDataCard({ children, className = '' }) {
  return (
    <article className={`rounded-2xl border border-gray-200 bg-white p-3 ${className}`}>
      {children}
    </article>
  );
}
