type JsonLd = Record<string, unknown>;

type FaqItem = {
  question: string;
  answer: string;
};

/** Build the FAQPage node shared by the home and grant pages. */
export function faqJsonLd(items: readonly FaqItem[]): JsonLd {
  return {
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

/**
 * JSON-LD is structured data, not executable script. The `<` escape prevents
 * a config string from closing the script tag.
 */
export function StructuredData({ data }: { data: JsonLd }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
