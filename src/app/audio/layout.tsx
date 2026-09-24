import React from 'react';
import { Metadata } from 'next';
import { generateCategoryMetadata, generateCategoryJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';

export const metadata: Metadata = generateCategoryMetadata('audio');

export default function AudioLayout({ children }: { children: React.ReactNode }) {
  const jsonLd = generateCategoryJsonLd('audio');

  return (
    <>
      {jsonLd && (
        <>
          <JsonLd schema={jsonLd.collectionSchema} />
          <JsonLd schema={jsonLd.breadcrumbsSchema} />
        </>
      )}
      {children}
    </>
  );
}
