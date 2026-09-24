import React from 'react';
import { Metadata } from 'next';
import { generateToolMetadata, generateToolJsonLd } from '@/lib/seo';

export const metadata: Metadata = generateToolMetadata('data-converter');

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  const jsonLd = generateToolJsonLd('data-converter');

  return (
    <>
      {jsonLd && (
        <>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd.webAppSchema) }}
          />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd.breadcrumbsSchema) }}
          />
        </>
      )}
      {children}
    </>
  );
}
