"use client";

import { useEffect, useRef } from "react";

export function ServiceModel({ options }: { options: { slug: string; name: string }[] }) {
  const select = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    const slug = new URLSearchParams(location.search).get("model");
    const match = options.find(option => option.slug === slug);
    if (match && select.current && !select.current.value) select.current.value = match.name;
  }, [options]);

  return (
    <select id="service-model" ref={select} name="model" defaultValue="" required>
      <option value="" disabled>Выберите модель</option>
      {options.map(({ slug, name }) => <option key={slug}>{name}</option>)}
    </select>
  );
}
