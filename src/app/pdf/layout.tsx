import React from 'react';
import { Metadata } from 'next';
import { generateCategoryMetadata, generateCategoryJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';

export const metadata: Metadata = generateCategoryMetadata('pdf');

export default function PdfLayout({ children }: { children: React.ReactNode }) {
  const jsonLd = generateCategoryJsonLd('pdf');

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
